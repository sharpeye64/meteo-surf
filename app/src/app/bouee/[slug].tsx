import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { BuoyPage } from '../../BuoyScreens';
import { useData } from '../../store';
import { C, F } from '../../theme';

/** houlalah://bouee/<slug> : page d'une bouée en panneau natif. MÊME structure que la fiche spot (src/app/spot/[slug].tsx),
 *  qui s'affiche bien sur iPhone : la liste qui défile (ScrollView de BuoyPage) est la RACINE de l'écran, sans boîte autour
 *  (panneau vide signalé par le porteur le 29/11 avec l'ancienne enveloppe View flex:1). */
export default function BuoyRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { index } = useData();
  const buoy = index?.buoys.find(b => b.slug === slug);
  if (!buoy) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 30 }}><Text style={{ fontFamily: F.t, color: C.ink2, textAlign: 'center', marginTop: 30 }}>{index ? 'Cette bouée n’existe pas ou plus.' : 'Chargement…'}</Text></View>;
  return <BuoyPage buoy={buoy} onBack={() => router.back()} onSpot={s => router.push({ pathname: '/spot/[slug]', params: { slug: s } })} />;
}
