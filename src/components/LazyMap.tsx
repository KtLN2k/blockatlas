import { lazy, Suspense, type ComponentProps } from 'react';
const MapView = lazy(() => import('./MapView'));
/** The map library loads only on pages that show a map. */
export default function LazyMap(props: ComponentProps<typeof MapView>) {
  return <Suspense fallback={<div className="map loading" style={{ height: props.height }}>Loading the map…</div>}><MapView {...props} /></Suspense>;
}
