/** Accueil : la carte seule (chantier #8), habillée Ocean Glass (direction D, validée le 28/11).
 *  Pas de panneau permanent (D13) : un toucher sur un repère ouvre sa fiche en panneau natif, la carte reste montée.
 *  DENSITÉ (src/density.ts, inchangée) : loin = regroupements par région ; milieu = pastilles sans collision, les autres
 *  spots en points ; près = pastilles détaillées. Bouées réservées d'abord ; étiquettes masquées sous les commandes.
 *  STABILITÉ : une clé par repère, jamais recréée ; repères figés (tracksViewChanges=false) sauf 0,7 s après un changement
 *  d'aspect, et sauf les BALISES DES BOUÉES EN DIRECT, seules animées (pulsation) quand les animations sont permises.
 *  OCEAN GLASS : fond Apple Plans « mutedStandard » (clair le jour, sombre la nuit et après le coucher du soleil), voile
 *  d'ambiance selon le soleil au centre de la vue (src/ambiance.ts), commandes en verre nacré (src/ocean.tsx), barre
 *  d'onglets abyssale. Les repères ne floutent pas (un repère de carte est une image) : nacre presque opaque. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { type ReactElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { MapType, Marker, Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import Arrow from './Arrow';
import type { Fresh } from './rules';
import { Buoy, freshOf, fr, hav, perTxt, refBuoy, regionName, sector, SpotLite, spotPoint, WIND_WORD, windCat } from './data';
import { Box, bucketOf, Cluster, clusters, Item, Level, levelOf, place, screenRect, underControls } from './density';
import { ABYSS_GRADIENT, BuoyBadge, Glass, glassIsDark, OG, SkyVeil, SunGlow, useAmbiance } from './ocean';
import Stamp from './Stamp';
import { useData, useMinute } from './store';
import { barBottom, FLOAT_BAR_H } from './TabBar';
import { C, F, isDark, periodCell, sizeCell, themed, windCell } from './theme';

type Mode = 'houle' | 'periode' | 'vent';
const START: Region = { latitude: 44.6, longitude: -3.2, latitudeDelta: 9.5, longitudeDelta: 9.5 };
const PLAN: MapType = Platform.OS === 'ios' ? 'mutedStandard' : 'standard';
const SAT: MapType = 'hybrid';
const K = { region: 'houlalah.map.region', type: 'houlalah.mapType.v2', mode: 'houlalah.map.mode' };
let memRegion: Region | null = null;   // zone gardée pendant la vie de l'appli (retour d'une fiche, changement d'onglet)
/** Moteur de carte : MapLibre (style Houlalah, src/HoulalahMap.tsx) dans une VERSION INSTALLÉE iOS/Android (development
 *  build) ; Apple Plans dans Expo Go (qui n'embarque pas MapLibre) et jamais sur le web (revue de René). Le module n'est
 *  chargé que s'il sert : Expo Go ne peut pas planter dessus. Placement, masquage et priorités sont calculés ICI pour les deux
 *  moteurs (parité). Vue satellite : pas de source satellite libre pour MapLibre, donc le bouton satellite repasse sur Apple
 *  Plans (vue hybride) au lieu de disparaître (arbitrage explicite, docs/etude-maplibre.md). */
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
const ML: typeof import('./HoulalahMap') | null = Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient ? require('./HoulalahMap') : null;

// tailles des repères (px), mesurées sur la maquette D : pastille (pastille de couleur + valeurs), détaillée, balise…
const COMPACT: Record<Mode, { w: number; h: number }> = { houle: { w: 108, h: 32 }, periode: { w: 98, h: 32 }, vent: { w: 114, h: 32 } };
const DETAIL = { w: 132, h: 48 };
// bouée V2 : pastille du pictogramme (34 px) ; étiquette « signature » (nom, hauteur · période) à sa droite
const BADGE = 34, BUOY_W = 150, BUOY_PAD = 3;
const BUOY_DOT = { w: BADGE, h: BADGE }, BUOY_SMALL = { w: 22, h: 22 };
const BUOY_SIG = { w: BUOY_W, h: BADGE + 2 * BUOY_PAD, dx: BUOY_W / 2 - (BUOY_PAD + BADGE / 2) };   // pictogramme + étiquette, à droite du point
// pastille « valeur seule » (avec son unité, comme les autres pastilles) : la prévision reste lisible quand la place manque
const MINI: Record<Mode, { w: number; h: number }> = { houle: { w: 70, h: 26 }, periode: { w: 60, h: 26 }, vent: { w: 84, h: 26 } };
const ZONE_PAD = 8;   // marge autour des commandes : aucun repère ne les frôle (retour iPhone du 30/11)
const CLUSTER = { w: 146, h: 46 }, CLUSTER_S = { w: 150, h: 30 };   // le petit regroupement garde le nom de la région (retour du porteur)

export default function MapScreen() {
  const { index: idx, offline, isFav, favs } = useData();
  const index = idx!;
  const minute = useMinute();
  const ins = useSafeAreaInsets();
  const map = useRef<{ animateToRegion: (r: Region, ms?: number) => void } | null>(null);   // MapView ou carte MapLibre
  const [reg, setReg] = useState<Region>(memRegion || START);
  const [type, setType] = useState<MapType>(PLAN);
  const [mode, setModeState] = useState<Mode>('houle');
  const [me, setMe] = useState<{ lat: number; lon: number } | null>(null);
  const [{ width, height }, setSize] = useState({ width: 393, height: 852 });
  const amb = useAmbiance(reg.latitude, reg.longitude);

  useEffect(() => {
    AsyncStorage.multiGet([K.region, K.type, K.mode]).then(([[, r], [, t], [, m]]) => {
      if (t === 'sat') setType(SAT);
      if (m === 'periode' || m === 'vent') setModeState(m);
      if (!memRegion && r) { try { const x = JSON.parse(r); if (x && x.latitude) { memRegion = x; setReg(x); map.current?.animateToRegion(x, 0); } } catch {} }
    }).catch(() => {});
  }, []);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onRegion = (r: Region) => {
    memRegion = r; setReg(r);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => AsyncStorage.setItem(K.region, JSON.stringify(r)).catch(() => {}), 800);
  };
  const setMode = (m: Mode) => { if (m === mode) return; Haptics.selectionAsync().catch(() => {}); setModeState(m); AsyncStorage.setItem(K.mode, m).catch(() => {}); };
  const toggleType = () => { const n = type === SAT ? PLAN : SAT; Haptics.selectionAsync().catch(() => {}); setType(n); AsyncStorage.setItem(K.type, n === SAT ? 'sat' : 'plan').catch(() => {}); };
  const sat = type === SAT, dark = isDark(), mapDark = dark || amb.darkMap;
  const useML = !!ML && !sat, Pin: PinC = useML ? ML!.Pin : ApplePin;
  const [mapFail, setMapFail] = useState(false);   // fond MapLibre injoignable (réseau, OpenFreeMap)

  const lvl = useRef<Level>(levelOf(reg.longitudeDelta)), bkt = useRef<number>(bucketOf(reg.longitudeDelta));
  lvl.current = levelOf(reg.longitudeDelta, lvl.current);
  bkt.current = bucketOf(reg.longitudeDelta, bkt.current);
  const level = lvl.current, bucket = bkt.current;

  const val = useCallback((s: SpotLite) => (mode === 'vent' ? s.now.wind : mode === 'periode' ? s.now.tp : s.now.hs), [mode]);
  const fresh = useMemo(() => Object.fromEntries(index.buoys.map(b => [b.id, freshOf(b)])), [index, minute]);   // eslint-disable-line react-hooks/exhaustive-deps
  const freshKey = Object.values(fresh).join('');

  const placed = useMemo(() => {
    const px = width / Math.pow(2, (bucket + 0.85) / 2);   // échelle prudente du palier (voir src/density.ts)
    if (level === 'far') {
      const cl = clusters(index.spots, val);
      const items: Item[] = cl.map(c => ({ id: c.region, lat: c.lat, lon: c.lon, prio: c.n, sizes: [CLUSTER, CLUSTER_S] }));
      index.buoys.filter(b => fresh[b.id] !== 'off').forEach(b => items.push({ id: `b:${b.id}`, lat: b.lat, lon: b.lon, prio: -1, sizes: [BUOY_DOT, BUOY_SMALL] }));
      return { px, cl, at: place(items, px, 4) };
    }
    // bouées d'abord, entre elles sans chevauchement (signature, puis pictogramme, puis petit pictogramme ; en dernier recours le
    // petit pictogramme quand même : une bouée ne disparaît jamais) ; puis les spots dans la place restante, avec une pastille
    // « valeur seule » avant le simple point
    const items: Item[] = index.buoys.filter(b => fresh[b.id] !== 'off').map(b => ({
      id: `b:${b.id}`, lat: b.lat, lon: b.lon, prio: 3000 + (fresh[b.id] === 'live' ? 2 : fresh[b.id] === 'recent' ? 1 : 0), sizes: [BUOY_SIG, BUOY_DOT, BUOY_SMALL],
    }));
    index.spots.forEach(s => items.push({
      id: `s:${s.slug}`, lat: s.lat, lon: s.lon, prio: (favs.includes(s.slug) ? 1000 : 0) + (val(s) ?? 0),
      sizes: level === 'near' ? [DETAIL, COMPACT[mode], MINI[mode]] : [COMPACT[mode], MINI[mode]],
    }));
    return { px, cl: [] as Cluster[], at: place(items, px, 3) };
  }, [index, level, bucket, mode, width, favs, val, freshKey]);   // eslint-disable-line react-hooks/exhaustive-deps

  const bottom = barBottom(ins.bottom) + FLOAT_BAR_H + 8;
  // taille réellement dessinée : spot (index dans ses tailles, -1 = point) ; bouée (0 signature, 1 pictogramme, 2 petit)
  const spotBox = (k: number) => (k < 0 ? BUOY_SMALL : level === 'near' ? [DETAIL, COMPACT[mode], MINI[mode]][k] : [COMPACT[mode], MINI[mode]][k]);
  const buoySize = (k: number | undefined) => (k == null || k < 0 ? 2 : k);
  const masked = useMemo(() => {
    // barre d'état + recherche + horodatage en haut ; sélecteur, barre d'onglets (et « Autour de vous », bandeau hors connexion) en bas
    const low = height - bottom - 44 - (me ? 54 + 100 : offline || mapFail ? 52 + 26 : 0) - ZONE_PAD;
    const zones: [number, number, number, number][] = [[0, 0, width, ins.top + 6 + 48 + 8 + 28 + 4 + ZONE_PAD], [0, low, width, height]];
    const hit = (lat: number, lon: number, b: Box) => underControls(screenRect(lat, lon, b, reg, width, height), zones);
    const out: string[] = [], { at, cl } = placed;
    // sous les commandes : le repère n'est PAS monté (rien derrière le verre) ; une bouée dont seule l'étiquette déborde passe
    // au pictogramme (« bl: »)
    if (level === 'far') cl.forEach(c => { if (hit(c.lat, c.lon, at[c.region] === 0 ? CLUSTER : CLUSTER_S)) out.push(c.region); });
    else index.spots.forEach(s => { if (hit(s.lat, s.lon, spotBox(at[`s:${s.slug}`]))) out.push(`s:${s.slug}`); });
    index.buoys.forEach(b => {
      const k = buoySize(at[`b:${b.id}`]);
      if (hit(b.lat, b.lon, k === 2 ? BUOY_SMALL : BUOY_DOT)) out.push(`b:${b.id}`);
      else if (level !== 'far' && k === 0 && hit(b.lat, b.lon, BUOY_SIG)) out.push(`bl:${b.id}`);
    });
    return out.sort().join('|');
  }, [placed, reg, width, height, ins.top, bottom, level, mode, index, me, offline, mapFail]);   // eslint-disable-line react-hooks/exhaustive-deps
  const isMasked = useMemo(() => new Set(masked ? masked.split('|') : []), [masked]);

  const [track, setTrack] = useState(true);
  // changement de thème de carte : tous les repères ; le reste (placement, masquage, valeurs) : chaque repère selon SON aspect (useTrack)
  useEffect(() => { setTrack(true); const t = setTimeout(() => setTrack(false), 700); return () => clearTimeout(t); }, [dark, sat]);

  const last = useRef(0);
  const open = useCallback((id: string) => {
    // l'empilement est empêché par la pile (écrans singuliers, _layout.tsx) ; ceci évite seulement un double retour haptique
    // quand le même toucher arrive deux fois (repère + filet de secours de la carte)
    const now = Date.now(); if (now - last.current < 600) return; last.current = now;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (id.startsWith('b:')) { const b = index.buoys.find(x => x.id === id.slice(2)); if (b) router.push({ pathname: '/bouee/[slug]', params: { slug: b.slug } }); }
    else if (id.startsWith('s:')) router.push({ pathname: '/spot/[slug]', params: { slug: id.slice(2) } });
  }, [index]);
  // Filet de secours : un toucher sur la carte ouvre le repère le plus proche du doigt (balise de bouée à 30 px, spot à
  // 24 px), si le repère lui-même n'a pas reçu le toucher. L'anti-doublon d'open() évite une double ouverture.
  const tapMap = (c: { latitude: number; longitude: number }) => setTimeout(() => {
    // différé : si le repère lui-même a reçu le toucher (avant ou après la carte), open()/zoomTo l'ont noté et on s'arrête
    if (Date.now() - last.current < 600) return;
    const pt = (lat: number, lon: number) => screenRect(lat, lon, { w: 0, h: 0 }, reg, width, height);
    const [tx, ty] = pt(c.latitude, c.longitude);
    let best: { id: string; d: number } | null = null;
    const look = (id: string, lat: number, lon: number, r: number) => {
      const [x, y] = pt(lat, lon), d = Math.hypot(x - tx, y - ty);
      if (d < r && (!best || d < best.d)) best = { id, d };
    };
    // jamais un repère masqué sous les commandes (revue de René)
    index.buoys.forEach(b => { if (fresh[b.id] !== 'off' && !isMasked.has(`b:${b.id}`)) look(`b:${b.id}`, b.lat, b.lon, 30); });
    if (level !== 'far') index.spots.forEach(s => { if (!isMasked.has(`s:${s.slug}`)) look(`s:${s.slug}`, s.lat, s.lon, 24); });
    if (best) open((best as { id: string }).id);
  }, 80);
  const zoomTo = useCallback((c: Cluster) => {
    last.current = Date.now();
    Haptics.selectionAsync().catch(() => {});
    const [la0, lo0, la1, lo1] = c.bounds, d = Math.max(0.6, (la1 - la0) * 1.4, (lo1 - lo0) * 1.4);
    map.current?.animateToRegion({ latitude: (la0 + la1) / 2, longitude: (lo0 + lo1) / 2, latitudeDelta: d, longitudeDelta: d }, 550);
  }, []);

  const locate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Position non autorisée', 'Déplacez la carte ou cherchez un spot. Vous pouvez autoriser la position dans les Réglages de l’iPhone.'); return; }
      const p = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const pos = { lat: p.coords.latitude, lon: p.coords.longitude };
      setMe(pos);
      map.current?.animateToRegion({ latitude: pos.lat, longitude: pos.lon, latitudeDelta: 0.5, longitudeDelta: 0.5 }, 650);
    } catch { Alert.alert('Position indisponible', 'Réessayez dans un instant, ou cherchez un spot.'); }
  };
  const near = useMemo(() => {
    if (!me) return null;
    const sp = index.spots.map(s => ({ s, k: hav({ lat: me.lat, lon: me.lon }, spotPoint(s)) })).sort((a, b) => a.k - b.k).slice(0, 2);
    return { spots: sp, buoy: sp[0] ? refBuoy(index.buoys, sp[0].s) : null };
  }, [me, index]);

  // Un repère masqué n'est pas rendu du tout : une vue vide dans un Marker fait réapparaître l'épingle rouge native d'iOS
  // (vu sur iPhone le 29/11).
  const markers = useMemo(() => {
    const { at, cl } = placed;
    const beacon = (b: Buoy, k: number) => (
      <BuoyMark key={`b:${b.id}`} Pin={Pin} b={b} f={fresh[b.id]} size={k === 0 && isMasked.has(`bl:${b.id}`) ? 1 : k} track={track} onPress={() => open(`b:${b.id}`)} />
    );
    const buoys = index.buoys.filter(b => fresh[b.id] !== 'off' && !isMasked.has(`b:${b.id}`));
    if (level === 'far') {
      return [
        ...cl.filter(c => !isMasked.has(c.region)).map(c => <ClusterMark key={`r:${c.region}`} Pin={Pin} c={c} mode={mode} big={at[c.region] === 0} track={track} onPress={() => zoomTo(c)} />),
        ...buoys.filter(b => at[`b:${b.id}`] >= 0).map(b => beacon(b, at[`b:${b.id}`] + 1)),
      ];
    }
    return [
      // MapLibre : les spots réduits à un point sont dessinés par la carte (calque `dots`), sans vue
      ...index.spots.filter(s => !isMasked.has(`s:${s.slug}`) && !(useML && at[`s:${s.slug}`] < 0)).map(s => <SpotMark key={`s:${s.slug}`} Pin={Pin} s={s} mode={mode} size={at[`s:${s.slug}`]} detail={level === 'near'} fav={isFav(s.slug)} track={track} onPress={() => open(`s:${s.slug}`)} />),
      ...buoys.map(b => beacon(b, buoySize(at[`b:${b.id}`]))),
    ];
  }, [placed, isMasked, level, mode, track, index, fresh, isFav, open, zoomTo, useML, Pin]);   // eslint-disable-line react-hooks/exhaustive-deps
  const dots = useMemo(() => (!useML || level === 'far' ? [] : index.spots
    .filter(s => placed.at[`s:${s.slug}`] < 0 && !isMasked.has(`s:${s.slug}`))
    .map(s => ({ id: s.slug, lat: s.lat, lon: s.lon, col: cellOf(mode, s.now), fav: favs.includes(s.slug) }))), [useML, level, index, placed, isMasked, mode, favs]);

  const ic = glassIsDark('float') ? OG.onAbyss : OG.ink, ic2 = glassIsDark('float') ? OG.onAbyss2 : OG.ink2;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: mapDark ? '#1c2e3a' : '#aed1e2' }]} onLayout={e => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      {useML ? (
        <View style={StyleSheet.absoluteFill}>
          <ML.default ref={map} region0={memRegion || START} night={mapDark} dots={dots} me={me} insetTop={ins.top + 60} insetBottom={bottom + 50}
            onRegion={onRegion} onPress={tapMap} onFail={() => setMapFail(true)}>
            {markers}
          </ML.default>
        </View>
      ) : (
      <MapView ref={map as never} style={StyleSheet.absoluteFill} initialRegion={memRegion || START} onRegionChangeComplete={onRegion} mapType={type}
        userInterfaceStyle={mapDark ? 'dark' : 'light'} showsUserLocation={!!me} showsMyLocationButton={false}
        mapPadding={{ top: ins.top + 60, bottom: bottom + 50, left: 0, right: 0 }} onMarkerPress={e => { const id = e.nativeEvent.id; if (id && !id.startsWith('r:')) open(id); }} onPress={e => tapMap(e.nativeEvent.coordinate)}
        rotateEnabled={false} pitchEnabled={false} showsPointsOfInterests={false} showsBuildings={false} showsCompass={false} toolbarEnabled={false}>
        {markers}
      </MapView>
      )}

      {/* ambiance : voile de ciel en haut, ombre douce en bas (ne captent aucun toucher) */}
      {(amb.phase === 'crepuscule' || amb.phase === 'aube') && <SunGlow east={amb.phase === 'aube'} />}
      <SkyVeil colors={amb.veil} height={ins.top + 130} />
      <LinearGradient pointerEvents="none" colors={['rgba(10,34,51,0)', 'rgba(10,34,51,0.22)']} style={[st.shade, { height: bottom + 90 }]} />

      <View style={[st.top, { top: ins.top + 6 }]}>
        <Pressable onPress={() => router.push('/recherche')} style={({ pressed }) => [{ flex: 1 }, pressed && st.pressed]} accessibilityRole="search" accessibilityLabel="Rechercher un spot, une bouée, une région">
          <Glass radius={24} style={st.search}>
            <Svg width={18} height={18} viewBox="0 0 24 24"><Circle cx={11} cy={11} r={6.5} stroke={ic2} strokeWidth={2} fill="none" /><Path d="M16 16l4.5 4.5" stroke={ic2} strokeWidth={2} strokeLinecap="round" /></Svg>
            <Text style={[st.searchT, { color: ic2 }]}>Spot, bouée, région…</Text>
          </Glass>
        </Pressable>
        {/* vue satellite : Apple Plans (vue hybride), y compris dans la version MapLibre (pas de source satellite libre) */}
        <Pressable onPress={toggleType} style={({ pressed }) => pressed && st.pressed} accessibilityLabel={sat ? 'Passer au plan' : 'Passer en vue satellite'}>
          <Glass radius={24} style={st.round}>
            <Svg width={21} height={21} viewBox="0 0 24 24">
              <Path d="M12 3 2.5 8 12 13l9.5-5z" stroke={ic} strokeWidth={1.8} strokeLinejoin="round" fill={sat ? ic : 'none'} />
              <Path d="m2.5 12.5 9.5 5 9.5-5M2.5 16.5l9.5 5 9.5-5" stroke={ic} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
            </Svg>
          </Glass>
        </Pressable>
      </View>
      <View style={[st.when, { top: ins.top + 62 }]} pointerEvents="none"><Stamp t={index.spots[0]?.now.t} phase={amb.phase} /></View>

      {near && (
        <View style={[st.near, { bottom: bottom + 54 }]}>
          {near.spots.map(({ s, k }) => {
            const wc = windCat(s.now.wind, s.now.wdir, s.ori);
            return (
              <Pressable key={s.slug} onPress={() => open(`s:${s.slug}`)} style={({ pressed }) => [{ flex: 1, minWidth: 0 }, pressed && st.pressed]} accessibilityLabel={`${s.name}, à ${Math.round(k)} kilomètres`}>
                <Glass kind="card" radius={22} style={st.nearCard}>
                  <View style={st.nearHd}><Text style={st.nearN} numberOfLines={1}>{s.name}</Text><Text style={st.nearK}>{k < 1 ? '< 1' : Math.round(k)} km</Text></View>
                  <Text style={st.nearV}>{fr(s.now.hs)}<Text style={st.nearU}> m</Text><Text style={st.nearS}>  {s.now.tp != null ? Math.round(s.now.tp) + ' s' : ''} {sector(s.now.dir)}</Text></Text>
                  <Text style={st.nearW} numberOfLines={1}>vent {s.now.wind ?? '—'} km/h{wc ? ` · ${WIND_WORD[wc]}` : ''}</Text>
                </Glass>
              </Pressable>
            );
          })}
          {near.buoy && <NearBuoy b={near.buoy.b} onPress={() => open(`b:${near.buoy!.b.id}`)} />}
          <Pressable onPress={() => setMe(null)} style={st.nearX} hitSlop={8} accessibilityLabel="Fermer « Autour de vous »"><Text style={st.nearXT}>×</Text></Pressable>
        </View>
      )}

      <View style={[st.row, { bottom }]}>
        <Glass radius={22} style={st.seg}>
          {(['houle', 'periode', 'vent'] as Mode[]).map(m => {
            const on = mode === m;
            return (
              <Pressable key={m} onPress={() => setMode(m)} style={st.segB} accessibilityRole="button" accessibilityState={{ selected: on }}>
                {on && <LinearGradient colors={ABYSS_GRADIENT} style={[StyleSheet.absoluteFill, st.segOn]} />}
                <Text style={[st.segT, { color: on ? OG.onAbyss : ic2 }, on && { fontFamily: F.tX }]}>{m === 'houle' ? 'Houle' : m === 'periode' ? 'Période' : 'Vent'}</Text>
              </Pressable>
            );
          })}
        </Glass>
        <Pressable onPress={locate} style={({ pressed }) => pressed && st.pressed} accessibilityLabel="Me localiser">
          <Glass kind={me ? 'abyss' : 'float'} radius={22} style={st.loc}>
            <Svg width={19} height={19} viewBox="0 0 24 24"><Path d="M20.5 3.5 3.5 10.6l7 2.4 2.4 7z" stroke={me ? OG.onAbyss : ic} strokeWidth={1.9} strokeLinejoin="round" fill={me ? OG.onAbyss : 'none'} /></Svg>
          </Glass>
        </Pressable>
      </View>
      {(offline || (useML && mapFail)) && <View pointerEvents="none" style={[st.offline, { bottom: bottom + 52 }]}><Text style={st.offlineT}>{offline ? 'Hors connexion : fond de carte peut-être absent' : 'Fond de carte indisponible pour le moment'}</Text></View>}
    </View>
  );
}

const cellOf = (mode: Mode, n: SpotLite['now']) => (mode === 'vent' ? windCell(n.wind) : mode === 'periode' ? periodCell(n.tp) : sizeCell(n.hs));
const catCol = (c: ReturnType<typeof windCat>) => (c === 'offshore' || c === 'side-off' ? C.off : c === 'de côté' ? C.side : c === 'onshore' ? C.on : C.ink3);

/** Pastille de couleur (code couleur de la frise) avec la flèche de direction. */
function Swatch({ color, dir, light }: { color: string; dir?: number | null; light?: boolean }) {
  return <View style={[st.sw, { backgroundColor: color }]}>{dir != null && <Arrow dir={dir} size={10} color={light ? OG.ink : '#ffffff'} />}</View>;
}

/** Valeurs avec unités : houle = hauteur + période + direction (D5) ; vent = force, direction, orientation. */
function Values({ mode, s, onDark }: { mode: Mode; s: SpotLite; onDark?: boolean }) {
  const n = s.now, wc = windCat(n.wind, n.wdir, s.ori), ink = onDark ? OG.onAbyss : OG.ink, ink2 = onDark ? OG.onAbyss2 : OG.ink2;
  const bg = cellOf(mode, n);
  if (mode === 'vent') return (
    <View style={st.vals}><Swatch color={bg} dir={n.wdir} light /><Text style={[st.v, { color: ink }]}>{n.wind ?? '—'}<Text style={st.u}> km/h</Text></Text>{!!wc && <View style={[st.wdot, { backgroundColor: catCol(wc) }]} />}</View>
  );
  if (mode === 'periode') return (
    <View style={st.vals}><Swatch color={bg} light /><Text style={[st.v, { color: ink }]}>{n.tp != null ? Math.round(n.tp) : '—'}<Text style={st.u}> s</Text></Text><Text style={[st.v2, { color: ink2 }]}>{fr(n.hs)} m</Text></View>
  );
  return (
    <View style={st.vals}><Swatch color={bg} dir={n.dir} light /><Text style={[st.v, { color: ink }]}>{fr(n.hs)}<Text style={st.u}> m</Text></Text><Text style={[st.v2, { color: ink2 }]}>{n.tp != null ? `${Math.round(n.tp)} s` : ''}</Text></View>
  );
}

/** Repère générique : Apple Plans (react-native-maps) ou MapLibre (HoulalahMap.Pin), mêmes vues et mêmes libellés VoiceOver.
 *  ax = fraction de la largeur w où tombe le point (0,5 = centre). */
type PinP = { id: string; lat: number; lon: number; ax?: number; w?: number; z?: number; track?: boolean; label: string; onPress: () => void; children: ReactElement };
type PinC = (p: PinP) => ReactElement;
function ApplePin({ id, lat, lon, ax = 0.5, z, track, label, onPress, children }: PinP) {
  return (
    <Marker identifier={id} coordinate={{ latitude: lat, longitude: lon }} onPress={onPress} tracksViewChanges={track}
      anchor={{ x: ax, y: 0.5 }} zIndex={z} accessibilityLabel={label}>{children}</Marker>
  );
}

/** Revue de René (PR #23) : tracksViewChanges vrai 0,7 s après un changement de l'ASPECT du repère seulement (pas à chaque
 *  déplacement de carte qui fait varier le masquage d'autres repères). */
function useTrack(sig: string) {
  const [t, setT] = useState(true);
  useEffect(() => { setT(true); const x = setTimeout(() => setT(false), 700); return () => clearTimeout(x); }, [sig]);
  return t;
}

function SpotMark({ Pin, s, mode, size, detail, fav, track, onPress }: { Pin: PinC; s: SpotLite; mode: Mode; size: number; detail: boolean; fav: boolean; track: boolean; onPress: () => void }) {
  const n = s.now, tr = useTrack(`${size}|${detail}|${fav}|${mode}|${n.hs}|${n.tp}|${n.dir}|${n.wind}|${n.wdir}`) || track, wc = windCat(n.wind, n.wdir, s.ori), bg = cellOf(mode, n);
  const label = mode === 'vent'
    ? `${s.name}${fav ? ', favori' : ''}, vent ${n.wind ?? '—'} kilomètres heure, ${sector(n.wdir)}${wc ? ', ' + WIND_WORD[wc] : ''}`
    : `${s.name}${fav ? ', favori' : ''}, houle ${fr(n.hs)} mètre, ${n.tp != null ? Math.round(n.tp) + ' secondes' : ''}, ${sector(n.dir)}`;
  const big = size === 0 && detail, pill = size === 0 || (detail && size === 1), mini = size === (detail ? 2 : 1);
  return (
    <Pin id={`s:${s.slug}`} lat={s.lat} lon={s.lon} onPress={onPress} track={tr} z={fav ? 7 : big ? 6 : pill ? 5 : 1} label={label}>
      {big ? (
        <View style={[st.detail, fav && st.favPill]}>
          <Text style={[st.dName, fav && { color: OG.onAbyss }]} numberOfLines={1}>{fav ? '★ ' : ''}{s.name}</Text>
          <Values mode={mode} s={s} onDark={fav} />
        </View>
      ) : pill ? (
        <View style={[st.pill, fav && st.favPill]}><Values mode={mode} s={s} onDark={fav} />{fav && <Text style={st.star}>★</Text>}</View>
      ) : mini ? (
        <View style={[st.mini, fav && st.favPill]}><Swatch color={bg} dir={mode === 'vent' ? n.wdir : mode === 'houle' ? n.dir : null} light /><Text style={[st.v, fav && { color: OG.onAbyss }]}>{mode === 'vent' ? n.wind ?? '—' : mode === 'periode' ? (n.tp != null ? Math.round(n.tp) : '—') : fr(n.hs)}<Text style={st.u}>{mode === 'vent' ? ' km/h' : mode === 'periode' ? ' s' : ' m'}</Text></Text></View>
      ) : (
        <View style={st.hit}><View style={[st.dot, { backgroundColor: bg }, fav && st.dotFav]} /></View>
      )}
    </Pin>
  );
}

function ClusterMark({ Pin, c, mode, big, track, onPress }: { Pin: PinC; c: Cluster; mode: Mode; big: boolean; track: boolean; onPress: () => void }) {
  const u = mode === 'vent' ? ' km/h' : mode === 'periode' ? ' s' : ' m';
  const f = (v: number | null) => (v == null ? '—' : mode === 'houle' ? fr(v) : String(Math.round(v)));
  const range = c.min == null ? '—' : f(c.min) === f(c.max) ? `${f(c.max)}${u}` : `${f(c.min)}–${f(c.max)}${u}`;
  const lo = mode === 'vent' ? windCell(c.min) : mode === 'periode' ? periodCell(c.min) : sizeCell(c.min);
  const hi = mode === 'vent' ? windCell(c.max) : mode === 'periode' ? periodCell(c.max) : sizeCell(c.max);
  const tr = useTrack(`${big}|${range}|${c.n}|${mode}`) || track;
  return (
    <Pin id={`r:${c.region}`} lat={c.lat} lon={c.lon} onPress={onPress} track={tr} z={5} label={`${regionName(c.region)}, ${c.n} spots, ${range}. Toucher pour zoomer`}>
      <View style={[st.cluster, !big && st.clusterS]}>
          <LinearGradient colors={[hi, lo]} style={st.cBand} />
          {big ? (
            <View>
              <Text style={st.cName} numberOfLines={1}>{regionName(c.region)} <Text style={st.cN}>· {c.n}</Text></Text>
              <Text style={st.cVal}>{range}</Text>
            </View>
          ) : <Text style={st.cName} numberOfLines={1}>{regionName(c.region)} <Text style={st.cVal}>{range}</Text></Text>}
      </View>
    </Pin>
  );
}

/** Bouée V2 : pictogramme doré sur abysse (or = mesure réelle), halo STATIQUE en direct (aucune animation dans un repère,
 *  revue de René). size : 0 = signature (nom, hauteur · période), 1 = pictogramme, 2 = petit pictogramme. Largeur fixe
 *  pour que l'ancre tombe au centre du pictogramme. */
function BuoyMark({ Pin, b, f, size, track, onPress }: { Pin: PinC; b: Buoy; f: Fresh; size: number; track: boolean; onPress: () => void }) {
  const tr = useTrack(`${f}|${size}|${b.hs}|${b.tp}|${b.tm}`) || track, d = size === 2 ? 22 : BADGE, w = size === 0 ? BUOY_W : d + 2 * BUOY_PAD;
  return (
    <Pin id={`b:${b.id}`} lat={b.lat} lon={b.lon} onPress={onPress} track={tr} ax={(BUOY_PAD + d / 2) / w} w={w} z={8}
      label={`Bouée ${b.name}, mesure ${fr(b.hs)} mètre${perTxt(b) ? ', ' + perTxt(b) : ''}, ${f === 'live' ? 'en direct' : f === 'recent' ? 'récente' : 'ancienne'}`}>
      <View style={{ width: w, height: d + 2 * BUOY_PAD }}>
        <View style={[st.bu, size === 0 && st.buLab]}>
          <BuoyBadge size={d} f={f} />
          {size === 0 && (
            <View style={{ flexShrink: 1 }}>
              <View style={st.buRow}>{f === 'live' && <View style={st.liveDot} />}<Text style={st.buName} numberOfLines={1}>{b.name}</Text></View>
              <Text style={st.buLabT} numberOfLines={1}>{fr(b.hs)} m{perTxt(b) ? ` · ${perTxt(b)}` : ''}</Text>
            </View>
          )}
        </View>
      </View>
    </Pin>
  );
}

function NearBuoy({ b, onPress }: { b: Buoy; onPress: () => void }) {
  const f = freshOf(b);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1, minWidth: 0 }, pressed && st.pressed]} accessibilityLabel={`Bouée ${b.name}`}>
      <Glass kind="abyss" radius={22} style={st.nearCard}>
        <View style={st.nearHd}><View style={[st.ndot, { backgroundColor: f === 'live' ? OG.live : OG.onAbyss3 }]} /><Text style={[st.nearN, { color: OG.gold }]} numberOfLines={1}>{b.name}</Text></View>
        <Text style={[st.nearV, { color: OG.gold }]}>{fr(b.hs)}<Text style={st.nearU}> m</Text></Text>
        <Text style={[st.nearW, { color: OG.onAbyss2 }]} numberOfLines={1}>{perTxt(b)}{perTxt(b) ? ' · ' : ''}{f === 'live' ? 'en direct' : 'mesure'}</Text>
      </Glass>
    </Pressable>
  );
}

const mark = { shadowColor: OG.abyss, shadowOpacity: 0.22, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4 } as const;

const st = themed(() => StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingLeft: 5, paddingRight: 10, borderRadius: 15, backgroundColor: 'rgba(253,251,247,0.94)', borderWidth: StyleSheet.hairlineWidth, borderColor: '#ffffff', ...mark },
  favPill: { backgroundColor: OG.abyss, borderColor: 'rgba(243,239,230,0.3)' },
  star: { color: OG.onAbyss, fontSize: 10, marginLeft: 1 },
  detail: { minWidth: 100, maxWidth: 150, paddingLeft: 6, paddingRight: 10, paddingTop: 4, paddingBottom: 5, borderRadius: 15, backgroundColor: 'rgba(253,251,247,0.94)', borderWidth: StyleSheet.hairlineWidth, borderColor: '#ffffff', ...mark },
  dName: { fontFamily: F.tX, fontSize: 11, color: OG.ink, marginBottom: 2, marginLeft: 3 },
  vals: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sw: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  v: { fontFamily: F.num, fontSize: 12.5, color: OG.ink, letterSpacing: -0.4 },
  u: { fontFamily: F.tX, fontSize: 9.5, letterSpacing: 0 },
  v2: { fontFamily: F.tX, fontSize: 10.5, color: OG.ink2 },
  wdot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: '#ffffff' },
  hit: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: OG.nacre, ...mark },
  dotFav: { borderColor: OG.abyss, width: 12, height: 12, borderRadius: 6 },
  cluster: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 12, height: 44, borderRadius: 22, backgroundColor: 'rgba(253,251,247,0.95)', borderWidth: StyleSheet.hairlineWidth, borderColor: '#ffffff', ...mark },
  clusterS: { height: 30, paddingRight: 11, maxWidth: CLUSTER_S.w },
  cBand: { width: 8, alignSelf: 'stretch', marginVertical: 6, borderRadius: 4 },
  cName: { fontFamily: F.tX, fontSize: 11.5, color: OG.ink },
  cN: { fontFamily: F.tB, color: OG.ink3 },
  cVal: { fontFamily: F.num, fontSize: 12.5, color: OG.ink, letterSpacing: -0.4 },
  bu: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, padding: BUOY_PAD, borderRadius: (BADGE + 2 * BUOY_PAD) / 2 },
  buLab: { paddingRight: 11, maxWidth: BUOY_W, backgroundColor: 'rgba(10,34,51,0.9)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(242,198,107,0.5)', ...mark },
  buRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  buName: { fontFamily: F.tX, fontSize: 9.5, letterSpacing: 0.6, color: OG.onAbyss2, textTransform: 'uppercase' },
  buLabT: { fontFamily: F.num, fontSize: 12, color: OG.gold, letterSpacing: -0.3 },
  mini: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingLeft: 3, paddingRight: 8, borderRadius: 13, backgroundColor: 'rgba(253,251,247,0.94)', borderWidth: StyleSheet.hairlineWidth, borderColor: '#ffffff', ...mark },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: OG.live },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 10 },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  searchT: { fontFamily: F.t, fontSize: 15 },
  round: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  when: { position: 'absolute', left: 16 },
  row: { position: 'absolute', left: 22, right: 22, height: 44, flexDirection: 'row', gap: 10 },
  seg: { flex: 1, height: 44, padding: 3, flexDirection: 'row', gap: 2 },
  segB: { flex: 1, borderRadius: 19, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  segOn: { borderRadius: 19 },
  segT: { fontFamily: F.tB, fontSize: 13 },
  loc: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  offline: { position: 'absolute', alignSelf: 'center', paddingHorizontal: 12, height: 26, borderRadius: 13, backgroundColor: C.warnBg, justifyContent: 'center' },
  offlineT: { fontFamily: F.tX, fontSize: 11.5, color: C.warn },
  near: { position: 'absolute', left: 12, right: 12, height: 100, flexDirection: 'row', gap: 8 },
  nearCard: { flex: 1, padding: 11, justifyContent: 'space-between' },
  nearHd: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'space-between' },
  nearN: { flexShrink: 1, fontFamily: F.tX, fontSize: 13.5, color: C.ink },
  nearK: { fontFamily: F.tB, fontSize: 11, color: C.ink2 },
  nearV: { fontFamily: F.numX, fontSize: 20, color: C.ink, letterSpacing: -0.8 },
  nearU: { fontFamily: F.tB, fontSize: 11, letterSpacing: 0 },
  nearS: { fontFamily: F.tX, fontSize: 11.5, color: C.ink2, letterSpacing: 0 },
  nearW: { fontFamily: F.tB, fontSize: 11, color: C.ink2 },
  nearX: { position: 'absolute', top: -12, right: -4, width: 26, height: 26, borderRadius: 13, backgroundColor: OG.abyss, alignItems: 'center', justifyContent: 'center' },
  nearXT: { color: OG.onAbyss, fontFamily: F.tX, fontSize: 15, marginTop: -2 },
  ndot: { width: 8, height: 8, borderRadius: 4 },
}));
