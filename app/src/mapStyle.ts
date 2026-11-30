/** Style de carte Houlalah pour MapLibre (development build), le même que le prototype validé (docs/prototype-carte) :
 *  terre sable et nacre, océan en nuances de bleu selon la profondeur (Natural Earth, domaine public, embarqué : ~100 Ko),
 *  relief discret (tuiles d'altitude ouvertes), aucun réseau routier ni point d'intérêt, ni frontière maritime.
 *  Nuit : un vrai style (bleu profond, ardoise, rivage sable), pas une carte claire assombrie.
 *  Fond : OpenFreeMap (OpenStreetMap, sans clé) ; à remplacer par un PMTiles auto-hébergé avant les stores (docs/etude-maplibre.md). */
import type { StyleSpecification } from '@maplibre/maplibre-react-native';

export type MapMode = 'jour' | 'nuit';

const PAL = {
  jour: { land: '#f2ece1', land2: '#ebe3d4', sea: '#b9dff0', depth: ['#86c1df', '#64a7cf', '#4b8fbf', '#3a7aad', '#2d689b'], coast: '#d9cdb6',
          shadow: 'rgba(10,34,51,0.28)', light: 'rgba(255,255,255,0.35)', label: '#5b6b72', halo: 'rgba(253,251,247,0.9)', border: 'rgba(86,101,108,0.35)' },
  nuit: { land: '#141c25', land2: '#18212b', sea: '#12304a', depth: ['#0e2a42', '#0c2439', '#0a1f32', '#091b2c', '#071624'], coast: 'rgba(233,198,148,0.38)',
          shadow: 'rgba(0,0,0,0.45)', light: 'rgba(160,200,230,0.10)', label: '#8fa3b0', halo: 'rgba(10,20,30,0.85)', border: 'rgba(233,198,148,0.18)' },
} as const;

/* eslint-disable @typescript-eslint/no-require-imports */
const BATHY: [number, unknown][] = [
  [200, require('../assets/bathy/bathy_200.json')], [1000, require('../assets/bathy/bathy_1000.json')], [2000, require('../assets/bathy/bathy_2000.json')],
  [3000, require('../assets/bathy/bathy_3000.json')], [4000, require('../assets/bathy/bathy_4000.json')],
];

export function houlalahStyle(m: MapMode): StyleSpecification {
  const p = PAL[m];
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© OpenStreetMap · OpenFreeMap' },
      dem: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12,
             attribution: 'Relief : Mapzen terrain tiles' },
      ...Object.fromEntries(BATHY.map(([d, data]) => [`b${d}`, { type: 'geojson', data: data as never, ...(d === 200 ? { attribution: 'Profondeurs : Natural Earth' } : {}) }])),
    },
    layers: [
      { id: 'terre', type: 'background', paint: { 'background-color': p.land } },
      { id: 'vegetation', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['in', 'class', 'wood', 'grass', 'farmland'], paint: { 'fill-color': p.land2, 'fill-opacity': 0.6 } },
      { id: 'ocean', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': p.sea } },
      // les polygones Natural Earth sont découpés en morceaux : pas d'anticrénelage, sinon un liseré apparaît aux raccords
      ...BATHY.map(([d], i) => ({ id: `prof${d}`, type: 'fill' as const, source: `b${d}`,
        paint: { 'fill-color': p.depth[i], 'fill-antialias': false, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 1, 11, 0.55] as never } })),
      { id: 'relief', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': p.shadow, 'hillshade-highlight-color': p.light, 'hillshade-accent-color': p.shadow } },
      { id: 'rivage', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': p.coast, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 12, 1.6] as never } },
      { id: 'frontiere', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['all', ['==', 'admin_level', 2], ['!=', 'maritime', 1]],
        paint: { 'line-color': p.border, 'line-dasharray': [3, 3], 'line-width': 0.8 } },
      { id: 'villes', type: 'symbol', source: 'omt', 'source-layer': 'place', filter: ['in', 'class', 'city', 'town'], minzoom: 7,
        layout: { 'text-field': ['get', 'name'] as never, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 10, 12, 12.5] as never, 'text-letter-spacing': 0.04 },
        paint: { 'text-color': p.label, 'text-halo-color': p.halo, 'text-halo-width': 1.2 } },
    ],
  } as StyleSpecification;
}

/** Couleurs des repères selon le style (la halo des textes suit le fond). */
export const markInk = (m: MapMode) => ({ text: m === 'nuit' ? '#fdfbf7' : '#0a2233', halo: PAL[m].halo, stroke: m === 'nuit' ? '#141c25' : '#fdfbf7' });
