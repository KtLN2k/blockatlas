import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Project } from '../data/projects';
import type { PlaceResult } from '../lib/geo';

// Everything shown on the map comes from people, so it is always written as
// text nodes, never as HTML strings.
const el = (tag: string, className: string, ...children: (string | Node)[]) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};
const pinIcon = (open = false) => L.divIcon({ className: 'pin-wrap', html: el('span', `map-pin${open ? ' open' : ''}`, el('i', '')), iconSize: [34, 42], iconAnchor: [17, 40], popupAnchor: [0, -36] });

type Props = { projects: Project[]; onOpen?: (p: Project) => void; focus?: { lat: number; lng: number; zoom?: number }; openPlace?: PlaceResult; height?: number };

/** OpenStreetMap with a pin per project, and optionally one open place. */
export default function MapView({ projects, onOpen, focus, openPlace, height = 560 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const open = useRef(onOpen);
  open.current = onOpen;

  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false, worldCopyJump: true, minZoom: 2 }).setView([25, 10], 2);
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 18 }).addTo(m);
    map.current = m;
    const seen = new ResizeObserver(() => m.invalidateSize());
    seen.observe(box.current!);
    return () => { seen.disconnect(); m.remove(); map.current = null; };
  }, []);

  const key = JSON.stringify([projects.map((p) => [p.id, p.lat, p.lng, p.title]), focus, openPlace?.lat, openPlace?.lng, openPlace?.name]);
  useEffect(() => {
    const m = map.current!;
    const layer = L.layerGroup().addTo(m);
    for (const p of projects) {
      const visit = el('button', 'popup-open', 'Open project') as HTMLButtonElement;
      visit.type = 'button';
      visit.onclick = () => open.current?.(p);
      const pop = el('div', 'popup', el('strong', '', p.title), el('span', '', `${p.place}, ${p.country}`), el('span', '', `by ${p.builder}`), ...(open.current ? [visit] : []));
      L.marker([p.lat, p.lng], { icon: pinIcon(), title: p.title, alt: p.title }).addTo(layer).bindPopup(pop);
    }
    if (openPlace) L.marker([openPlace.lat, openPlace.lng], { icon: pinIcon(true), title: openPlace.name, alt: openPlace.name }).addTo(layer).bindPopup(el('div', 'popup', el('strong', '', openPlace.name), el('span', '', 'Not built yet. This place is open.')));
    const points = projects.map((p) => [p.lat, p.lng] as [number, number]);
    if (focus) m.setView([focus.lat, focus.lng], focus.zoom ?? 12, { animate: false });
    else if (points.length) m.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 6, animate: false });
    return () => { layer.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div ref={box} className="map" style={{ height }} role="application" aria-label="Map of projects" />;
}
