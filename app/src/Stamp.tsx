/** Cartouche de fraîcheur des données (revue de René, PR #23), en verre abyssal Ocean Glass : l'heure de la prévision
 *  affichée ET l'âge de la génération par le robot, recalculés chaque minute. En retard (> 3 h) ou ancienne (> 6 h) :
 *  dit en clair, en couleur d'avertissement ; hors connexion : dit aussi. Le petit symbole d'ambiance (soleil, soleil
 *  bas, lune) est nacré, jamais doré : l'or reste réservé aux mesures réelles. */
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Phase } from './ambiance';
import { Glass, OG } from './ocean';
import { agoWords } from './series';
import { useData, useDataAge } from './store';
import { F } from './theme';
import { partsIn, tMs } from './time';

const J = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const WARN = '#ffb38a';

function PhaseIcon({ phase }: { phase: Phase }) {
  const c = OG.onAbyss;
  if (phase === 'nuit') return <Svg width={13} height={13} viewBox="0 0 24 24"><Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill={c} /></Svg>;
  if (phase === 'jour') return <Svg width={13} height={13} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={4.5} fill={c} /><Path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" stroke={c} strokeWidth={1.8} strokeLinecap="round" /></Svg>;
  return <Svg width={13} height={13} viewBox="0 0 24 24"><Path d="M5 16a7 7 0 0 1 14 0z" fill={c} /><Path d="M2 19h20" stroke={c} strokeWidth={1.8} strokeLinecap="round" /></Svg>;
}

/** « Prévision sam. 11 h · calculée il y a 25 min » (t = heure des valeurs affichées, heure de Paris). */
export default function Stamp({ t, phase, style }: { t?: string | null; phase?: Phase; style?: object }) {
  const { offline } = useData();
  const age = useDataAge();
  const p = t ? partsIn(tMs(t), 'Europe/Paris') : null;
  const warn = age.level !== 'ok' || offline;
  const what = p ? `Prévision ${J[p.wd]} ${p.h} h` : 'Prévision';
  const tail = age.level === 'old' ? `ancienne, calculée ${agoWords(age.h)}` : `calculée ${agoWords(age.h)}`;
  return (
    <Glass kind="abyss" radius={14} style={[st.box, style]}>
      <View style={st.row} accessibilityRole="text" accessibilityLabel={`${what}, ${tail}${offline ? ', hors connexion' : ''}`}>
        {phase && <PhaseIcon phase={phase} />}
        <Text style={[st.t, warn && { color: WARN }]} numberOfLines={1}>
          {what}<Text style={[st.s, warn && { color: WARN }]}> · {tail}{offline ? ' · hors connexion' : ''}</Text>
        </Text>
      </View>
    </Glass>
  );
}

const st = StyleSheet.create({
  box: { alignSelf: 'flex-start', height: 28, paddingHorizontal: 11, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  t: { fontFamily: F.tX, fontSize: 11.5, color: OG.onAbyss },
  s: { fontFamily: F.tB, color: OG.onAbyss2 },
});
