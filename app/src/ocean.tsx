/** Design system « Ocean Glass » (direction D, validée par le porteur le 28/11) : UN seul endroit pour les couleurs,
 *  transparences, dégradés, ombres et animations partagés par les écrans.
 *  - Quatre tons : sable / nacre pour lire, bleu océan pour la profondeur, bleu abyssal pour les éléments forts, or
 *    EXCLUSIVEMENT pour les mesures réelles des bouées (pulsation seulement si la bouée est en direct).
 *  - Les codes couleur de la frise (houle, période, vent : theme.ts sizeCell / periodCell / windCell) ne changent pas.
 *  - Verre : flou natif (expo-blur) + voile teinté + reflet d'un pixel ; repli OPAQUE quand iOS demande de réduire la
 *    transparence ; aucune animation quand iOS demande de réduire les animations.
 *  - Ambiance : voile de carte et bandeaux selon le soleil local (src/ambiance.ts), interpolés dans le temps. */
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { ambianceAt, BAND, colorsAt, darkMapAt, Phase, sunTimes, VEIL } from './ambiance';
import { useData, useMinute } from './store';
import { isDark } from './theme';

/** Couleurs Ocean Glass : identiques en clair et en sombre (ce sont des matières, pas des fonds d'écran). */
export const OG = {
  nacre: '#fdfbf7', nacre2: '#f6f1e8', sand: '#f3ece0',
  ocean: '#2a7fa8', oceanDeep: '#145172', abyss: '#0a2233', abyss2: '#164867',
  onAbyss: '#fdfbf7', onAbyss2: 'rgba(253,251,247,0.72)', onAbyss3: 'rgba(253,251,247,0.5)',
  ink: '#0a2233', ink2: '#56656c', ink3: '#7d8a90',
  gold: '#f2c66b', goldLight: '#fff3cf', goldDeep: '#c99a35', goldInk: '#8a6418',
  live: '#2fc48a', offshore: '#1f8a7c',
  line: 'rgba(10,34,51,0.08)', hairWhite: 'rgba(255,255,255,0.9)', hairAbyss: 'rgba(243,239,230,0.22)',
};

/** Ombres diffuses (deux couches en pratique : l'ombre portée + le reflet intérieur du verre). */
export const SHADOW = {
  soft: { shadowColor: OG.abyss, shadowOpacity: 0.14, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  float: { shadowColor: OG.abyss, shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  deep: { shadowColor: '#000', shadowOpacity: 0.32, shadowRadius: 20, shadowOffset: { width: 0, height: 12 }, elevation: 12 },
} as const;

/** Durées et ressorts communs (0,2 à 0,4 s), tous coupés par « réduire les animations ». */
export const MOTION = { fast: 180, base: 260, slow: 400, pulse: 1800, spring: { speed: 18, bounciness: 6 } } as const;

export type GlassKind = 'float' | 'abyss' | 'card';
/** Matière de chaque verre : flou natif, voile, bord fin ; `solid` = repli sans transparence. */
const MATTER = {
  float: { tint: 'systemThinMaterialLight', fill: 'rgba(253,251,247,0.58)', solid: OG.nacre, border: OG.hairWhite, hi: 'rgba(255,255,255,0.9)' },
  floatDark: { tint: 'systemThinMaterialDark', fill: 'rgba(24,36,48,0.55)', solid: '#1c2a35', border: 'rgba(253,240,225,0.2)', hi: 'rgba(255,236,220,0.14)' },
  abyss: { tint: 'systemThinMaterialDark', fill: 'rgba(12,40,60,0.72)', solid: OG.abyss, border: OG.hairAbyss, hi: 'rgba(255,255,255,0.14)' },
  card: { tint: 'systemThinMaterialLight', fill: 'rgba(253,251,247,0.86)', solid: OG.nacre, border: OG.hairWhite, hi: '#ffffff' },
  cardDark: { tint: 'systemThinMaterialDark', fill: 'rgba(22,36,44,0.86)', solid: '#16242c', border: 'rgba(243,239,230,0.12)', hi: 'rgba(255,255,255,0.08)' },
} as const;
const matter = (k: GlassKind) => (k === 'abyss' ? MATTER.abyss : k === 'card' ? (isDark() ? MATTER.cardDark : MATTER.card) : isDark() ? MATTER.floatDark : MATTER.float);
/** Le verre clair ou sombre est-il « sombre » (pour choisir la couleur du texte posé dessus) ? */
export const glassIsDark = (k: GlassKind) => k === 'abyss' || isDark();

/** Verre Ocean Glass. Les enfants sont posés par le style de l'élément (flex, padding…) ; la matière est une couche
 *  absolue derrière eux, arrondie. Les cartes (`card`) ne floutent pas : rien d'intéressant derrière, et c'est moins
 *  coûteux ; seuls les contrôles flottants au-dessus de la carte floutent. */
export function Glass({ kind = 'float', radius, style, children, shadow = true }: { kind?: GlassKind; radius: number; style?: StyleProp<ViewStyle>; children?: ReactNode; shadow?: boolean }) {
  const { reduceTransparency } = useData();
  const m = matter(kind), blur = kind !== 'card' && !reduceTransparency;
  return (
    <View style={[{ borderRadius: radius }, shadow && (kind === 'abyss' ? SHADOW.deep : kind === 'card' ? SHADOW.soft : SHADOW.float), style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: m.border, backgroundColor: blur ? 'transparent' : m.solid }]}>
        {blur && <BlurView tint={m.tint as never} intensity={60} style={StyleSheet.absoluteFill} />}
        {blur && <View style={[StyleSheet.absoluteFill, { backgroundColor: m.fill }]} />}
        <View style={{ position: 'absolute', top: 0, left: radius / 2, right: radius / 2, height: 1, backgroundColor: m.hi }} />
      </View>
      {children}
    </View>
  );
}

/** Bulle nacrée (onglet actif, segment choisi, favori) : dégradé nacre → sable, reflet en haut. */
export const NACRE_GRADIENT = [OG.nacre, '#efe8da'] as const;
export const ABYSS_GRADIENT = [OG.abyss2, OG.abyss] as const;

/** Balise dorée d'une bouée : cœur doré, halo, cercles. Pulsation UNIQUEMENT si `live` et animations permises.
 *  (Sur la carte, un repère animé doit se redessiner : seuls les repères des bouées en direct le font.) */
/** still : jamais de pulsation (repères de carte : une animation dans un marqueur natif oblige à le recapturer sans cesse, revue de René). */
export function Beacon({ size = 13, live, rings = 1, dim, still }: { size?: number; live?: boolean; rings?: 0 | 1 | 2; dim?: boolean; still?: boolean }) {
  const { reduceMotion } = useData();
  const v = useRef(new Animated.Value(0)).current;
  const pulse = !!live && !reduceMotion && !still;
  useEffect(() => {
    if (!pulse) { v.setValue(0); return; }
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: MOTION.pulse, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [pulse, v]);
  const box = size * 4;
  return (
    // PAS de pointerEvents="none" ici : sur la carte, le repère reçoit le toucher par son contenu (bogue du 29/11 :
    // toucher une bouée ne faisait rien). Dans une carte ou une ligne, le toucher remonte au Pressable parent.
    <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center', opacity: dim ? 0.55 : 1 }}>
      {rings >= 2 && <View style={[st.ring, { width: size * 3.6, height: size * 3.6, borderRadius: size * 1.8, opacity: 0.35 }]} />}
      {rings >= 1 && <View style={[st.ring, { width: size * 2.3, height: size * 2.3, borderRadius: size * 1.15 }]} />}
      {pulse && <Animated.View style={[st.ring, { width: size * 2.3, height: size * 2.3, borderRadius: size * 1.15, borderWidth: 2,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.9] }) }] }]} />}
      <View style={[st.halo, { width: size * 1.9, height: size * 1.9, borderRadius: size }]} />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: OG.gold, borderWidth: 1, borderColor: OG.goldDeep, alignItems: 'flex-start', justifyContent: 'flex-start' }}>
        <View style={{ width: size * 0.4, height: size * 0.4, borderRadius: size, backgroundColor: OG.goldLight, marginLeft: size * 0.18, marginTop: size * 0.14 }} />
      </View>
    </View>
  );
}

/** Ambiance du moment pour un lieu : phase, couleurs mélangées du voile et du bandeau, carte sombre ou non.
 *  `sun` : heures publiées du spot (fiche) si connues, sinon calcul pour lat / lon. Recalculée chaque minute. */
export function useAmbiance(lat: number, lon: number, sun?: { rise: number; set: number } | null) {
  const minute = useMinute();
  // revue de René : le calcul utilise les MÊMES coordonnées quantifiées (0,25°) que la clé du mémo, pas de dépendance cachée
  const latQ = Math.round(lat * 4) / 4, lonQ = Math.round(lon * 4) / 4;
  return useMemo(() => {
    const now = minute * 6e4 || Date.now();
    const s = sun ?? sunTimes(now, latQ, lonQ) ?? { rise: now - 6 * 36e5, set: now + 6 * 36e5 };
    const am = ambianceAt(now, s.rise, s.set);
    return { phase: am.phase as Phase, veil: colorsAt(VEIL, am), band: colorsAt(BAND, am), darkMap: darkMapAt(now, s.set, am.phase) };
  }, [minute, latQ, lonQ, sun?.rise, sun?.set]);   // eslint-disable-line react-hooks/exhaustive-deps
}

/** Voile d'ambiance posé au-dessus de la carte (haut) : ne capte aucun toucher. */
export function SkyVeil({ colors, height }: { colors: readonly [string, string, string]; height: number }) {
  return <LinearGradient pointerEvents="none" colors={colors} locations={[0, 0.55, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height }} />;
}

/** Bandeau d'ambiance des écrans (Ma côte, fiche) : dégradé vertical + halo solaire discret. */
export function Band({ colors, height, phase }: { colors: readonly [string, string, string]; height: number; phase: Phase }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height }}>
      <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />
      {phase !== 'nuit' && <View style={[st.sun, phase === 'jour' ? { right: -60, top: -80 } : { right: 20, top: height * 0.35 }]} />}
    </View>
  );
}

const st = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1.2, borderColor: 'rgba(201,154,53,0.6)' },
  halo: { position: 'absolute', backgroundColor: 'rgba(242,198,107,0.32)' },
  sun: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,244,207,0.12)' },
});
