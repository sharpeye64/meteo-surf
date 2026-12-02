// Intégration avec le VRAI count.js de GoatCounter, isolée :   node tests/mesure_countjs.test.js
// tests/fixtures/goatcounter-count.js = copie de https://gc.zgo.at/count.js (licence ISC), relevée le 02/12/2026,
// SHA-256 792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0. Le bloc de mesure est extrait de web/index.html.
// Aucune requête réseau : navigator.sendBeacon est remplacé par un relevé, et toute autre voie d'envoi (image) fait échouer
// le test. On vérifie ce que count.js enverrait vraiment : chemin, marqueur d'événement, campagne filtrée, referrer, titre,
// absence de doublon, et rien du tout après opposition.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const COUNT_JS = fs.readFileSync(path.join(__dirname, 'fixtures', 'goatcounter-count.js'), 'utf8');
const SHA = '792b7abd26c1fb6ae62906833e09a301251e2641816e69e4f95aba518f3fe3f0';
const html = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8');
const SNIPPET = html.match(/<script>\/\* mesure d'audience[^\n]*\n([\s\S]*?)<\/script>/)[1];

let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(`[${ok ? 'OK' : 'ÉCHEC'}] ${name} : ${JSON.stringify(got)}${ok ? '' : ' (attendu ' + JSON.stringify(want) + ')'}`); };

// empreinte calculée sur les fins de ligne Unix : Git peut convertir le fichier en CRLF sous Windows
eq('copie de count.js inchangée', crypto.createHash('sha256').update(COUNT_JS.replace(/\r\n/g, '\n')).digest('hex'), SHA);

/** Page simulée : bloc de mesure, puis (si le bloc le demande) le vrai count.js, puis son « onload ». */
function page({ url, referrer = '', title = 'Titre', canonical = null, spots = null, prevision = false, skip = false }) {
  const loc = new URL(url, 'https://houlalah.fr'), beacons = [], scripts = [], other = [], on = {};
  const store = { skipgc: skip ? 't' : null };
  const el = tag => ({ tagName: tag, dataset: {}, style: {}, setAttribute() {}, addEventListener() {} });
  const doc = {
    referrer, title, visibilityState: 'visible', readyState: 'complete', body: { appendChild: e => other.push(e.tagName) },
    head: { appendChild: e => scripts.push(e) },
    createElement: t => { if (t !== 'script') other.push(t); return el(t); },
    addEventListener: (k, f) => { (on[k] = on[k] || []).push(f); }, removeEventListener() {},
    querySelectorAll: () => [],
    querySelector: s => s === 'script[data-goatcounter]' ? scripts.find(x => x.dataset.goatcounter) || null
      : s.startsWith('link[rel="canonical"]') ? (canonical ? { href: canonical } : null)
      : s === '[data-hl-prevision]' ? (prevision ? {} : null) : null,
  };
  const ctx = {
    location: loc, document: doc, screen: { width: 390 }, URLSearchParams, encodeURIComponent, Math, JSON,
    navigator: { webdriver: false, sendBeacon: u => { beacons.push(u); return true; } },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { store[k] = null; } },
    console: { warn() {}, error() {}, log() {} },
  };
  ctx.window = ctx.self = ctx.parent = ctx;
  vm.createContext(ctx);
  if (spots) vm.runInContext(`var SPOTS=${JSON.stringify(spots.map(n => ({ name: n })))}; function slugOf(n){ return n.toLowerCase(); }`, ctx);
  vm.runInContext(SNIPPET, ctx);
  (on.DOMContentLoaded || []).forEach(f => f());
  for (const s of scripts) { vm.runInContext(COUNT_JS, ctx); s.onload(); }   // le navigateur charge count.js et appelle onload
  const sent = () => beacons.map(u => { const x = new URL(u); return { host: x.host + x.pathname, ...Object.fromEntries(x.searchParams) }; });
  return { ctx, sent, scripts, other, store };
}
const pick = (b, ...k) => k.map(x => b[x]);

{ const P = page({ url: '/?spot=hossegor&utm_source=insta&utm_term=%3Cx%3E&fbclid=ABC123&da=b', referrer: 'https://www.google.com/', title: 'Accueil',
    canonical: 'https://houlalah.fr/spots/hossegor/', spots: ['Lacanau', 'Hossegor'] });
  P.ctx.hlTrack('prevision'); P.ctx.hlTrack('prevision'); P.ctx.hlTrack('favori/ajout'); P.ctx.hlGcReady();
  const b = P.sent();
  eq('count.js chargé une fois', P.scripts.length, 1);
  eq('trois requêtes, sans doublon', b.map(x => x.p), ['/?spot=hossegor', 'ev/prevision', 'ev/favori/ajout']);
  eq('vers le compteur Houlalah', [...new Set(b.map(x => x.host))], ['houlalah.goatcounter.com/count']);
  eq('page vue : chemin réel, pas la canonique', b[0].p, '/?spot=hossegor');
  eq('page vue : pas de marqueur d\'événement', b[0].e, undefined);
  eq('page vue : campagne filtrée, referrer et titre', pick(b[0], 'q', 'r', 't'), ['?utm_source=insta', 'https://www.google.com/', 'Accueil']);
  eq('événement : marqueur et nom', pick(b[1], 'e', 't'), ['true', 'prevision']);
  eq('événement : même campagne filtrée, rien d\'autre de l\'adresse', b.every(x => x.q === '?utm_source=insta' && !/fbclid|da=|utm_term/.test(JSON.stringify(x))), true);
  eq('ni image ni autre voie d\'envoi', P.other, []); }

{ const P = page({ url: '/spots/mundaka/?spot=autre&gclid=X', canonical: 'https://houlalah.fr/spots/mundaka/', prevision: true, spots: ['Mundaka'] });
  eq('page spot : chemin seul et prévision', P.sent().map(x => x.p), ['/spots/mundaka/', 'ev/prevision']); }

{ const P = page({ url: '/?spot=inconnu', spots: ['Mundaka'] });
  eq('accueil : spot inconnu → « / »', P.sent().map(x => x.p), ['/']); }

{ const P = page({ url: '/?spot=mundaka', skip: true, spots: ['Mundaka'] });
  P.ctx.hlTrack('prevision'); P.ctx.hlPage('/?spot=anglet');
  eq('opposition : count.js jamais chargé', P.scripts.length, 0);
  eq('opposition : aucune requête', P.sent().length + P.other.length, 0); }

{ const P = page({ url: '/', spots: ['Mundaka'] });
  P.store.skipgc = 't';   // opposition choisie dans un autre onglet pendant la visite
  P.ctx.hlTrack('carte/ouverte'); P.ctx.hlPage('/?spot=mundaka');
  eq('opposition en cours de visite : plus rien après', P.sent().map(x => x.p), ['/']); }

if (fails) { console.error(`${fails} échec(s)`); process.exit(1); }
console.log('Intégration avec le vrai count.js : tout est conforme.');
