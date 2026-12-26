import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Project } from '../data/projects';
import type { PlaceResult } from '../lib/geo';

// Everything shown on the map comes from people, so it is always written as
// text nodes, never as HTML strings.
const el = (tag: string, className: string, text: string) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
};
const pinIcon = (open = false) =>
  L.divIcon({
    className: 'ba-pin-wrap',
    html: el('span', `ba-pin${open ? ' ba-pin-open' : ''}`, open ? '?' : '◆'),
    iconSize: [30, 30],
    iconAnchor: [15, 28],
  });
const popup = (title: string, ...lines: string[]) => {
  const box = document.createElement('div');
  box.append(el('strong', '', title), ...lines.map((l) => el('div', '', l)));
  return box;
};

/** Real OpenStreetMap map with a pin per project (and an optional open place). */
export default function MapView({
  projects,
  onOpen,
  focus,
  openPlace,
  height = 520,
}: {
  projects: Project[];
  onOpen?: (p: Project) => void;
  focus?: { lat: number; lng: number; zoom?: number };
  openPlace?: PlaceResult;
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(ref.current, { scrollWheelZoom: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(mapRef.current);
    }
    const map = mapRef.current;
    const layer = L.layerGroup().addTo(map);
    const points: L.LatLngExpression[] = [];
    for (const p of projects) {
      points.push([p.lat, p.lng]);
      const marker = L.marker([p.lat, p.lng], { icon: pinIcon(), title: p.title }).addTo(layer);
      marker.bindPopup(popup(p.title, `${p.place}, ${p.country}`, `by ${p.builder}`));
      if (onOpen) marker.on('click', () => onOpen(p));
    }
    if (openPlace) {
      points.push([openPlace.lat, openPlace.lng]);
      L.marker([openPlace.lat, openPlace.lng], { icon: pinIcon(true), title: openPlace.name })
        .addTo(layer)
        .bindPopup(popup(openPlace.name, 'Not built yet. This place is open.'));
    }
    if (focus) map.setView([focus.lat, focus.lng], focus.zoom ?? 12);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
    else if (points.length === 1) map.setView(points[0], 11);
    else map.setView([25, 10], 2);
    const t = setTimeout(() => map.invalidateSize(), 60);
    return () => {
      clearTimeout(t);
      layer.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(projects.map((p) => p.id)), focus?.lat, focus?.lng, openPlace?.lat, openPlace?.lng]);

  return <div ref={ref} className="leaflet-map" style={{ height }} role="application" aria-label="Map of BlockAtlas projects" />;
}
