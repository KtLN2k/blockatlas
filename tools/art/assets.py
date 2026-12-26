import os
from PIL import Image
from grade import grade
D='/home/claude/blockatlas/src/art/'
def save(im,name,w,q=82): 
    h=round(im.height*w/im.width); im.resize((w,h),Image.LANCZOS).save(f'{D}{name}-{w}.webp',quality=q,method=6,alpha_quality=90); print(name,w,h,os.path.getsize(f'{D}{name}-{w}.webp')//1024,'KB')
i=grade('island_full.png',1.03,1.08,(1.015,1,.965)); save(i,'island',1440,80); save(i,'island',720,82)
for n in ('windmill','prague','jaffa','hallstatt'):
    c=Image.open(f'card_{n}.png').convert('RGB'); save(c,n,1080,78); save(c,n,540,80)
for raw,n,a,b in (('raw_globe','globe',900,450),('raw_plot','plot',1000,500)):
    if os.path.exists(raw+'.png'): c=grade(raw+'.png',1.04,1.07,(1.01,1,.98)); save(c,n,a); save(c,n,b)
c=Image.open('scene_maker.png').convert('RGB'); save(c,'maker',1400,78); save(c,'maker',700,80)
f=grade('raw_footer.png',1.02,1.05,(1.01,1,.98)); save(f,'footer',2400,74); save(f,'footer',1200,78)
if os.path.exists('raw_logo.png'): 
    l=grade('raw_logo.png',1.05,1.05,(1,1,1)); l=l.crop(l.getbbox()); s=max(l.size); q=Image.new('RGBA',(s,s)); q.paste(l,((s-l.width)//2,(s-l.height)//2)); q.resize((144,144),Image.LANCZOS).save(D+'logo.webp',quality=90); q.resize((180,180),Image.LANCZOS).save('logo180.png'); q.resize((512,512),Image.LANCZOS).save('logo512.png'); q.resize((48,48),Image.LANCZOS).save('logo48.png')
if os.path.exists('scene_worldmap.png'): Image.open('scene_worldmap.png').convert('RGB').resize((900,570),Image.LANCZOS).save(D+'worldmap.webp',quality=80,method=6)
