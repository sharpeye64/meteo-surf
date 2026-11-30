// Règles métier de l'APPLICATION (issue #4) sur les cas communs tests/regles_communes.json, sans réseau :
//   node tests/regles_app.test.mjs        (Node ≥ 23 : lit le .ts)
// Les mêmes cas sont joués sur le site (tests/regles_site.test.js) et le robot (tests/test_regles.py).
import { readFileSync } from 'node:fs';
import { ageWords, candidates, freshState, liveLim, pickRefAlt, sector, windCat } from '../app/src/rules.ts';
import { createReloader } from '../app/src/reload.ts';
import { createCachedLoader } from '../app/src/cache.ts';
import { resolveSel } from '../app/src/selection.ts';
import { bucketOf, clusters, levelOf, place, screenRect, underControls } from '../app/src/density.ts';
import { ambianceAt, darkMapAt, sunTimes } from '../app/src/ambiance.ts';

const C = JSON.parse(readFileSync(new URL('./regles_communes.json', import.meta.url), 'utf8'));
let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(`[${ok ? 'OK' : 'ÉCHEC'}] ${name} : ${JSON.stringify(got)}${ok ? '' : ' (attendu ' + JSON.stringify(want) + ')'}`); };

const age = a => (a == null ? NaN : a);   // heure illisible → âge non numérique
for (const f of C.fresh) eq(`fraîcheur ${f.id} ${f.age} h${f.lim ? ' lim ' + f.lim : ''}${f.silent ? ' muette' : ''}`, freshState(age(f.age), liveLim(f), !!f.silent), f.want);
for (const x of C.ageWords) eq(`âge en mots ${x.age} h`, ageWords(age(x.age), x.t || '2026-11-27T10:00+01:00'), x.want);
for (const x of C.sector) eq(`secteur ${x.deg}°`, sector(x.deg), x.want);
for (const w of C.wind) eq(`vent ${w.v} km/h du ${w.wdir}° (plage vers ${w.ori}°)`, windCat(w.v, w.wdir, w.ori), w.want);

export function pool(ages) {
  return Object.entries(ages).map(([id, a]) => {
    const s = C.stations.find(x => x.id === id), o = typeof a === 'object' ? a : { age: a };
    return { ...s, ageH: age(o.age), lim: liveLim(s), silent: !!o.silent, hs: 'hs' in o ? o.hs : 1.2 };
  });
}
for (const p of C.pick) {
  const list = candidates(p.spot, pool(p.ages)), R = pickRefAlt(list), r = R.shown;
  eq(`bouée : ${p.case}`, r ? r.b.id : null, p.want);
  if ('ref' in p) eq(`  référence : ${p.case}`, R.ref ? R.ref.b.id : null, p.ref);
  if ('alt' in p) eq(`  alternative : ${p.case}`, R.alt ? R.alt.b.id : null, p.alt);
  if (p.cands) eq(`  candidates : ${p.case}`, list.map(o => o.b.id).sort(), [...p.cands].sort());
}

// ---------- densité de la carte (src/density.ts) : niveaux, hystérésis, collisions, regroupements ----------
eq('carte : niveaux loin / milieu / près', [levelOf(9), levelOf(1.5), levelOf(0.3)], ['far', 'mid', 'near']);
eq('carte : hystérésis aux seuils (pas d’aller-retour)', [levelOf(3.0, 'far'), levelOf(3.4, 'mid'), levelOf(0.75, 'near'), levelOf(0.65, 'mid')], ['far', 'mid', 'near', 'mid']);
eq('carte : palier de zoom stable aux petits pincements', [bucketOf(1.0), bucketOf(1.2, 0), bucketOf(1.6, 0)], [0, 0, 1]);
{
  // trois spots d'Hossegor à 300 m : à l'échelle « milieu » une seule pastille, les autres en points ; plus près, toutes
  const it = (id, lat, prio) => ({ id, lat, lon: -1.44, prio, sizes: [{ w: 92, h: 32 }] });
  const hs = [it('a', 43.665, 3), it('b', 43.668, 2), it('c', 43.671, 1)];
  eq('carte : collisions à l’échelle large → la priorité gagne', place(hs, 393 / 1.5), { a: 0, b: -1, c: -1 });
  eq('carte : collisions à l’échelle proche → toutes placées', place(hs, 393 / 0.01), { a: 0, b: 0, c: 0 });
  eq('carte : un obstacle (point de bouée) écarte la pastille', place([it('a', 43.665, 3)], 393 / 1.5, 3, [{ id: 'b', lat: 43.665, lon: -1.44, prio: 0, sizes: [{ w: 16, h: 16 }] }]), { a: -1 });
  const two = [{ id: 'x', lat: 43.665, lon: -1.44, prio: 2, sizes: [{ w: 92, h: 32 }] }, { id: 'y', lat: 43.6656, lon: -1.44, prio: 1, sizes: [{ w: 120, h: 44 }, { w: 30, h: 14, dy: 40 }] }];
  eq('carte : repli sur la taille suivante', place(two, 393 / 0.5), { x: 0, y: 1 });
  const cl = clusters([{ region: 'Landes', lat: 44, lon: -1.3, hs: 1 }, { region: 'Landes', lat: 43.7, lon: -1.4, hs: 2 }, { region: 'Landes', lat: 43.85, lon: -1.35, hs: null }], s => s.hs);
  eq('carte : regroupement par région (spot central, fourchette, nombre)', cl.map(c => [c.region, c.lat, c.n, c.min, c.max]), [['Landes', 43.85, 3, 1, 2]]);
  const R = { latitude: 44, longitude: -2, latitudeDelta: 2, longitudeDelta: 2 }, W = 400, H = 800;
  const mid = screenRect(44, -2, { w: 20, h: 10 }, R, W, H);
  eq('carte : position à l’écran (Mercator : centre un peu sous le milieu)', mid.map(Math.round), [190, 398, 210, 408]);
  const top = screenRect(44.98, -2, { w: 90, h: 30 }, R, W, H), zones = [[0, 0, W, 110], [0, H - 140, W, H]];
  eq('carte : pastille sous la recherche / au centre / sous les barres', [underControls(top, zones), underControls(mid, zones), underControls(screenRect(43.03, -2, { w: 90, h: 30 }, R, W, H), zones)], [true, false, true]);
  // regroupements et bouées ensemble : une bouée posée sur une région n'est pas dessinée à cette échelle
  const far = place([{ id: 'Landes', lat: 43.9, lon: -1.4, prio: 25, sizes: [{ w: 132, h: 46 }] }, { id: 'b:anglet', lat: 43.53, lon: -1.61, prio: -1, sizes: [{ w: 18, h: 18 }] }, { id: 'b:large', lat: 45, lon: -5, prio: -1, sizes: [{ w: 18, h: 18 }] }], 393 / 9.5, 4);
  eq('carte (loin) : bouée sous un regroupement masquée, bouée au large gardée', [far['Landes'], far['b:anglet'], far['b:large']], [0, -1, 0]);
}

// ---------- carte V2 (retour iPhone du 29/11) : bouées d'abord, sans se chevaucher ; un spot garde une valeur lisible ----------
{
  const SIG = { w: 150, h: 40, dx: 55 }, DOT = { w: 34, h: 34 }, SMALL = { w: 22, h: 22 }, PILL = { w: 108, h: 32 }, MINI = { w: 60, h: 26 };
  // Anglet, une bouée à 4 km au nord et un spot à 300 m, à l'échelle « près »
  const at = place([
    { id: 'b:anglet', lat: 43.532, lon: -1.615, prio: 3001, sizes: [SIG, DOT, SMALL] },
    { id: 'b:voisine', lat: 43.568, lon: -1.615, prio: 3000, sizes: [SIG, DOT, SMALL] },
    { id: 's:spot', lat: 43.532, lon: -1.6113, prio: 2.2, sizes: [PILL, MINI] },
  ], 393 / 0.4, 3);
  eq('carte V2 : deux bouées proches gardent chacune leur étiquette, le spot collé à la bouée lui cède la place', [at['b:anglet'], at['b:voisine'], at['s:spot']], [0, 0, -1]);
  const at2 = place([{ id: 's:a', lat: 43.5, lon: -1.5, prio: 2, sizes: [PILL, MINI] }, { id: 's:b', lat: 43.5, lon: -1.4033, prio: 1, sizes: [PILL, MINI] }], 393 / 0.4, 3);
  eq('carte V2 : spot sans place pour sa pastille → valeur seule plutôt qu’un point', at2, { 's:a': 0, 's:b': 1 });
}
// ---------- panneaux singuliers (régression du 30/11 : la recherche s'empilait à chaque appui) ----------
{
  const lay = readFileSync(new URL('../app/src/app/_layout.tsx', import.meta.url), 'utf8');
  const singular = n => lay.includes(`<Stack.Screen name="${n}" dangerouslySingular`);
  eq('navigation : recherche, fiches spot et bouée, comparateur déclarés singuliers', ['recherche', 'spot/[slug]', 'bouee/[slug]', 'comparer'].map(singular), [true, true, true, true]);
}
// ---------- parité des deux moteurs de carte (revue de René, 30/11) ----------
{
  const ms = readFileSync(new URL('../app/src/MapScreen.tsx', import.meta.url), 'utf8');
  const hm = readFileSync(new URL('../app/src/HoulalahMap.tsx', import.meta.url), 'utf8');
  eq('carte : MapLibre jamais chargé sur le web ni dans Expo Go', /Platform\.OS !== 'web' && Constants\.executionEnvironment !== ExecutionEnvironment\.StoreClient/.test(ms), true);
  eq('carte : le filet de secours ignore les repères masqués', ms.includes("!isMasked.has(`b:${b.id}`)) look(") && ms.includes("!isMasked.has(`s:${s.slug}`)) look("), true);
  eq('carte : MapLibre ne décide d\'aucune collision (placement commun de density.ts)', /symbol-sort-key|text-field/.test(hm), false);
  eq('carte : mêmes repères pour les deux moteurs (Pin)', ['<SpotMark', '<ClusterMark', '<BuoyMark'].every(t => ms.includes(`${t} key=`) && ms.split(`${t} key=`)[1].slice(0, 60).includes('Pin={Pin}')), true);
}
// ---------- ambiances Ocean Glass (src/ambiance.ts) : soleil calculé, phases, transitions continues ----------
{
  const s = sunTimes(Date.UTC(2026, 10, 28, 12), 43.665, -1.444);   // Hossegor, publié par la fiche : 8 h 15 / 17 h 31
  const near = (ms, h, m) => Math.abs(ms - Date.UTC(2026, 10, 28, h - 1, m)) <= 3 * 6e4;
  eq('soleil calculé à ±3 min des heures publiées (Hossegor 28/11)', [near(s.rise, 8, 15), near(s.set, 17, 31)], [true, true]);
  const at = (h, m = 0) => ambianceAt(Date.UTC(2026, 10, 28, h - 1, m), s.rise, s.set);
  eq('ambiances : nuit 6 h, aube 8 h 15, jour 12 h, crépuscule 17 h 30, nuit 19 h', [at(6).phase, at(8, 15).phase, at(12).phase, at(17, 30).phase, at(19).phase], ['nuit', 'aube', 'jour', 'crepuscule', 'nuit']);
  eq('transition continue : à mi-chemin entre lever et lever + 1 h, mélange aube → jour à 50 %', [at(8, 45).a, at(8, 45).b, Math.round(at(8, 45).t * 10) / 10], ['aube', 'jour', 0.5]);
  // revue de René : jour du LIEU, pas date UTC. Pour chaque instant, le lever et le coucher rendus encadrent le midi solaire
  // du jour qui contient l'instant (à moins de 12 h), et la nuit locale reste « nuit » (23 h – 2 h, 31/12 → 01/01, mars, octobre, été)
  const places = [['Hossegor', 43.665, -1.444, 'Europe/Paris'], ['Supertubos', 39.345, -9.364, 'Europe/Lisbon'], ['Zurriola', 43.326, -1.973, 'Europe/Madrid']];
  const local = (tz, y, mo, d, h) => { // instant de l'heure locale h (fuseau IANA) : recherche par pas d'1 h autour de l'UTC
    for (let o = -3; o <= 3; o++) { const ms = Date.UTC(y, mo - 1, d, h - o); const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).formatToParts(ms); const g = k => +p.find(x => x.type === k).value; if (g('day') === d && g('hour') === h) return ms; }
    return NaN; };
  const bad = [];
  for (const [n, la, lo, tz] of places) for (const [y, mo, d] of [[2026, 12, 31], [2027, 1, 1], [2026, 3, 29], [2026, 10, 25], [2026, 7, 15]]) for (const h of [23, 0, 1, 2, 12]) {
    const ms = local(tz, y, mo, d, h); if (Number.isNaN(ms)) continue;   // heure qui n'existe pas (passage à l'heure d'été)
    const s2 = sunTimes(ms, la, lo), mid = (s2.rise + s2.set) / 2;
    const ph = ambianceAt(ms, s2.rise, s2.set).phase;
    if (!(Math.abs(mid - ms) <= 12 * 36e5) || (h !== 12 && ph !== 'nuit') || (h === 12 && ph !== 'jour')) bad.push(`${n} ${d}/${mo} ${h} h`);
  }
  eq('soleil : jour du lieu (pas la date UTC) aux frontières de minuit, 31/12, passages d’heure, Portugal', bad, []);
  eq('carte sombre : nuit, et crépuscule après le coucher seulement', [darkMapAt(Date.UTC(2026, 10, 28, 16, 0), s.set, 'crepuscule'), darkMapAt(Date.UTC(2026, 10, 28, 16, 50), s.set, 'crepuscule'), darkMapAt(0, s.set, 'nuit')], [false, true, true]);
}
// ---------- reprise réseau d'une fiche (src/reload.ts) : mêmes demandes, réponses dans le désordre, panne partielle ----------
const deferred = () => { let ok, ko; const p = new Promise((a, b) => { ok = a; ko = b; }); return { p, ok, ko }; };
{
  const q = [], seen = [];
  const r = createReloader(() => { const d = deferred(); q.push(d); return d.p; }, s => seen.push(s));
  const a = r.run(), b = r.run();                  // deux demandes de la même fiche (retour au premier plan pendant un chargement)
  q[1].ok({ data: 'récente', offline: false }); await b;
  q[0].ok({ data: 'ancienne', offline: false }); await a;   // la réponse lente de la 1re demande arrive après
  eq('reprise : la réponse d’une demande plus ancienne est ignorée', r.state.data, 'récente');
  const c = r.run(); q[2].ko(new Error('réseau')); await c;
  eq('reprise : panne après un succès → données gardées, marquées hors connexion, sans erreur', [r.state.data, r.state.offline, r.state.err], ['récente', true, false]);
  const d = r.run(); q[3].ok({ data: 'cache', offline: true }); await d;
  eq('reprise : données tirées du cache du téléphone → hors connexion', [r.state.data, r.state.offline], ['cache', true]);
  const e = r.run(); q[4].ok({ data: 'en ligne', offline: false }); await e;
  eq('reprise : retour du réseau → plus hors connexion', [r.state.data, r.state.offline], ['en ligne', false]);
  r.stop(); const f = r.run(); q[5].ok({ data: 'après fermeture', offline: false }); await f;
  eq('reprise : fiche fermée → plus aucune mise à jour', [seen.length, r.state.data], [4, 'en ligne']);
}
{
  const r = createReloader(() => Promise.reject(new Error('réseau')), () => {});
  await r.run();
  eq('reprise : rien en cache et pas de réseau → erreur affichée', [r.state.data, r.state.err], [null, true]);
}
// ---------- copie hors connexion (src/cache.ts) : réponses inversées, stockage simulé, panne ensuite (revue PR #22) ----------
{
  const mem = new Map(), store = { getItem: async k => (mem.has(k) ? mem.get(k) : null), setItem: async (k, v) => { mem.set(k, v); } };
  const q = [], get = createCachedLoader(() => { const d = deferred(); q.push(d); return d.p; }, store);
  const a = get('spots/x.json', 'cache:spot:x'), b = get('spots/x.json', 'cache:spot:x');   // deux demandes de la même fiche
  q[1].ok({ v: 'récente' }); await b;
  q[0].ok({ v: 'ancienne' }); await a;           // la réponse lente de la 1re demande arrive après
  eq('copie : une réponse plus ancienne n’écrase pas la copie plus récente', JSON.parse(mem.get('cache:spot:x')).v, 'récente');
  const c = get('spots/x.json', 'cache:spot:x'); q[2].ko(new Error('réseau'));
  const rc = await c;
  eq('copie : panne après des réponses inversées → la copie la plus récente, hors connexion', [rc.data.v, rc.offline], ['récente', true]);
  const e = get('spots/y.json', 'cache:spot:y'); q[3].ok({ v: 'y' }); await e;
  eq('copie : une autre fiche a sa propre copie', [JSON.parse(mem.get('cache:spot:y')).v, JSON.parse(mem.get('cache:spot:x')).v], ['y', 'récente']);
  const f = get('index.json', 'cache:index'), g = get('index.json', 'cache:index'), h = get('index.json', 'cache:index');
  q[5].ok({ v: 'index 2' }); await g; q[4].ok({ v: 'index 1' }); await f; q[6].ok({ v: 'index 3' }); await h;
  eq('copie : index, trois demandes dans le désordre → la plus récente est gardée', JSON.parse(mem.get('cache:index')).v, 'index 3');
  const k = get('index.json', 'cache:index'); q[7].ko(new Error('réseau')); const rk = await k;
  eq('copie : index, panne ensuite → dernier index', [rk.data.v, rk.offline], ['index 3', true]);
  let thrown = false; const z = get('bouees/z.json', 'cache:buoy:z'); q[8].ko(new Error('réseau')); try { await z; } catch { thrown = true; }
  eq('copie : ni réseau ni copie → erreur', thrown, true);
}
// ---------- sélection jour / heure de la fiche après un rechargement (src/selection.ts) ----------
{
  const H = 36e5, T0 = Date.UTC(2026, 10, 27, 23), days = n => Array.from({ length: n }, (_, d) => ({ date: `2026-11-${28 + d}`, idx: Array.from({ length: 24 }, (_, h) => d * 24 + h) }));
  eq('sélection : jour et heure choisis encore présents → gardés', resolveSel(days(7), T0, { date: '2026-11-30', ms: T0 + 60 * H }), { dayI: 2, hourI: 60 });
  eq('sélection : nouvelle série plus courte, jour choisi disparu → premier jour, heure par défaut', resolveSel(days(2), T0, { date: '2026-12-02', ms: T0 + 100 * H }), { dayI: 0, hourI: null });
  eq('sélection : série rechargée qui commence 3 h plus tard → même INSTANT (autre position)', resolveSel(days(7).map(x => ({ ...x, idx: x.idx.map(i => i - 3) })), T0 + 3 * H, { date: '2026-11-29', ms: T0 + 30 * H }), { dayI: 1, hourI: 27 });
  eq('sélection : instant choisi hors du jour → heure par défaut', resolveSel(days(7), T0, { date: '2026-11-28', ms: T0 + 30 * H }), { dayI: 0, hourI: null });
  eq('sélection : série vide → rien à afficher (pas de plantage)', resolveSel([], T0, { date: null, ms: null }), null);
}
console.log(fails ? `\nÉCHECS : ${fails}` : '\nTOUT OK');
process.exit(fails ? 1 : 0);
