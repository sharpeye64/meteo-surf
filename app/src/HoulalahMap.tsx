/** Carte Houlalah sur MapLibre (development build seulement ; Expo Go garde Apple Plans, voir MapScreen.tsx).
 *  PARITÉ (revue de René, 30/11) : ce module ne décide RIEN de ce qui est affiché. MapScreen calcule le placement, le masquage
 *  sous les commandes, les regroupements et les priorités UNE fois (src/density.ts) pour les deux moteurs, et rend les mêmes
 *  repères (pastilles, regroupements, bouées) en vraies vues accessibles via `Pin`. Seuls les spots réduits à un point sont
 *  dessinés par la carte (calque `dots`, sans vue) : leur toucher passe par le filet de secours de MapScreen (rayon 24 px).
 *  Fond : style Houlalah (src/mapStyle.ts), jour ou nuit selon l'ambiance. */
import { Camera, type CameraRef, GeoJSONSource, Layer, Map, Marker, NativeUserLocation } from '@maplibre/maplibre-react-native';
import { forwardRef, type ReactElement, type ReactNode, useImperativeHandle, useMemo, useRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { Region } from 'react-native-maps';
import { houlalahStyle, MapMode } from './mapStyle';
import { OG } from './ocean';

export type MapHandle = { animateToRegion: (r: Region, ms?: number) => void };
export type Dot = { id: string; lat: number; lon: number; col: string; fav: boolean };
type Props = {
  region0: Region; night: boolean; dots: Dot[]; me: { lat: number; lon: number } | null;
  insetTop: number; insetBottom: number; onRegion: (r: Region) => void; onPress: (c: { latitude: number; longitude: number }) => void;
  onFail: () => void; children: ReactNode;
};

/** Repère en vraie vue : ancre au point (ax = fraction de la largeur w où tombe le point, 0,5 = centre). */
export function Pin({ id, lat, lon, ax = 0.5, w = 0, label, onPress, children }: { id: string; lat: number; lon: number; ax?: number; w?: number; label: string; onPress: () => void; children: ReactElement }) {
  return (
    <Marker id={id} lngLat={[lon, lat]} anchor="center" offset={[w * (0.5 - ax), 0]} onPress={onPress}>
      <View accessible accessibilityRole="button" accessibilityLabel={label}>{children}</View>
    </Marker>
  );
}

// tuiles de 512 px (MapLibre) : écart de longitude visible ↔ niveau de zoom, pour une vue de largeur w
const zoomFor = (lonDelta: number, w: number) => Math.log2((360 * w) / (512 * Math.max(1e-6, lonDelta)));

const HoulalahMap = forwardRef<MapHandle, Props>(function HoulalahMap(p, ref) {
  const { width } = useWindowDimensions();
  const cam = useRef<CameraRef>(null);
  const m: MapMode = p.night ? 'nuit' : 'jour';
  useImperativeHandle(ref, () => ({
    animateToRegion: (r, ms = 500) => cam.current?.easeTo({ center: [r.longitude, r.latitude], zoom: zoomFor(r.longitudeDelta, width), duration: ms }),
  }), [width]);
  const style = useMemo(() => houlalahStyle(m), [m]);
  const dots = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: p.dots.map(d => ({ type: 'Feature' as const, id: d.id, geometry: { type: 'Point' as const, coordinates: [d.lon, d.lat] }, properties: { col: d.col, fav: d.fav ? 1 : 0 } })),
  }), [p.dots]);

  return (
    <Map style={{ flex: 1 }} mapStyle={style} touchRotate={false} touchPitch={false} compass={false} logo={false} attribution
      attributionPosition={{ bottom: p.insetBottom, left: 12 }} contentInset={{ top: p.insetTop, bottom: p.insetBottom }}
      onDidFailLoadingMap={p.onFail}
      onPress={e => { const [lon, lat] = e.nativeEvent.lngLat; p.onPress({ latitude: lat, longitude: lon }); }}
      onRegionDidChange={e => {
        const [w, s, east, n] = e.nativeEvent.bounds;
        p.onRegion({ latitude: (s + n) / 2, longitude: (w + east) / 2, latitudeDelta: n - s, longitudeDelta: east - w });
      }}>
      <Camera ref={cam} initialViewState={{ center: [p.region0.longitude, p.region0.latitude], zoom: zoomFor(p.region0.longitudeDelta, width) }} />
      {p.me && <NativeUserLocation />}
      <GeoJSONSource id="dots" data={dots}>
        <Layer id="dot" type="circle" paint={{ 'circle-color': ['get', 'col'], 'circle-radius': ['case', ['==', ['get', 'fav'], 1], 4.5, 3.5],
          'circle-stroke-color': ['case', ['==', ['get', 'fav'], 1], OG.abyss, OG.nacre], 'circle-stroke-width': 2 }} />
      </GeoJSONSource>
      {p.children}
    </Map>
  );
});
export default HoulalahMap;
