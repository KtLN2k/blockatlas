"""Makes the pictures and downloads of the four opening builds from the
builders' own repositories. Nothing is drawn here: pictures are cropped, resized
and saved as WebP, and worlds are repacked without player data.

    python3 tools/builds/prepare.py <folder with the clones>
"""
import gzip, io, re, shutil, sys, zipfile
from pathlib import Path

import nbtlib
import numpy as np
from PIL import Image, ImageDraw, ImageOps
from scipy import ndimage

SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parents[2]
# Repository and the commit everything was taken from.
PINNED = {
    'ethernoy/forms': '469b24a5b981841aa00ba21522c8c527471029ab',
    'tanjian1998/bupt_minecraft': '14979f919cd5262bf3eace7dd54e848268e20b93',
    'ergeorgiev/minecraft-schematics-world-structures': 'b3387000ee745d06bd54825340fcb24c98574826',
    'luciferbobo/minecraft_seu': '48280f65df8a9aae3f7a798efeeb3874e23baccc',
}
FORMS, BUPT, SOFIA, SEU = (SRC / r for r in PINNED)
PICTURES, WORLDS, LICENCES = OUT / 'public/builds', OUT / 'public/worlds', OUT / 'public/licences'


def save(m, name, width, quality=82):
    if m.width > width:
        m = m.resize((width, round(m.height * width / m.width)), Image.LANCZOS)
    m.save(PICTURES / f'{name}.webp', quality=quality, method=6)


def picture(path, name, box=None):
    m = Image.open(path).convert('RGB')
    if box:
        m = m.crop(box)
    if m.width >= 1600:
        save(m, f'{name}-1600', 1600)
        save(m, f'{name}-640', 640)
    else:
        save(m, name, 1600, 88)


def pictures():
    f = FORMS / 'assets/images'
    picture(f / 'FORMS_Wallpaper.png', 'shenzhen-1')
    for n, i in enumerate((2, 3, 4), 2):
        # The postcards have a white edge.
        picture(next(f.glob('FORMS*/FORMS_Postcard_front_%d.jpg' % i)), f'shenzhen-{n}', (40, 40, 1779, 1188))
    b = BUPT / 'screenshots'
    # A one-pixel edge from the screen capture is cut off.
    for n, name in enumerate(('Aerial view of Xitucheng campus3', 'Xitucheng campus gate', 'Aerial view of Xitucheng campus', 'Xitucheng campus library exterior view2', 'Exterior view of the second floor of the teaching building of Xitucheng campus', 'Interior view of the gymnasium on Xitucheng campus'), 1):
        m = Image.open(b / f'{name}.png')
        picture(b / f'{name}.png', f'beijing-{n}', (2, 3, m.width - 2, m.height - 3))
    s = SOFIA / 'earth/bulgaria/sofia/natsionalna-gimnazia-za-prilojni-izkustva_2015.png'
    # The builder's picture is a collage of screenshots, so each one is cut out of it.
    for n, box in enumerate(((0, 0, 388, 339), (392, 0, 800, 319), (390, 323, 724, 672), (56, 838, 747, 1090)), 1):
        picture(s, f'sofia-{n}', box)
    # Window frame, small map and hotbar are cut off.
    for n, (i, box) in enumerate(((4, (300, 32, 1600, 905)), (5, (0, 32, 1600, 930)), (3, (0, 32, 1600, 930)), (8, (0, 32, 1600, 930))), 1):
        picture(SEU / f'Fig/Show ({i}).jpg', f'nanjing-{n}', box)


def hero():
    """The builders' render of their whole world, with its flat blue background made transparent."""
    a = np.asarray(Image.open(FORMS / 'assets/images/FORMS_Overview.png').convert('RGB')).astype(np.float32)
    back = a[0, 0]
    far = np.abs(a - back).max(axis=2)
    label, _ = ndimage.label(far < 5)
    outside = label == label[0, 0]
    # Only the outline is softened: two pixels next to the background.
    rim = ndimage.binary_dilation(outside, iterations=2) & ~outside
    alpha = np.where(outside, 0, 1).astype(np.float32)
    alpha[rim] = np.clip(far[rim] / 60, 0, 1)
    color = np.where(alpha[..., None] > 0.02, (a - back * (1 - alpha[..., None])) / np.maximum(alpha[..., None], 0.02), a)
    m = Image.fromarray(np.dstack([np.clip(color, 0, 255), alpha * 255]).astype(np.uint8), 'RGBA')
    m = m.crop(m.getchannel('A').getbbox())
    for w in (720, 1440):
        small = np.asarray(m.resize((w, round(m.height * w / m.width)), Image.LANCZOS)).copy()
        # Fully transparent pixels get the page colour, so no viewer can show them as black.
        small[small[..., 3] == 0, :3] = (247, 246, 236)
        Image.fromarray(small, 'RGBA').save(OUT / f'src/art/campus-{w}.webp', quality=86, method=6, exact=True)
    print('hero', m.size)


def phone():
    """The same picture for phones and tablets, on the colour of the page, with its sun and shadow.
    It has no see-through parts, so no browser can show a dark box around it."""
    page = (247, 246, 236)
    big = Image.open(OUT / 'src/art/campus-1440.webp').convert('RGBA')
    island = big.resize((1110, round(big.height * 1110 / big.width)), Image.LANCZOS)
    m = Image.new('RGB', (1170, 1000), page)
    left, top = 30, 96
    y, x = np.mgrid[0:1000, 0:1170].astype(np.float32)
    # A soft shadow that has faded out before the edge.
    away = np.hypot((x - 600) / 520, (y - 640) / 330)
    fade = np.clip(1 - away, 0, 1)[..., None] ** 1.6 * .85
    m = Image.fromarray((np.asarray(m) * (1 - fade) + np.array((205, 212, 196)) * fade).round().astype(np.uint8))
    sun = Image.new('L', (4 * 192, 4 * 192), 0)
    ImageDraw.Draw(sun).ellipse((0, 0, 4 * 192 - 1, 4 * 192 - 1), fill=255)
    sun = sun.resize((192, 192), Image.LANCZOS)
    m.paste((254, 247, 189), (left + 675, top + 14), sun)
    m.paste(island, (left, top), island)
    m.save(OUT / 'src/art/campus-phone.webp', quality=84, method=6)
    print('phone', m.size)


def share():
    """The picture that a link shows when it is shared, 1200 by 630."""
    for name, id_ in (('beijing-1-1600', 'bupt-xitucheng'), ('shenzhen-1-1600', 'shenzhen-middle-school'), ('sofia-1', 'sofia-applied-arts'), ('nanjing-1', 'southeast-university')):
        ImageOps.fit(Image.open(PICTURES / f'{name}.webp').convert('RGB'), (1200, 630), Image.LANCZOS, centering=(.5, .35)).save(PICTURES / f'{id_}.jpg', quality=84)


def level(raw):
    """level.dat without the ids of the person who saved it last."""
    f = nbtlib.File.parse(io.BytesIO(gzip.decompress(raw)))
    data = f.get('Data', f.get('', {}).get('Data', {}))
    for k in ('UUID', 'UUIDMost', 'UUIDLeast'):
        data.get('Player', {}).pop(k, None)
    # The empty pack of the old server is not in the download.
    if 'DataPacks' in data:
        data['DataPacks']['Enabled'] = nbtlib.List[nbtlib.String]([x for x in data['DataPacks']['Enabled'] if x != 'file/bukkit'])
    out = io.BytesIO()
    f.write(out)
    return gzip.compress(out.getvalue(), mtime=0)


SKIP = re.compile(r'^(playerdata|stats|advancements|serverconfig|datapacks/bukkit)/|(^|/)(session\.lock|uid\.dat|level\.dat_\w+|readme\.md|LICENSE)$|[^\x00-\x7f]')


def world(name, folder, files, licence, about, keep=lambda n: True):
    with zipfile.ZipFile(WORLDS / f'{name}.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        def add(path, data):
            z.writestr(zipfile.ZipInfo(f'{folder}/{path}', (2026, 12, 27, 0, 0, 0)), data, zipfile.ZIP_DEFLATED, 9)
        for path, data in files:
            if data and not SKIP.search(path) and keep(path):
                add(path, level(data) if path == 'level.dat' else data)
        add('LICENSE.txt', licence.read_bytes())
        add('ABOUT.txt', about.encode())
    print(name, round((WORLDS / f'{name}.zip').stat().st_size / 1e6, 1), 'MB')


def from_zip(path, root=''):
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.is_dir() and i.filename.startswith(root):
                yield i.filename[len(root):], z.read(i)


def from_folder(path):
    for p in sorted(path.rglob('*')):
        if p.is_file():
            yield p.relative_to(path).as_posix(), p.read_bytes()


CHANGED = 'Repacked for download on 2026-12-27. Removed: player data, statistics, advancements and server settings.'


def worlds():
    world('shenzhen-middle-school', 'Shenzhen Middle School', from_zip(FORMS / 'deliverables/FORMS-BC_v1.0.zip', 'FORMS-BC_v1.0/'), FORMS / 'LICENSE',
          f'FORMS-BC v1.0, for Minecraft Java 1.9.4 or later.\nBy Zicong Su, Yizhou Pan and other contributors. MIT licence.\nhttps://github.com/ethernoy/FORMS\n{CHANGED}\n')
    world('bupt-xitucheng', 'BUPT Xitucheng', from_zip(BUPT / 'Saves/MC-BUPT_Version1.0.zip'), BUPT / 'LICENSE',
          f'MC-BUPT 1.0, for Minecraft Java 1.15.2 or later.\nBy Hu Zhongyu, Qiu Bo, Yao Chenyan, Zhang Wei and Tan Jian. GNU General Public License v3.\nhttps://github.com/tanjian1998/bupt_minecraft\n{CHANGED}\n')
    built = {f'region/r.{x}.{z}.mca' for x in range(-2, 4) for z in range(-2, 1)}
    world('southeast-university', 'Southeast University', from_folder(SEU / 'MC_SEU'), SEU / 'LICENSE',
          f'MC_SEU, for Minecraft Java 1.12.2 or later.\nBy the SEU Minecraft team. Apache License 2.0.\nhttps://github.com/Luciferbobo/Minecraft_SEU\n{CHANGED}\nAlso removed: the outer map regions where only the ground is laid out. The full save is in the repository above.\n',
          lambda n: not n.startswith('region/') or n in built)
    shutil.copy(SOFIA / 'earth/bulgaria/sofia/natsionalna-gimnazia-za-prilojni-izkustva_2015.schem', WORLDS / 'sofia-applied-arts.schem')
    for repo, name in ((FORMS, 'shenzhen-middle-school'), (BUPT, 'bupt-xitucheng'), (SOFIA, 'sofia-applied-arts'), (SEU, 'southeast-university')):
        shutil.copy(repo / 'LICENSE', LICENCES / f'{name}.txt')


pictures()
share()
hero()
phone()
worlds()
