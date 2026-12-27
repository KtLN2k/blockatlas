import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Project } from '../data/projects';
import { isArea, osmLink, spot } from '../lib/file';
import type { PlaceResult } from '../lib/geo';
import { Icon } from './ui';

// Everything shown on the map comes from people, so it is always written as
// text nodes, never as HTML strings.
const el = (tag: string, className: string, ...children: (string | Node)[]) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};
const pinIcon = (open = false) => L.divIcon({ className: 'pin-wrap', html: el('span', `map-pin${open ? ' open' : ''}`, el('i', '')), iconSize: [34, 42], iconAnchor: [17, 40], popupAnchor: [0, -36] });
/** The lands where people live, from southern Chile to northern Norway. */
const WORLD = L.latLngBounds([-55, -168], [74, 180]);

export type MapProps = {
  projects: Project[];
  onOpen?: (p: Project) => void;
  /** Where to look. Without it, the whole world is shown. */
  focus?: { lat: number; lng: number; zoom?: number; name?: string };
  /** Places that nobody has built here yet. */
  open?: PlaceResult[];
  onOpenPlace?: (p: PlaceResult) => void;
  height?: number;
  /** Lets the visitor put a pin: called with the spot that was tapped. */
  onPick?: (lat: number, lng: number, zoom: number) => void;
  /** Pins only mark a spot: no words about built or open, and a tap goes through to the map. */
  quiet?: boolean;
};

/**
 * OpenStreetMap with a pin per build and per open place. One finger scrolls the
 * page and two move the map, so nobody pushes a place out of sight by accident.
 */
export default function MapView({ projects, onOpen, focus, open = [], onOpenPlace, height, onPick, quiet }: MapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const home = useRef<() => void>(() => {});
  const act = useRef({ onOpen, onOpenPlace, onPick });
  act.current = { onOpen, onOpenPlace, onPick };
  const [moved, setMoved] = useState(false);
  const [hint, setHint] = useState(false);
  const [tiles, setTiles] = useState<'waiting' | 'ready' | 'missing'>('waiting');
  const [again, setAgain] = useState(0);

  useEffect(() => {
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const m = L.map(box.current!, { zoomControl: false, scrollWheelZoom: false, dragging: !touch, minZoom: 0, zoomSnap: 0.1, zoomDelta: 1, maxBounds: [[-85, -220], [85, 220]], maxBoundsViscosity: 0.8 });
    m.fitBounds(WORLD, { animate: false });
    L.control.zoom({ position: 'bottomleft' }).addTo(m);
    m.on('click', (e) => { const at = e.latlng.wrap(); act.current.onPick?.(at.lat, at.lng, m.getZoom()); });
    m.attributionControl.setPrefix(false);
    const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 18 });
    let loaded = 0;
    setTiles('waiting');
    layer.on('tileload', () => { loaded++; setTiles('ready'); });
    layer.on('load', () => { if (!loaded) setTiles('missing'); });
    const late = setTimeout(() => { if (!loaded) setTiles('missing'); }, 9000);
    layer.addTo(m);
    map.current = m;
    const seen = new ResizeObserver(() => { m.invalidateSize({ animate: false }); });
    seen.observe(box.current!);
    // A single finger over the map: say how to move it, and let the page scroll.
    let timer = 0;
    const tell = (e: TouchEvent) => { if (e.touches.length > 1) return setHint(false); setHint(true); clearTimeout(timer); timer = window.setTimeout(() => setHint(false), 1400); };
    if (touch) box.current!.addEventListener('touchmove', tell, { passive: true });
    const node = box.current!;
    return () => { clearTimeout(late); clearTimeout(timer); seen.disconnect(); node.removeEventListener('touchmove', tell); m.remove(); map.current = null; };
  }, [again]);

  const key = JSON.stringify([projects.map((p) => [p.id, p.lat, p.lng, p.title]), focus, open.map((p) => [p.name, p.lat, p.lng]), again]);
  useEffect(() => {
    const m = map.current!;
    const layer = L.layerGroup().addTo(m);
    const button = (words: string, run: () => void) => { const b = el('button', 'popup-open', words) as HTMLButtonElement; b.type = 'button'; b.onclick = run; return b; };
    for (const p of open) {
      if (quiet) { L.marker([p.lat, p.lng], { icon: pinIcon(true), alt: p.name, interactive: false, keyboard: false }).addTo(layer); continue; }
      const pop = el('div', 'popup', el('strong', '', p.name), el('span', '', 'Open: nobody has built it here yet.'), ...(act.current.onOpenPlace ? [button('See this place', () => act.current.onOpenPlace?.(p))] : []));
      L.marker([p.lat, p.lng], { icon: pinIcon(true), title: `${p.name}, open`, alt: `${p.name}, open` }).addTo(layer).bindPopup(pop);
    }
    for (const p of projects) {
      const pop = el('div', 'popup', el('strong', '', p.title), el('span', '', `${p.place}, ${p.country}`), el('span', '', `by ${p.builder}`), ...(isArea(p.lat, p.lng) ? [el('span', '', 'The pin shows the area only.')] : []), ...(act.current.onOpen ? [button('Open project', () => act.current.onOpen?.(p))] : []));
      L.marker([p.lat, p.lng], { icon: pinIcon(), title: `${p.title}, built`, alt: `${p.title}, built`, zIndexOffset: 500 }).addTo(layer).bindPopup(pop);
    }
    const settle = () => { if (focus) m.setView([focus.lat, focus.lng], focus.zoom ?? 12, { animate: false }); else m.fitBounds(WORLD, { animate: false }); };
    home.current = () => { settle(); setMoved(false); };
    settle();
    setMoved(false);
    const far = () => {
      if (!focus) return setMoved(m.getZoom() > m.getBoundsZoom(WORLD) + 0.5);
      const at = m.latLngToContainerPoint([focus.lat, focus.lng]);
      const size = m.getSize();
      setMoved(at.x < 20 || at.y < 30 || at.x > size.x - 20 || at.y > size.y - 10);
    };
    const resized = () => { if (!moved) settle(); };
    m.on('moveend', far);
    m.on('resize', resized);
    return () => { m.off('moveend', far); m.off('resize', resized); layer.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <figure className={`map-frame${focus ? '' : ' world'}`}>
      <div className={`map-box${onPick ? ' picking' : ''}`}>
        <div ref={box} className="map" style={height ? { height } : undefined} role="application" aria-label={focus?.name ? `Map around ${focus.name}` : 'World map of builds and open places'} data-tiles={tiles} />
        {hint && <p className="map-hint" aria-hidden="true">Use two fingers to move the map</p>}
        {moved && <button type="button" className="btn dark small map-home" onClick={() => home.current()}>{focus ? <><Icon name="pin" size={16} /> Back to {focus.name ?? 'the pin'}</> : 'Show the whole world'}</button>}
        {tiles === 'missing' && (
          <div className="map-missing" role="status">
            <p><b>The map pictures did not load.</b> {focus ? <>{focus.name ? `${focus.name} is at ` : 'The place is at '}{spot(focus)}.</> : 'The builds and open places are listed below.'}</p>
            <div className="actions"><button type="button" className="btn dark small" onClick={() => setAgain(again + 1)}>Try again</button>{focus && <a className="btn light small" href={osmLink(focus)} target="_blank" rel="noreferrer">Open on OpenStreetMap <Icon name="out" size={15} /></a>}</div>
          </div>
        )}
      </div>
      {focus && <figcaption><Icon name="pin" size={15} /> {focus.name ? `${focus.name}: ` : ''}{spot(focus)}{isArea(focus.lat, focus.lng) && '. The pin shows the area, not the exact spot.'}</figcaption>}
    </figure>
  );
}
