/** Carte Houlalah sur MapLibre (development build seulement ; Expo Go garde Apple Plans, voir MapScreen.tsx).
 *  - Fond : style Houlalah (src/mapStyle.ts), jour ou nuit selon l'ambiance.
 *  - Spots : dessinés PAR LA CARTE (calques GPU) : point à la couleur de la frise, valeur quand la place le permet ; les
 *    collisions sont gérées nativement, par priorité (favoris d'abord, puis la plus grosse valeur). Plus de recapture d'images.
 *  - Bouées : vraies vues React Native (22 au plus), même pictogramme doré qu'ailleurs, toujours visibles et atteignables par
 *    VoiceOver ; leur étiquette (nom, hauteur · période) passe par la carte pour entrer dans les collisions, avant les spots.
 *  Les règles (fraîcheur, référence) ne changent pas : elles viennent de src/data.ts et src/rules.ts. */
import { Camera, type CameraRef, GeoJSONSource, Layer, Map, Marker } from '@maplibre/maplibre-react-native';
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { Region } from 'react-native-maps';
import { Buoy, fr, perTxt, SpotLite } from './data';
import { houlalahStyle, markInk, MapMode } from './mapStyle';
import { BuoyBadge, OG } from './ocean';
import type { Fresh } from './rules';
import { periodCell, sizeCell, windCell } from './theme';

export type MapHandle = { animateToRegion: (r: Region, ms?: number) => void };
type Mode = 'houle' | 'periode' | 'vent';
type Props = {
  region0: Region; mode: Mode; night: boolean; spots: SpotLite[]; buoys: Buoy[]; fresh: Record<string, Fresh>; favs: string[];
  insetTop: number; insetBottom: number; onRegion: (r: Region) => void; onOpen: (id: string) => void;
};

// tuiles de 512 px (MapLibre) : écart de longitude visible ↔ niveau de zoom, pour une vue de largeur w
const zoomFor = (lonDelta: number, w: number) => Math.log2((360 * w) / (512 * Math.max(1e-6, lonDelta)));

const HoulalahMap = forwardRef<MapHandle, Props>(function HoulalahMap(p, ref) {
  const { width } = useWindowDimensions();
  const cam = useRef<CameraRef>(null);
  const m: MapMode = p.night ? 'nuit' : 'jour', ink = markInk(m);
  useImperativeHandle(ref, () => ({
    animateToRegion: (r, ms = 500) => cam.current?.easeTo({ center: [r.longitude, r.latitude], zoom: zoomFor(r.longitudeDelta, width), duration: ms }),
  }), [width]);
  const style = useMemo(() => houlalahStyle(m), [m]);

  const spots = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: p.spots.map(s => {
      const n = s.now, v = p.mode === 'vent' ? n.wind : p.mode === 'periode' ? n.tp : n.hs, fav = p.favs.includes(s.slug);
      const txt = v == null ? '' : p.mode === 'houle' ? `${fr(v)} m` : p.mode === 'periode' ? `${Math.round(v)} s` : `${Math.round(v)} km/h`;
      const col = p.mode === 'vent' ? windCell(n.wind) : p.mode === 'periode' ? periodCell(n.tp) : sizeCell(n.hs);
      return { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [s.lon, s.lat] },
        properties: { id: `s:${s.slug}`, txt: fav ? `★ ${txt}` : txt, col, fav: fav ? 1 : 0, key: -((fav ? 1000 : 0) + (v ?? 0)) } };
    }),
  }), [p.spots, p.mode, p.favs]);
  const shown = p.buoys.filter(b => p.fresh[b.id] !== 'off');
  const buoyLabels = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: shown.map(b => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [b.lon, b.lat] },
      properties: { name: b.name.toUpperCase(), lab: `${fr(b.hs)} m${perTxt(b) ? ' · ' + perTxt(b) : ''}`, live: p.fresh[b.id] === 'live' ? 1 : 0 } })),
  }), [shown.map(b => b.id + b.hs + p.fresh[b.id]).join()]);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Map style={{ flex: 1 }} mapStyle={style} touchRotate={false} touchPitch={false} compass={false} logo={false} attribution
      attributionPosition={{ bottom: p.insetBottom, left: 12 }} contentInset={{ top: p.insetTop, bottom: p.insetBottom }}
      onRegionDidChange={e => {
        const [w, s, east, n] = e.nativeEvent.bounds;
        p.onRegion({ latitude: (s + n) / 2, longitude: e.nativeEvent.center[0], latitudeDelta: n - s, longitudeDelta: east - w });
      }}>
      <Camera ref={cam} initialViewState={{ center: [p.region0.longitude, p.region0.latitude], zoom: zoomFor(p.region0.longitudeDelta, width) }} />
      <GeoJSONSource id="spots" data={spots} onPress={e => { const id = e.nativeEvent.features[0]?.properties?.id; if (id) p.onOpen(String(id)); }}>
        <Layer id="spot-pt" type="circle" paint={{ 'circle-color': ['get', 'col'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 3.5, 11, 6.5],
          'circle-stroke-color': ['case', ['==', ['get', 'fav'], 1], OG.gold, ink.stroke], 'circle-stroke-width': ['case', ['==', ['get', 'fav'], 1], 2.5, 2] }} />
        <Layer id="spot-val" type="symbol" minzoom={7.5} layout={{ 'text-field': ['get', 'txt'], 'text-font': ['Noto Sans Bold'], 'text-size': 12.5,
          'text-anchor': 'left', 'text-offset': [0.9, 0], 'text-padding': 3, 'symbol-sort-key': ['get', 'key'] }}
          paint={{ 'text-color': ink.text, 'text-halo-color': ink.halo, 'text-halo-width': 1.6 }} />
      </GeoJSONSource>
      {/* étiquettes des bouées : DANS les collisions de la carte, placées avant les spots (clé de tri la plus basse) */}
      <GeoJSONSource id="bouees" data={buoyLabels}>
        <Layer id="bouee-txt" type="symbol" layout={{ 'text-field': ['format', ['get', 'name'], { 'font-scale': 0.78 }, '\n', {}, ['get', 'lab'], {}],
          'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-anchor': 'left', 'text-offset': [1.6, 0], 'text-justify': 'left', 'text-optional': true,
          'symbol-sort-key': ['-', -100000, ['get', 'live']] }}
          paint={{ 'text-color': m === 'nuit' ? OG.gold : OG.goldInk, 'text-halo-color': ink.halo, 'text-halo-width': 1.8 }} />
      </GeoJSONSource>
      {shown.map(b => (
        <Marker key={b.id} id={`b:${b.id}`} lngLat={[b.lon, b.lat]} anchor="center" onPress={() => p.onOpen(`b:${b.id}`)}>
          <View accessible accessibilityRole="button" accessibilityLabel={`Bouée ${b.name}, ${fr(b.hs)} mètre${perTxt(b) ? ', ' + perTxt(b) : ''}`}>
            <BuoyBadge size={30} f={p.fresh[b.id]} />
          </View>
        </Marker>
      ))}
    </Map>
  );
});
export default HoulalahMap;
