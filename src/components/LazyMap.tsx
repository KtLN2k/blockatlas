import { lazy, Suspense, type ComponentProps } from 'react';
const MapView = lazy(() => import('./MapView'));
/** The map library loads only on pages that show a map. Its place is kept, and the reason is said. */
export default function LazyMap(props: ComponentProps<typeof MapView>) {
  return (
    <Suspense fallback={<figure className={`map-frame${props.focus ? '' : ' world'}`}><div className="map loading" style={props.height ? { height: props.height } : undefined} role="status"><p><b>Loading the map</b><br />{props.focus?.name ? `${props.focus.name} will appear with a pin.` : 'Builds and open places will appear as pins.'}</p></div></figure>}>
      <MapView {...props} />
    </Suspense>
  );
}
