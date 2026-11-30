import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import Arrow from './Arrow';
import { ageTxt, Buoy, buoyFits, dayTxt, BuoySheet, fr, freshOf, hav, Index, isLive, loadBuoy, perTxt, refBuoy, sector, spotPoint } from './data';
import { useReloaded } from './useReloaded';
import { hhIn, tMs } from './time';
import Info from './Info';
import { LinearGradient } from 'expo-linear-gradient';
import { ABYSS_GRADIENT, Appear, BuoyBadge, OG, SHADOW } from './ocean';
import { Blink } from './Live';
import { useData, useMinute } from './store';
import { useBarSpace } from './TabBar';
import { C, F, themed } from './theme';

/** Bouée du large : Gascogne (« large ») et les bouées Copernicus dites « au large » (Donostia, Bilbao-Vizcaya…). */
const offsh = (b: Buoy) => !!b.large || /^au large/.test(b.sub ?? '');
const ZONES = ['Bretagne', 'Golfe de Gascogne', 'Espagne', 'Portugal'];
/** Grande zone de côte d'une bouée, d'après sa position. */
const zone = (b: Buoy) => (b.lat < 42 ? 'Portugal' : b.lat < 44.5 && b.lon < -1.8 ? 'Espagne' : b.lat > 47 ? 'Bretagne' : 'Golfe de Gascogne');
/** En Espagne, on suit la côte : de la frontière vers l'ouest le long de la côte nord, puis la Galice vers le sud. */
const alongSpain = (a: Buoy, b: Buoy) => {
  const k = (x: Buoy) => (x.lat >= 43 ? -x.lon : 100 - x.lat);
  return k(a) - k(b);
};

/** Feu de fraîcheur, selon la cadence de la station (règle commune avec le site, src/rules.ts) : vert qui clignote (en direct),
 *  sable (récente), gris (ancienne ou muette). */
const STATUS = { live: 'En direct', recent: 'Récente', old: 'Ancienne', off: 'Indisponible' } as const;

function Lamp({ b }: { b: Buoy; i?: number }) {
  return <BuoyBadge size={30} f={freshOf(b)} />;   // V2 : même pictogramme que sur la carte (halo statique en direct)
}

/** Historique des 24 dernières heures (V2) : UNIQUEMENT les relevés réels de la bouée, reliés point à point ; un trou de plus
 *  de 3 h coupe la ligne (jamais de valeur inventée). Rien si moins de deux relevés. */
function History({ slug }: { slug: string }) {
  const { data } = useReloaded<BuoySheet>(loadBuoy, slug);
  const w = 300;   // repère fixe étiré à la largeur de la carte
  const obs = (data?.obs || []).map(o => ({ t: tMs(o.t), hs: o.hs })).filter((o): o is { t: number; hs: number } => o.hs != null && Number.isFinite(o.t));
  const end = obs.length ? obs[obs.length - 1].t : 0, pts = obs.filter(o => o.t >= end - 24 * 36e5);
  if (pts.length < 2) return null;
  const lo = Math.min(...pts.map(o => o.hs)), hi = Math.max(...pts.map(o => o.hs)), H = 40, span = Math.max(0.5, hi - lo);
  const x = (t: number) => ((t - (end - 24 * 36e5)) / (24 * 36e5)) * (w - 30), y = (v: number) => 4 + (1 - (v - lo) / span) * (H - 8);
  const d = pts.map((o, i) => `${i && o.t - pts[i - 1].t <= 3 * 36e5 ? 'L' : 'M'}${x(o.t).toFixed(1)},${y(o.hs).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  return (
    <Appear style={{ marginTop: 8 }}><View accessibilityLabel={`Relevés des 24 dernières heures : de ${fr(lo)} à ${fr(hi)} mètre`}>
      {(
        <Svg width="100%" height={H} viewBox={`0 0 ${w} ${H}`} preserveAspectRatio="none">
          <Path d={d} stroke={OG.gold} strokeWidth={1.8} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={x(last.t)} cy={y(last.hs)} r={3} fill={OG.gold} stroke={OG.abyss} strokeWidth={1.5} />
          <SvgText x={w - 26} y={y(hi) + 4} fontSize={9} fontFamily={F.tB} fill={OG.onAbyss3}>{fr(hi)}</SvgText>
          <SvgText x={w - 26} y={y(lo) + 4} fontSize={9} fontFamily={F.tB} fill={OG.onAbyss3}>{fr(lo)}</SvgText>
        </Svg>
      )}
      <Text style={st.histT}>24 h de relevés réels</Text>
    </View></Appear>
  );
}

/** Une ligne de bouée dans une carte groupée. Fraîcheur visible d'un coup d'œil (P2 du porteur) : en direct = feu vert et
 *  pastille or pleine ; récente = pastille or ; ancienne = pastille neutre et âge en couleur d'avertissement ; muette = grisée. */
function BuoyLine({ b, i, note, first, onOpen }: { b: Buoy; i: number; note?: string; first?: boolean; onOpen: (b: Buoy) => void }) {
  const f = freshOf(b), stale = f === 'old' || f === 'off';
  return (
    <Pressable onPress={() => onOpen(b)} style={({ pressed }) => [st.line, !first && st.sep, pressed && { opacity: 0.6 }]}>
      <Lamp b={b} i={i} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.name} numberOfLines={1}>{b.name}</Text>
        {/* statut en mots, puis l'âge, puis la note ; jamais tronqué (deux lignes au besoin) */}
        <Text style={st.sub} numberOfLines={2}><Text style={[st.status, f === 'live' && st.subLive, stale && st.subOld]}>{STATUS[f]}</Text> · {b.silent ? `pas de mesure depuis ${dayTxt(b.time)}` : ageTxt(b.time)}{note ? ` · ${note}` : ''}</Text>
      </View>
      {perTxt(b) ? <Text style={[st.metaT, stale && { color: C.ink3 }]}>{perTxt(b)}</Text> : null}
      <View style={[st.val, stale && st.valOld, b.silent && { opacity: 0.45 }]} accessibilityLabel={`${fr(b.hs)} mètre, ${f === 'live' ? 'en direct' : f === 'recent' ? 'mesure récente' : 'mesure ancienne'}`}>
        <Text style={[st.valT, stale && { color: C.ink3 }]}>{fr(b.hs)}<Text style={st.valU}> m</Text></Text>
      </View>
    </Pressable>
  );
}

/** Onglet Bouées « autour de mon spot » : la bouée de côte la plus utile pour votre spot en grand, les autres bouées
 *  proches avec leur distance, puis toutes les bouées rangées par zone, du nord au sud. */
export function BuoyList({ index, favs, onOpen }: { index: Index; favs: string[]; onOpen: (b: Buoy) => void }) {
  const pad = useBarSpace();
  useMinute();   // fraîcheur et bouée de référence recalculées chaque minute
  const spot = favs.map(f => index.spots.find(s => s.slug === f)).find(Boolean);
  const fresh = index.buoys.filter(isLive).length;

  const minute = Math.floor(Date.now() / 6e4);   // la bouée de référence dépend de l'âge des mesures
  const mine = useMemo(() => {
    if (!spot) return null;
    const p = spotPoint(spot);   // distances depuis le point de prévision, comme la règle commune
    const all = index.buoys.filter(b => buoyFits(b, spot.name)).map(b => ({ b, k: hav(p, b) })).sort((x, y) => x.k - y.k);
    // bouée de référence : même règle que le site (src/rules.ts), Landes et Sainte-Barbe compris ; aucune bouée utilisable
    // (aucune mesure, heures incohérentes) : pas de bouée mise en avant, jamais une bouée prise au hasard
    const main = refBuoy(index.buoys, spot);
    const extra = main ? [main.alt, main.isRef ? null : main.ref].filter(Boolean) as { b: Buoy; k: number }[] : [];   // alternative / référence d'abord
    const others = [...extra, ...all.filter(x => x.b.id !== main?.b.id && !extra.some(e => e.b.id === x.b.id) && x.k < 200)].slice(0, 4);
    const off = all.find(x => x.b.large);
    if (off && off.b.id !== main?.b.id && !others.some(x => x.b.id === off.b.id)) others.push(off);
    return { main, others };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, spot, minute]);

  const zones = useMemo(() => ZONES.map(z => ({ z, list: index.buoys.filter(b => zone(b) === z).sort(z === 'Espagne' ? alongSpain : (a, b) => b.lat - a.lat) })).filter(x => x.list.length), [index]);
  const M = mine?.main;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: pad }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 }}>
        <Text style={st.h1}>Bouées</Text>
        <Text style={st.lead}>{fresh} en direct sur {index.buoys.length}</Text>
      </View>

      {spot && M ? (
        <View>
          <Text style={st.lbl}>Pour {spot.name}</Text>
          <Pressable onPress={() => onOpen(M.b)} style={({ pressed }) => [st.hero, pressed && { opacity: 0.9 }]}>
            <View style={st.heroTop}>
              <Lamp b={M.b} />
              <Text style={st.heroK} numberOfLines={2}>{M.isRef ? 'RÉFÉRENCE' : 'ALTERNATIVE'} · {offsh(M.b) ? 'AU LARGE' : 'À LA CÔTE'} · {M.b.name.toUpperCase()} · {Math.round(M.k)} KM</Text>
            </View>
            <View style={st.heroRow}>
              <Text style={st.heroH}>{fr(M.b.hs)}<Text style={st.heroU}> m</Text></Text>
              <View style={{ gap: 4 }}>
                {perTxt(M.b) ? <Text style={st.heroP}>{perTxt(M.b)}</Text> : null}
                {M.b.dir != null && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Arrow dir={M.b.dir} size={13} color={OG.gold} /><Text style={st.heroS}>{sector(M.b.dir)}</Text></View>}
              </View>
            </View>
            <History slug={M.b.slug} />
            <Text style={[st.heroFoot, ['old', 'off'].includes(freshOf(M.b)) && { color: '#ffb38a' }]}>{ageTxt(M.b.time)}{M.b.sst != null ? ` · eau ${fr(M.b.sst, 0)} °C` : ''}  ›</Text>
          </Pressable>
          {!!mine!.others.length && (
            <View style={st.group}>
              {mine!.others.map((x, i) => <BuoyLine key={x.b.id} b={x.b} i={i + 1} first={i === 0} note={`${x.b.id === M.alt?.b.id ? (freshOf(x.b) === 'live' ? 'en direct aussi' : 'plus récente') : !M.isRef && x.b.id === M.ref.b.id ? 'référence indisponible' : offsh(x.b) ? 'au large' : 'à la côte'} · ${Math.round(x.k)} km`} onOpen={onOpen} />)}
            </View>
          )}
        </View>
      ) : spot ? (
        <View>
          <Text style={st.lbl}>Pour {spot.name}</Text>
          <View style={[st.hero, { gap: 6 }]}>
            <Text style={st.heroK}>AUCUNE BOUÉE</Text>
            <Text style={st.heroEmpty}>Aucune bouée n’a de mesure exploitable autour de ce spot pour le moment.</Text>
          </View>
          {!!mine?.others.length && (
            <View style={st.group}>
              {mine.others.map((x, i) => <BuoyLine key={x.b.id} b={x.b} i={i + 1} first={i === 0} note={`${offsh(x.b) ? 'au large' : 'à la côte'} · ${Math.round(x.k)} km`} onOpen={onOpen} />)}
            </View>
          )}
        </View>
      ) : (
        <View style={[st.hero, { gap: 6 }]}>
          <Text style={st.heroK}>VOTRE SPOT</Text>
          <Text style={st.heroEmpty}>Ajoutez un spot en favori (étoile ☆ sur sa fiche) : ses bouées les plus proches s’afficheront ici.</Text>
        </View>
      )}

      <Text style={[st.lbl, { marginTop: 24 }]}>Toutes les bouées</Text>
      {zones.map(({ z, list }) => (
        <View key={z} style={st.group}>
          <Text style={st.zone}>{z}</Text>
          {list.map((b, i) => <BuoyLine key={b.id} b={b} i={i} first={i === 0} note={b.large ? 'au large' : undefined} onOpen={onOpen} />)}
        </View>
      ))}
    </ScrollView>
  );
}

/** Page d'une bouée : relevé actuel, courbe 48 h mesuré / prévu, records, derniers relevés, spots autour. */
export function BuoyPage({ buoy, onBack, onSpot }: { buoy: Buoy; onBack: () => void; onSpot: (slug: string) => void }) {
  const pad = 40;   // panneau natif : pas de barre d'onglets dessous
  useMinute();
  const run = useData().index?.forecast_fetched;   // instant de la prévision publiée (dit sous la courbe, revue de René)
  const { data: d, offline, err } = useReloaded<BuoySheet>(loadBuoy, buoy.slug);   // redemandée au retour (reprise réseau)
  const L = d?.latest, f = d && L ? freshOf({ id: d.id, lim: d.lim, time: L.time, silent: d.silent, hs: L.hs }) : 'off', live = f === 'live';

  return (
    // Structure de panneau natif (comme src/SpotSheet.tsx, Panel) : une seule liste, racine de l'écran, barre collante et
    // opaque ; enfants directs simples (pas de fragment) pour que l'en-tête collant et le panneau iOS les voient tels quels.
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} stickyHeaderIndices={[0]} contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}
      contentContainerStyle={{ paddingBottom: pad + 10 }}>
      <View style={st.bar}>
        <Text style={st.barT} numberOfLines={1} accessibilityRole="header">Bouée {buoy.name}</Text>
        <Pressable onPress={onBack} hitSlop={10} style={st.round} accessibilityLabel="Fermer"><Text style={st.roundT}>×</Text></Pressable>
      </View>
      {!d ? (
        <View style={{ alignItems: 'center', paddingTop: 40 }}>
          {err ? <Text style={st.sub}>Relevés indisponibles. Vérifie la connexion.</Text> : <ActivityIndicator color={C.ink} />}
        </View>
      ) : (
        <View>
          {offline && <Text style={st.off}>hors connexion · dernière version reçue</Text>}
          <View style={[st.card, st.measure]}>
            <LinearGradient pointerEvents="none" colors={ABYSS_GRADIENT} style={[StyleSheet.absoluteFill, { borderRadius: 24 }]} />
            <View style={st.nowRow}>
              <View style={[st.lamp, !live && { backgroundColor: OG.onAbyss3 }]} />
              <Text style={[st.nowT, (f === 'old' || f === 'off') && { color: '#ffb38a' }]}>{STATUS[f].toUpperCase()} · {ageTxt(L!.time).toUpperCase()}</Text>
              <View style={{ flex: 1 }} />
              <Info lines={[`${d.sub}.`, 'Hauteur significative mesurée en mer par la bouée : ce n’est pas la taille des vagues au bord.']} />
            </View>
            <Text style={st.big}>{fr(L!.hs)}<Text style={st.bigU}> m</Text></Text>
            {!!L!.hmax && <Text style={st.bigS}>vague max {fr(L!.hmax)} m</Text>}
            <View style={st.tiles}>
              <Tile k={!L!.tp && L!.tm ? 'Période moy.' : 'Période'} v={L!.tp ? `${Math.round(L!.tp)} s` : L!.tm ? `${Math.round(L!.tm)} s` : '—'} />
              <Tile k="Direction" v={sector(L!.dir)} dir={L!.dir} />
              <Tile k="Eau" v={L!.sst != null ? `${fr(L!.sst, 1)} °C` : '—'} />
            </View>
          </View>

          <View style={st.card}>
            <Text style={st.cardT}>24 h mesurées, 24 h prévues</Text>
            <Chart d={d} />
            <View style={st.legRow}>
              <View style={st.legI}><View style={[st.legL, { backgroundColor: C.measure }]} /><Text style={st.legS}>mesuré à la bouée (m)</Text></View>
              {/* la source de la prévision est dite : modèle au point de la bouée, ou prévision du spot le plus proche */}
              <View style={[st.legI, { flexShrink: 1 }]}><View style={[st.legL, { backgroundColor: C.ink, opacity: 0.75 }]} /><Text style={st.legS}>{srcWords(d.model_src)}</Text></View>
              <Info lines={[`Prévu : ${d.model_src}${run ? `, prévision récupérée ${dayTxt(run)} à ${run.slice(11, 16).replace(':', ' h ')}` : ''}.`,
                'Le trait pâle avant « maintenant » est CETTE prévision appliquée aux heures passées, pour comparer avec la mesure. Ce n’est pas une prévision archivée, faite avant chaque mesure.']} />
            </View>
            <View style={st.legRow}>
              <View style={[st.legI, { flexShrink: 1 }]}><View style={[st.legL, { backgroundColor: C.ink, opacity: 0.3 }]} /><Text style={st.legS}>même prévision, heures passées (pas une archive)</Text></View>
            </View>
          </View>

          {d.stats && (
            <View style={st.card}>
              <Text style={st.cardT}>Depuis le {d.stats.since.split('-').reverse().slice(0, 2).join('/')}</Text>
              <View style={st.tiles}>
                <Tile k="Record" v={`${fr(d.stats.hs_max)} m`} s={d.stats.hs_max_t.slice(8, 10) + '/' + d.stats.hs_max_t.slice(5, 7)} light />
                <Tile k="Moyenne" v={`${fr(d.stats.hs_mean)} m`} s={`${d.stats.days} jours`} light />
                {d.stats.sst_mean != null && <Tile k="Eau" v={`${fr(d.stats.sst_mean, 1)} °C`} s="moyenne" light />}
              </View>
            </View>
          )}

          <View style={st.card}>
            <Text style={st.cardT}>Derniers relevés</Text>
            {[...d.obs].reverse().slice(0, 8).map(o => (
              <View key={o.t} style={st.obs}>
                <Text style={st.obsT}>{o.t.slice(8, 10)}/{o.t.slice(5, 7)} · {o.t.slice(11, 16).replace(':', 'h')}</Text>
                <Text style={st.obsV}>{fr(o.hs)} m</Text>
                <Text style={st.obsS}>{o.tp ? `${Math.round(o.tp)} s` : ''}  {sector(o.dir)}</Text>
              </View>
            ))}
          </View>

          {!!d.spots.length && (
            <View style={st.card}>
              <Text style={st.cardT}>Spots autour</Text>
              <View style={st.spots}>
                {d.spots.map(s => (
                  <Pressable key={s.slug} onPress={() => onSpot(s.slug)} style={st.spot}><Text style={st.spotT}>{s.name}</Text><Text style={st.spotS}>{s.km} km</Text></Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

function Tile({ k, v, s, dir, light }: { k: string; v: string; s?: string; dir?: number | null; light?: boolean }) {
  return (
    <View style={[st.tile, light && { backgroundColor: C.soft }]}>
      <Text style={st.tileK}>{k.toUpperCase()}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>{dir != null && <Arrow dir={dir} size={12} />}<Text style={st.tileV}>{v}</Text></View>
      {s ? <Text style={st.tileS}>{s}</Text> : null}
    </View>
  );
}

/** Source de la prévision en clair (retour du porteur) : « prévu au spot La Grande Plage » ou « prévu par le modèle à la bouée ». */
const srcWords = (src: string) => (/^prévision du spot /.test(src) ? `prévu au spot ${src.slice(18)}` : /bouée/.test(src) ? 'prévu par le modèle à la bouée' : `prévu (${src})`);

/** Courbe sur 48 h EXACTES autour de maintenant (retour du porteur : l'ancienne courbe allait du premier relevé à la fin de
 *  la prévision, soit jusqu'à 4 jours) : 24 h de relevés, 24 h de prévision. Trait plein doré = mesure, tirets = prévision,
 *  trait vertical = maintenant. Rien n'est dessiné hors du cadre. */
function Chart({ d }: { d: BuoySheet }) {
  const W = 330, H = 150, P = { l: 26, r: 8, t: 10, b: 20 }, tz = d.tz || 'Europe/Paris';
  const ts = (t: string) => tMs(t);   // instants exacts (issue #2)
  const now = Date.now(), t0 = now - 24 * 36e5, t1 = now + 24 * 36e5;
  const obs = d.obs.filter(o => o.hs != null && ts(o.t) >= t0 && ts(o.t) <= now);
  if (obs.length < 2) return <Text style={st.legS}>Pas assez de relevés sur les dernières 24 h.</Text>;
  const mod = d.model.filter(m => m.hs != null && ts(m.t) >= ts(obs[0].t) && ts(m.t) <= t1);
  const hmax = Math.max(1, ...obs.map(o => o.hs!), ...mod.map(m => m.hs!)) * 1.15;
  const X = (t: number) => P.l + ((t - t0) / (t1 - t0)) * (W - P.l - P.r), Y = (h: number) => H - P.b - (h / hmax) * (H - P.t - P.b);
  const line = (pts: { t: string; hs: number | null }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(ts(p.t)).toFixed(1)},${Y(p.hs!).toFixed(1)}`).join(' ');
  const xn = X(now), ticks = [0, hmax / 2, hmax].map(v => Math.round(v * 2) / 2);
  const cut = mod.findIndex(m => ts(m.t) >= now), past = cut < 0 ? mod : mod.slice(0, cut + 1), next = cut < 0 ? [] : mod.slice(Math.max(0, cut - 1));
  return (
    <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} style={{ marginTop: 10 }} accessibilityLabel={`Hauteur mesurée sur 24 heures, de ${fr(Math.min(...obs.map(o => o.hs!)))} à ${fr(Math.max(...obs.map(o => o.hs!)))} mètre, puis prévision sur 24 heures`}>
      {ticks.map(v => <Line key={v} x1={P.l} x2={W - P.r} y1={Y(v)} y2={Y(v)} stroke={C.line} strokeWidth={1} />)}
      {ticks.map(v => <SvgText key={'t' + v} x={2} y={Y(v) + 4} fontSize={10} fontFamily={F.tB} fill={C.ink3}>{fr(v)}</SvgText>)}
      {/* chevauchement clarifié (retour du 30/11) : à gauche ce qui a été MESURÉ, à droite ce qui est PRÉVU ; la prévision des
          dernières 24 h reste en pâle, seulement pour comparer avec la mesure */}
      <Rect x={xn} y={P.t} width={W - P.r - xn} height={H - P.t - P.b} fill={C.ink} opacity={0.04} />
      <SvgText x={P.l + 2} y={P.t + 9} fontSize={9.5} fontFamily={F.tX} fill={C.measure} letterSpacing={0.6}>MESURÉ</SvgText>
      <SvgText x={xn + 6} y={P.t + 9} fontSize={9.5} fontFamily={F.tX} fill={C.ink2} letterSpacing={0.6}>PRÉVU</SvgText>
      <Line x1={xn} x2={xn} y1={P.t} y2={H - P.b} stroke={C.ink3} strokeDasharray="2,4" />
      {/* D4 / D11 : MESURÉ en or (trait plein), PRÉVU en bleu nuit pointillé */}
      {past.length > 1 && <Path d={line(past)} stroke={C.ink} strokeWidth={1.4} strokeDasharray="3,4" fill="none" opacity={0.3} />}
      {next.length > 1 && <Path d={line(next)} stroke={C.ink} strokeWidth={1.8} strokeDasharray="5,4" fill="none" opacity={0.8} />}
      <Path d={line(obs)} stroke={C.measure} strokeWidth={2.6} fill="none" strokeLinejoin="round" />
      <Circle cx={X(ts(obs[obs.length - 1].t))} cy={Y(obs[obs.length - 1].hs!)} r={4} fill={C.measure} />
      <SvgText x={P.l} y={H - 4} fontSize={10} fontFamily={F.tB} fill={C.ink3}>{`hier ${hhIn(t0, tz)}`}</SvgText>
      <SvgText x={xn} y={H - 4} fontSize={10} fontFamily={F.tX} fill={C.ink2} textAnchor="middle">maintenant</SvgText>
      <SvgText x={W - P.r} y={H - 4} fontSize={10} fontFamily={F.tB} fill={C.ink3} textAnchor="end">{`demain ${hhIn(t1, tz)}`}</SvgText>
    </Svg>
  );
}

const st = themed(() => StyleSheet.create({
  histT: { fontFamily: F.tB, fontSize: 10.5, color: OG.onAbyss3, marginTop: 2 },
  off: { fontFamily: F.tB, fontSize: 12, color: C.coral, marginHorizontal: 20, marginTop: 8 },   // même style que « hors connexion » de l'accueil
  lbl: { fontFamily: F.tX, fontSize: 11.5, letterSpacing: 1.3, textTransform: 'uppercase', color: C.gold, marginHorizontal: 20, marginTop: 14, marginBottom: 10 },
  hero: { marginHorizontal: 16, borderRadius: 26, padding: 18, backgroundColor: OG.abyss, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(242,198,107,0.45)', ...SHADOW.deep, shadowOpacity: 0.2 },
  measure: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(242,198,107,0.45)', ...SHADOW.deep, shadowOpacity: 0.2 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroK: { flex: 1, fontFamily: F.tX, fontSize: 10.5, letterSpacing: 1.2, color: OG.onAbyss2 },
  heroEmpty: { fontFamily: F.t, fontSize: 14.5, lineHeight: 20, color: OG.onAbyss },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 },
  heroH: { fontFamily: F.num, fontSize: 52, color: OG.gold, letterSpacing: -2.5 },
  heroU: { fontFamily: F.num, fontSize: 20, letterSpacing: 0 },
  heroP: { fontFamily: F.num, fontSize: 17, color: OG.gold },
  heroS: { fontFamily: F.tX, fontSize: 13, color: OG.gold },
  heroFoot: { fontFamily: F.tB, fontSize: 12, color: OG.onAbyss2, marginTop: 8 },
  group: { marginHorizontal: 16, marginTop: 10, paddingHorizontal: 16, borderRadius: 22, backgroundColor: C.card },
  zone: { fontFamily: F.num, fontSize: 14, color: C.ink, paddingTop: 14, paddingBottom: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  h1: { fontFamily: F.numX, fontSize: 28, color: C.ink, letterSpacing: -1 },
  lead: { fontFamily: F.t, fontSize: 14, color: C.ink2, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginBottom: 8, padding: 14, borderRadius: 20, backgroundColor: C.card },
  lamp: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.live },
  name: { fontFamily: F.tX, fontSize: 16, color: C.ink },
  sub: { fontFamily: F.t, fontSize: 12.5, color: C.ink2, marginTop: 2 },
  status: { fontFamily: F.tX },
  val: { height: 36, minWidth: 54, paddingHorizontal: 12, borderRadius: 18, backgroundColor: C.pill, alignItems: 'center', justifyContent: 'center' },
  valT: { fontFamily: F.num, fontSize: 16, color: C.sandText, letterSpacing: -0.5 },
  valU: { fontFamily: F.tX, fontSize: 10.5, letterSpacing: 0 },
  valOld: { backgroundColor: C.soft },
  subLive: { color: C.live, fontFamily: F.tX },
  subOld: { color: C.warn },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  metaT: { fontFamily: F.tB, fontSize: 11.5, color: C.ink2 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, backgroundColor: C.bg },
  barT: { flex: 1, fontFamily: F.num, fontSize: 22, color: C.ink, letterSpacing: -0.6 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  roundT: { fontFamily: F.tX, fontSize: 24, color: C.ink, marginTop: -2 },
  pill: { flex: 1, height: 40, borderRadius: 20, backgroundColor: C.card, justifyContent: 'center', paddingHorizontal: 16 },
  pillT: { fontFamily: F.num, fontSize: 15, color: C.ink, letterSpacing: -0.4 },
  card: { marginHorizontal: 12, marginTop: 10, padding: 16, borderRadius: 24, backgroundColor: C.card },
  nowRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  nowT: { fontFamily: F.tX, fontSize: 11.5, letterSpacing: 1, color: OG.onAbyss2 },
  big: { fontFamily: F.num, fontSize: 56, color: OG.gold, letterSpacing: -2, marginTop: 6 },
  bigU: { fontFamily: F.tB, fontSize: 18, letterSpacing: 0 },
  bigS: { fontFamily: F.tB, fontSize: 12.5, color: OG.onAbyss2 },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 12 },
  tile: { flex: 1, backgroundColor: C.glass, borderRadius: 16, padding: 10 },
  tileK: { fontFamily: F.tX, fontSize: 9.5, letterSpacing: 0.9, color: C.ink2 },
  tileV: { fontFamily: F.num, fontSize: 15, color: C.ink, letterSpacing: -0.4 },
  tileS: { fontFamily: F.tB, fontSize: 11, color: C.ink2, marginTop: 2 },
  note: { fontFamily: F.t, fontSize: 12, color: C.sandMuted2, marginTop: 10 },
  cardT: { fontFamily: F.num, fontSize: 16, color: C.ink, letterSpacing: -0.3 },
  legRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginTop: 6 },
  legI: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legL: { width: 16, height: 3, borderRadius: 2 },
  legS: { fontFamily: F.tB, fontSize: 11.5, color: C.ink2 },
  obs: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.line, gap: 10 },
  obsT: { flex: 1, fontFamily: F.tB, fontSize: 13, color: C.ink2 },
  obsV: { fontFamily: F.num, fontSize: 14, color: C.ink, width: 64, textAlign: 'right' },
  obsS: { fontFamily: F.tB, fontSize: 12, color: C.ink2, width: 74, textAlign: 'right' },
  spots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  spot: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: C.soft },
  spotT: { fontFamily: F.tB, fontSize: 13, color: C.ink },
  spotS: { fontFamily: F.tB, fontSize: 11.5, color: C.ink3 },
}));
