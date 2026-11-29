/** Ambiances naturelles d'Ocean Glass (aube, jour, crépuscule, nuit), sans dépendance (testé par tests/regles_app.test.mjs).
 *  - Lever / coucher du soleil calculés pour un lieu et une date (formule de la NOAA, précision de l'ordre de la minute),
 *    pour la carte (centre de la vue) ; les fiches utilisent les heures publiées du spot quand elles existent.
 *  - Les couleurs ne sautent jamais d'une ambiance à l'autre : elles sont INTERPOLÉES dans le temps entre des points clés
 *    (1 h avant le lever = nuit, lever = aube, 1 h après = jour, 1 h avant le coucher = jour, coucher = crépuscule,
 *    1 h après = nuit). Seuls le voile de la carte et les bandeaux changent : le contenu reste nacré (jamais monochrome). */

export type Phase = 'aube' | 'jour' | 'crepuscule' | 'nuit';
export type RGBA = [number, number, number, number];

const rad = Math.PI / 180;

/** Lever et coucher du soleil (instants, ms) du JOUR SOLAIRE du lieu qui contient `ms`, à la latitude / longitude données.
 *  Revue de René : la date UTC n'est pas le jour du lieu (Portugal, été, passages d'heure). La date solaire (UTC + longitude / 15 h)
 *  ne dépend ni du fuseau ni de l'heure d'été, et le lever comme le coucher y tombent toujours (testé : 23 h – 2 h, 31/12, mars, octobre).
 *  null pour le jour ou la nuit polaire (inutile sur nos côtes, mais jamais de valeur inventée). */
export function sunTimes(ms: number, lat: number, lon: number): { rise: number; set: number } | null {
  const d = new Date(ms + (lon / 15) * 36e5), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  const midnight = Date.UTC(y, m, day);
  const n = Math.floor((midnight - Date.UTC(y, 0, 1)) / 864e5) + 1;            // jour de l'année
  const g = (2 * Math.PI / 365) * (n - 1);                                      // année fractionnaire (à midi près)
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = (Math.cos(90.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  if (cosH > 1 || cosH < -1) return null;
  const ha = Math.acos(cosH) / rad;
  const riseMin = 720 - 4 * (lon + ha) - eq, setMin = 720 - 4 * (lon - ha) - eq;   // minutes après minuit UTC
  return { rise: midnight + riseMin * 6e4, set: midnight + setMin * 6e4 };
}

// Couleurs clés de chaque ambiance : voile de la carte (haut → transparent) et bandeau des écrans (haut → bas).
export const VEIL: Record<Phase, [RGBA, RGBA, RGBA]> = {
  nuit: [[8, 20, 32, 0.6], [14, 42, 63, 0.25], [14, 42, 63, 0]],
  aube: [[242, 170, 130, 0.48], [178, 132, 162, 0.22], [120, 130, 170, 0]],
  jour: [[28, 92, 128, 0.42], [42, 127, 168, 0.16], [42, 127, 168, 0]],
  crepuscule: [[226, 132, 96, 0.55], [150, 94, 128, 0.28], [60, 70, 120, 0]],
};
export const BAND: Record<Phase, [RGBA, RGBA, RGBA]> = {
  nuit: [[11, 29, 44, 1], [14, 42, 63, 1], [18, 58, 82, 1]],
  aube: [[238, 170, 136, 1], [176, 128, 158, 1], [64, 112, 160, 1]],
  jour: [[90, 162, 198, 1], [42, 127, 168, 1], [20, 81, 114, 1]],
  crepuscule: [[222, 128, 92, 1], [146, 90, 126, 1], [40, 58, 104, 1]],
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: RGBA, b: RGBA, t: number): RGBA => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)];
export const css = (c: RGBA) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${+c[3].toFixed(3)})`;

/** Ambiance à l'instant `now` : la phase dominante et le mélange (a → b, t entre 0 et 1) entre deux points clés.
 *  Avant le lever / après le coucher le calcul se fait sur les heures du jour civil local de l'instant (rise/set fournis). */
export function ambianceAt(now: number, rise: number, set: number): { phase: Phase; a: Phase; b: Phase; t: number } {
  const H = 36e5;
  const keys: [number, Phase][] = [[rise - H, 'nuit'], [rise, 'aube'], [rise + H, 'jour'], [set - H, 'jour'], [set, 'crepuscule'], [set + H, 'nuit']];
  if (now <= keys[0][0]) return { phase: 'nuit', a: 'nuit', b: 'nuit', t: 0 };
  if (now >= keys[keys.length - 1][0]) return { phase: 'nuit', a: 'nuit', b: 'nuit', t: 0 };
  for (let i = 1; i < keys.length; i++) {
    if (now <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b] = keys[i], t = (now - t0) / Math.max(1, t1 - t0);
      return { phase: t < 0.5 ? a : b, a, b, t };
    }
  }
  return { phase: 'jour', a: 'jour', b: 'jour', t: 0 };
}

/** Couleurs mélangées d'une ambiance pour une table (VEIL ou BAND). */
export const colorsAt = (tbl: Record<Phase, [RGBA, RGBA, RGBA]>, am: { a: Phase; b: Phase; t: number }) =>
  tbl[am.a].map((c, i) => css(mix(c, tbl[am.b][i], am.t))) as [string, string, string];

/** La carte passe en sombre la nuit et après le coucher du soleil (crépuscule tardif). */
export const darkMapAt = (now: number, set: number, phase: Phase) => phase === 'nuit' || (phase === 'crepuscule' && now > set);
