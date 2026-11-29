/** Onglet « Ma côte » : tableau de bord personnel (P1 du porteur, 28/11). Pour chaque favori :
 *  - la prévision de l'heure (houle = hauteur + période + direction ensemble, D5 ; vent rapporté à la plage) ;
 *  - une MINI-FRISE des 48 prochaines heures (toutes les 3 h : barre de houle à l'échelle 0-3 m, filet d'orientation du
 *    vent dessous, jours marqués), tirée de la fiche déjà préchargée pour le hors-connexion (aucune requête en plus) ;
 *  - la dernière mesure de sa bouée de référence (or = mesure).
 *  Ajout d'un spot depuis l'écran, comparateur accessible en haut. Aucun score, classement ni recommandation : l'ordre est
 *  celui où vous avez ajouté vos spots. */
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import Arrow from './Arrow';
import { ageTxt, freshOf, fr, loadSheetShared, perTxt, refBuoy, regionName, sector, Sheet, SpotLite, WIND_WORD, windCat } from './data';
import { Appear, Band, BuoyBadge, Glass, OG, useAmbiance } from './ocean';
import { valueAt } from './series';
import Stamp from './Stamp';
import { useData, useMinute } from './store';
import { useBarSpace } from './TabBar';
import { C, F, isDark, sizeCell, themed } from './theme';
import { partsIn, placeTz, tMs } from './time';

const J = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

export default function MaCote() {
  const { index, favs, setCompare } = useData();
  useMinute();
  const ins = useSafeAreaInsets(), pad = useBarSpace();
  const spots = favs.map(f => index!.spots.find(s => s.slug === f)).filter((s): s is SpotLite => !!s);
  const t = spots[0]?.now.t ?? index!.spots[0]?.now.t;
  const compare = () => { Haptics.selectionAsync().catch(() => {}); setCompare(spots.slice(0, 4).map(s => s.slug)); router.push('/comparer'); };
  // ambiance du bandeau : soleil au premier favori (sinon au centre de la côte)
  const home = spots[0] ?? index!.spots[0];
  const amb = useAmbiance(home?.lat ?? 44.5, home?.lon ?? -1.3);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: st.page.backgroundColor }} contentContainerStyle={{ paddingTop: ins.top + 10, paddingBottom: pad }}>
      <Band colors={amb.band} height={ins.top + 250} phase={amb.phase} fadeTo={st.page.backgroundColor as string} />
      <View style={st.top}>
        <Text style={st.h1}>Ma côte</Text>
        {spots.length >= 2 && (
          <Pressable onPress={compare} style={({ pressed }) => pressed && st.pressed} accessibilityLabel="Comparer mes spots">
            <View style={st.cmp}>
              <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M6 20V10M12 20V4M18 20v-7" stroke={OG.onAbyss} strokeWidth={2.4} strokeLinecap="round" /></Svg>
              <Text style={st.cmpT}>Comparer</Text>
            </View>
          </Pressable>
        )}
      </View>
      <View style={{ paddingHorizontal: 20, marginBottom: 6 }}><Stamp t={t} phase={amb.phase} /></View>

      {spots.length ? spots.map(s => <FavCard key={s.slug} s={s} />) : (
        <View style={st.empty}>
          <Text style={st.emptyT}>Vos spots, d’un coup d’œil</Text>
          <Text style={st.emptyS}>Ajoutez vos spots : chacun aura ici sa prévision des 48 prochaines heures et la mesure de sa bouée. Leurs données restent lisibles sans réseau.</Text>
        </View>
      )}

      <Pressable onPress={() => router.push({ pathname: '/recherche', params: { pick: 'fav' } })} style={({ pressed }) => [st.add, pressed && st.pressed]} accessibilityLabel="Ajouter un spot à Ma côte">
        <Text style={st.addT}>+ Ajouter un spot</Text>
      </Pressable>
    </ScrollView>
  );
}

function FavCard({ s }: { s: SpotLite }) {
  const { index } = useData();
  const n = s.now, wc = windCat(n.wind, n.wdir, s.ori), ref = refBuoy(index!.buoys, s);
  const col = wc === 'offshore' || wc === 'side-off' ? C.off : wc === 'de côté' ? C.side : wc === 'onshore' ? C.on : C.ink2;
  return (
    <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); router.push({ pathname: '/spot/[slug]', params: { slug: s.slug } }); }}
      style={({ pressed }) => [st.cardWrap, pressed && st.pressed]} accessibilityLabel={`${s.name}, houle ${fr(n.hs)} mètre, ${n.tp != null ? Math.round(n.tp) + ' secondes' : ''}, vent ${n.wind ?? '—'} kilomètres heure${wc ? ', ' + WIND_WORD[wc] : ''}`}>
      <Glass kind="card" radius={28} style={st.card}>
      <View style={st.cardHd}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.name} numberOfLines={1}>{s.name}</Text>
          <Text style={st.reg} numberOfLines={1}>{regionName(s.region)}</Text>
        </View>
        <View style={st.now}>
          <Text style={st.v}>{fr(n.hs)}<Text style={st.u}> m</Text></Text>
          <View style={st.vRow}><Text style={st.s}>{n.tp != null ? `${Math.round(n.tp)} s` : '—'}</Text><Arrow dir={n.dir} size={10} color={C.ink2} /><Text style={st.s}>{sector(n.dir)}</Text></View>
        </View>
        <View style={st.now}>
          <Text style={st.v}>{n.wind ?? '—'}<Text style={st.u}> km/h</Text></Text>
          <Text style={[st.s, wc && wc !== 'lisse' && { color: col, fontFamily: F.tX }]} numberOfLines={1}>{wc ? WIND_WORD[wc] : sector(n.wdir)}</Text>
        </View>
      </View>
      <Strip s={s} />
      {ref && (
        <View style={st.buoy}>
          <BuoyBadge size={24} f={freshOf(ref.b)} />
          <Text style={st.bk} numberOfLines={1}>{ref.isRef ? '' : 'Alt. '}{ref.b.name}</Text>
          <Text style={st.bv}>{fr(ref.b.hs)} m{perTxt(ref.b) ? ` · ${perTxt(ref.b)}` : ''}</Text>
          <Text style={st.ba}>{ageTxt(ref.b.time)}</Text>
          {/* alternative dite en clair (règle commune V2) ; l'âge de la référence passe avant, jamais tronqué */}
          {ref.alt && <Text style={st.balt} numberOfLines={1}>{freshOf(ref.alt.b) === 'live' ? '● ' : ''}{ref.alt.b.name} {fr(ref.alt.b.hs)}</Text>}
        </View>
      )}
      </Glass>
    </Pressable>
  );
}

/** Courbe de houle 48 h (V2 validée le 29/11) : prévision du spot heure par heure, lue par instant exact (src/series.ts),
 *  sur une ÉCHELLE COMMUNE 0–3 m pour comparer les favoris d'un coup d'œil ; nuits ombrées (lever / coucher publiés du
 *  spot), repères toutes les 6 h, flèches de vent toutes les 3 h colorées selon l'orientation à la plage. Aucune mesure n'est
 *  posée sur la courbe (lieu et instants différents) : la bouée a sa propre ligne sous la courbe. */
const CH = 60, TOP = 3, W = 329;   // repère fixe étiré à la largeur de la carte (pas de mesure à l'affichage)
function Strip({ s }: { s: SpotLite }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let alive = true;
    loadSheetShared(s.slug).then(r => { if (alive) setSheet(r.data); }, () => { if (alive) setErr(true); });
    return () => { alive = false; };
  }, [s.slug]);
  if (!sheet) return <View style={st.curveBox}><Text style={st.stripMsg}>{err ? 'Prévision 48 h indisponible hors connexion' : ' '}</Text></View>;
  const t0 = tMs(sheet.t0), tz = placeTz(sheet), start = Math.floor(Date.now() / 36e5) * 36e5, end = start + 48 * 36e5;
  const pts = Array.from({ length: 49 }, (_, k) => { const ms = start + k * 36e5; return { k, ms, p: partsIn(ms, tz), hs: valueAt(t0, sheet.hs, ms) }; });
  const vals = pts.map(p => p.hs).filter((v): v is number => v != null);
  // shortcut: une houle de plus de 3 m agrandit l'échelle de CETTE carte seulement ; échelle partagée entre cartes si ça arrive souvent
  const top = Math.max(TOP, Math.ceil(Math.max(0, ...vals)));
  const w = W, x = (k: number) => (k * w) / 48, pct = (k: number) => `${(k / 48) * 100}%` as const, y = (v: number) => CH - (v / top) * (CH - 4);
  const line = curve(pts.map(p => (p.hs == null ? null : [x(p.k), y(p.hs)] as [number, number])));
  const nights = (sheet.sun?.sunset || []).map((st0, i) => [tMs(st0), sheet.sun!.sunrise[i + 1] ? tMs(sheet.sun!.sunrise[i + 1]) : NaN])
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > start && a < end)
    .map(([a, b]) => [x((Math.max(a, start) - start) / 36e5), x((Math.min(b, end) - start) / 36e5)]);
  const winds = pts.filter(p => p.k % 3 === 0).map(p => {
    const v = valueAt(t0, sheet.wind, p.ms), d = valueAt(t0, sheet.wdir, p.ms);
    return { k: p.k, d, c: windCat(v, d, sheet.ori) };
  });
  const cc = (c: ReturnType<typeof windCat>) => (c === 'offshore' || c === 'side-off' ? C.off : c === 'de côté' ? C.side : c === 'onshore' ? C.on : C.ink3);
  const lo = vals.length ? Math.min(...vals) : null, hi = vals.length ? Math.max(...vals) : null;
  return (
    <View accessibilityLabel={hi != null ? `48 prochaines heures : houle de ${fr(lo)} à ${fr(hi)} mètre` : 'Prévision 48 h indisponible'}>
      <Appear>
        <Svg width="100%" height={CH} viewBox={`0 0 ${W} ${CH}`} preserveAspectRatio="none">
          <Defs><LinearGradient id={`f${s.slug}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={OG.ocean} stopOpacity={0.32} /><Stop offset="1" stopColor={OG.ocean} stopOpacity={0.02} /></LinearGradient></Defs>
          {nights.map(([a, b], i) => <Rect key={i} x={a} y={0} width={b - a} height={CH} fill={isDark() ? '#000000' : C.ink} opacity={isDark() ? 0.22 : 0.045} />)}
          {[1, 2].map(m => <Line key={m} x1={0} x2={w} y1={y(m)} y2={y(m)} stroke={C.ink} strokeOpacity={0.07} />)}
          {/* repères temporels : minuit en pointillé, petites graduations toutes les 6 h */}
          {pts.filter(p => p.k > 0 && p.k < 48 && p.p.h % 6 === 0).map(p => p.p.h === 0
            ? <Line key={p.k} x1={x(p.k)} x2={x(p.k)} y1={0} y2={CH} stroke={C.ink} strokeOpacity={0.22} strokeDasharray="2 3" />
            : <Line key={p.k} x1={x(p.k)} x2={x(p.k)} y1={CH - 5} y2={CH} stroke={C.ink} strokeOpacity={0.3} />)}
          {!!line && <Path d={`${line} L${x(48)},${CH} L0,${CH} Z`} fill={`url(#f${s.slug})`} />}
          {!!line && <Path d={line} fill="none" stroke={isDark() ? '#7cc0e0' : OG.oceanDeep} strokeWidth={2} strokeLinecap="round" />}
          <SvgText x={w - 2} y={y(2) - 3} fontSize={8.5} fontFamily={F.tB} fill={C.ink3} textAnchor="end">2 m</SvgText>
        </Svg>
      </Appear>
      <View style={st.hrs}>
        {/* « maint. » seulement s'il ne touche pas le premier repère (minuit tout proche) */}
        {!pts.some(p => p.k > 2 && p.k <= 7 && p.p.h % 6 === 0) && <Text style={[st.hr, st.hrNow, { left: 0 }]}>maint.</Text>}
        {pts.filter(p => p.k > 2 && p.k < 48 && p.p.h % 6 === 0).map(p => (
          <Text key={p.k} style={[st.hr, { left: pct(p.k) }, p.p.h === 0 && st.hrDay]}>{p.p.h === 0 ? J[p.p.wd] : `${p.p.h} h`}</Text>
        ))}
      </View>
      <View style={st.winds} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {winds.map(v => v.d != null && <View key={v.k} style={[st.wArrow, { left: pct(v.k) }]}><Arrow dir={v.d} size={11} color={cc(v.c)} /></View>)}
      </View>
    </View>
  );
}

/** Courbe lissée (Catmull-Rom) par segments continus ; un trou de données coupe la courbe (jamais de valeur inventée). */
function curve(p: ([number, number] | null)[]) {
  let d = '';
  for (let i = 0; i < p.length; i++) {
    const b = p[i]; if (!b) continue;
    const a = p[i - 1];
    if (!a) { d += `M${b[0].toFixed(1)},${b[1].toFixed(1)}`; continue; }
    const z = p[i - 2] ?? a, c = p[i + 1] ?? b;
    d += ` C${(a[0] + (b[0] - z[0]) / 6).toFixed(1)},${(a[1] + (b[1] - z[1]) / 6).toFixed(1)} ${(b[0] - (c[0] - a[0]) / 6).toFixed(1)},${(b[1] - (c[1] - a[1]) / 6).toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
  }
  return d;
}

const st = themed(() => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 8 },
  page: { backgroundColor: isDark() ? C.bg : OG.sand },
  h1: { fontFamily: F.num, fontSize: 30, color: OG.onAbyss, letterSpacing: -1.2 },
  cmp: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(253,251,247,0.16)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(253,251,247,0.45)' },
  cmpT: { fontFamily: F.tX, fontSize: 13, color: OG.onAbyss },
  cardWrap: { marginHorizontal: 12, marginTop: 12 },
  card: { padding: 16, gap: 10 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  cardHd: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: F.num, fontSize: 17, color: C.ink, letterSpacing: -0.5 },
  reg: { fontFamily: F.tB, fontSize: 12, color: C.ink3, marginTop: 2 },
  now: { alignItems: 'flex-end' },
  vRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  v: { fontFamily: F.num, fontSize: 17, color: C.ink, letterSpacing: -0.6 },
  u: { fontFamily: F.tB, fontSize: 10.5, letterSpacing: 0 },
  s: { fontFamily: F.tB, fontSize: 11.5, color: C.ink2 },
  curveBox: { height: CH + 26, justifyContent: 'center' },
  hrs: { height: 13, marginTop: 2 },
  hr: { position: 'absolute', width: 44, marginLeft: -22, textAlign: 'center', fontFamily: F.tB, fontSize: 10, color: C.ink2 },
  hrNow: { marginLeft: 0, textAlign: 'left', fontFamily: F.tX, color: C.ink },
  hrDay: { fontFamily: F.tX, color: C.ink },
  winds: { height: 13 },
  wArrow: { position: 'absolute', top: 1, width: 12, marginLeft: -6, alignItems: 'center' },
  balt: { flexShrink: 1, fontFamily: F.tX, fontSize: 10.5, color: C.onBuoy, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 9, backgroundColor: 'rgba(253,251,247,0.1)' },
  stripMsg: { fontFamily: F.tB, fontSize: 12, color: C.ink3, alignSelf: 'center' },
  col: { flex: 1, alignItems: 'stretch', gap: 2 },
  barBox: { height: 38, justifyContent: 'flex-end', borderRadius: 4, backgroundColor: C.soft, overflow: 'hidden' },
  mid: { position: 'absolute', left: 0, right: 0, top: 19, height: StyleSheet.hairlineWidth, backgroundColor: C.line },
  scale: { width: 24, height: 38, marginBottom: 20, justifyContent: 'space-between' },   // 20 = filet du vent + heures sous les barres
  scaleT: { fontFamily: F.tB, fontSize: 8.5, lineHeight: 10, color: C.ink3 },
  bar: { borderRadius: 4 },
  wind: { height: 3, borderRadius: 2 },
  hh: { fontFamily: F.tB, fontSize: 9, color: C.ink3, textAlign: 'center', height: 13, width: 40, alignSelf: 'center' },   // déborde de sa colonne étroite : « dim. » entier
  hhDay: { fontFamily: F.tX, color: C.ink },
  stripCap: { fontFamily: F.tB, fontSize: 11.5, color: C.ink2, marginTop: 4 },
  buoy: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingLeft: 2, paddingRight: 12, borderRadius: 17, backgroundColor: OG.abyss, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(242,198,107,0.35)' },
  bdot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.onBuoy2 },
  bk: { flexShrink: 1, fontFamily: F.tX, fontSize: 11.5, color: C.onBuoy },
  bv: { fontFamily: F.num, fontSize: 12, color: C.measureOnBuoy },
  ba: { marginLeft: 'auto', fontFamily: F.tB, fontSize: 11, color: C.onBuoy2 },
  empty: { marginHorizontal: 12, marginTop: 10, padding: 22, borderRadius: 26, backgroundColor: C.card, gap: 8 },
  emptyT: { fontFamily: F.num, fontSize: 18, color: C.ink, letterSpacing: -0.5 },
  emptyS: { fontFamily: F.t, fontSize: 14, lineHeight: 20, color: C.ink2 },
  add: { alignSelf: 'center', marginTop: 16, height: 46, paddingHorizontal: 22, borderRadius: 23, borderWidth: 1.5, borderColor: C.ink, borderStyle: 'dashed', justifyContent: 'center' },
  addT: { fontFamily: F.tX, fontSize: 14, color: C.ink },
}));
