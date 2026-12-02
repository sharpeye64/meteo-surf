// Mesure d'audience du site (docs/product-analytics.md), sans réseau ni navigateur :   node tests/mesure_site.test.js
// Le bloc « mesure d'audience » est extrait tel quel de web/index.html, puis joué avec un faux GoatCounter :
// chemin compté (jamais la canonique), paramètres filtrés, file d'attente avant chargement, une fois par chargement,
// opposition (skipgc), onglet caché, pages spots (data-hl-prevision).
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'web', 'index.html'), 'utf8');
const m = html.match(/<script>\/\* mesure d'audience[^\n]*\n([\s\S]*?)<\/script>/);
if (!m) throw new Error("bloc « mesure d'audience » introuvable dans web/index.html");
const SRC = m[1];

function run({ url, skip = false, hidden = false, prevision = false, storageThrows = false, spots = null, loading = false }) {
  const u = new URL(url, 'https://houlalah.fr'), sent = [], on = {}, scripts = [];
  const doc = {
    visibilityState: hidden ? 'hidden' : 'visible', readyState: loading ? 'loading' : 'complete',
    addEventListener: (k, f) => { (on[k] = on[k] || []).push(f); },
    removeEventListener: (k, f) => { on[k] = (on[k] || []).filter(x => x !== f); },
    querySelector: s => (s === '[data-hl-prevision]' && prevision ? {} : null),
    createElement: () => ({ dataset: {} }),
    head: { appendChild: e => scripts.push(e) },
  };
  const store = { skipgc: skip ? 't' : null };
  const localStorage = { getItem: k => { if (storageThrows) throw new Error('bloqué'); return store[k] ?? null; } };
  const ctx = { location: u, document: doc, localStorage, URLSearchParams };
  ctx.window = ctx;
  vm.createContext(ctx);
  if (spots) vm.runInContext(`var SPOTS=${JSON.stringify(spots.map(n => ({ name: n })))}; function slugOf(n){ return n.toLowerCase().replace(/ /g,'-'); }`, ctx);
  vm.runInContext(SRC, ctx);
  const fire = k => (on[k] || []).slice().forEach(f => f());
  const load = () => {   // ce que fait count.js : il garde l'objet de réglages et ajoute ses fonctions
    const g = ctx.goatcounter;
    g.get_data = v => ({ p: v.path, e: !!v.event, t: v.title, q: u.search });
    g.count = v => { sent.push(g.get_data(v)); };   // sans son propre filtre : c'est notre code qui doit respecter skipgc
    ctx.hlGcReady();
  };
  return { ctx, sent, fire, load, doc, scripts };
}

let fails = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(`[${ok ? 'OK' : 'ÉCHEC'}] ${name} : ${JSON.stringify(got)}${ok ? '' : ' (attendu ' + JSON.stringify(want) + ')'}`); };

const SP = ['Lacanau', 'Hossegor', 'Mundaka'];
{ const r = run({ url: '/?spot=lacanau&utm_source=insta&fbclid=ABC123&da=b', spots: SP });
  eq('réglages : pas de comptage automatique de GoatCounter', [r.ctx.goatcounter.no_onload, r.ctx.goatcounter.no_events], [true, true]);
  eq('count.js chargé une fois, en async, vers notre compteur', r.scripts.map(x => [x.src, x.async, x.dataset.goatcounter, x.onload === r.ctx.hlGcReady]), [['https://gc.zgo.at/count.js', true, 'https://houlalah.goatcounter.com/count', true]]);
  r.ctx.hlTrack('prevision'); r.ctx.hlTrack('prevision'); r.ctx.hlPage('/?spot=hossegor');
  eq('rien ne part avant le chargement de GoatCounter', r.sent.length, 0);
  r.load();
  eq('ordre : entrée, puis file d\'attente', r.sent.map(x => x.p), ['/?spot=lacanau', 'ev/prevision', '/?spot=hossegor']);
  eq('paramètres : seule une source de campagne propre part', r.sent[0].q, '?utm_source=insta');
  eq('événement marqué comme tel', [r.sent[1].e, r.sent[1].t], [true, 'prevision']);
  r.ctx.hlTrack('prevision'); r.ctx.hlTrack('carte/ouverte'); r.ctx.hlTrack('carte/ouverte');
  eq('une fois par chargement', r.sent.map(x => x.p).slice(3), ['ev/carte/ouverte']);
  r.ctx.hlGcReady();
  eq('pas de second comptage d\'entrée si GoatCounter se recharge', r.sent.filter(x => x.p === '/?spot=lacanau').length, 1); }

{ const r = run({ url: '/?spot=%3Cscript%3E&ref=a%20b' }); r.load();
  eq('spot invalide et ref douteux écartés', [r.sent[0].p, r.sent[0].q], ['/', '']); }

{ const r = run({ url: '/spots/mundaka/?gclid=X', prevision: true }); r.fire('DOMContentLoaded'); r.load();
  eq('page spot : chemin propre et prévision comptée', r.sent.map(x => x.p), ['/spots/mundaka/', 'ev/prevision']); }

{ const r = run({ url: '/guide/comprendre-la-houle/' }); r.fire('DOMContentLoaded'); r.load();
  eq('page sans prévision : page vue seulement', r.sent.map(x => x.p), ['/guide/comprendre-la-houle/']); }

{ const r = run({ url: '/?spot=anglet', skip: true }); r.ctx.hlTrack('prevision'); r.load(); r.ctx.hlTrack('favori/ajout'); r.ctx.hlPage('/?spot=biarritz');
  eq('opposition : aucune requête', r.sent.length, 0);
  eq("opposition : count.js n'est pas chargé", r.scripts.length, 0); }

{ const r = run({ url: '/', hidden: true }); r.load();
  eq('onglet caché : on attend qu\'il soit visible', r.sent.length, 0);
  r.doc.visibilityState = 'visible'; r.fire('visibilitychange'); r.fire('visibilitychange');
  eq('puis une seule page vue', r.sent.map(x => x.p), ['/']); }

{ const r = run({ url: '/', storageThrows: true }); r.load();
  eq('stockage bloqué : le site fonctionne et compte', r.sent.map(x => x.p), ['/']); }

// ?spot= : seulement sur l'accueil, et seulement pour un spot de la liste (revue de René, commit cf6c2d3)
for (const [url, spots, want, name] of [
  ['/?spot=inconnu', SP, '/', 'accueil, spot inconnu'],
  ['/?spot=hossegor', SP, '/?spot=hossegor', 'accueil, spot connu'],
  ['/?spot=hossegor', null, '/', "accueil sans liste de spots : rien d'artificiel"],
  ['/spots/mundaka/?spot=autre', SP, '/spots/mundaka/', 'page spot avec ?spot= étranger'],
  ['/spots/mundaka/?spot=mundaka', null, '/spots/mundaka/', 'page spot, liste absente'],
  ['/guide/comprendre-la-houle/?spot=mundaka', SP, '/guide/comprendre-la-houle/', 'guide avec ?spot='],
  ['/bouees/anglet/?spot=mundaka', null, '/bouees/anglet/', 'page bouée avec ?spot='],
]) { const r = run({ url, spots }); r.load(); eq(`chemin : ${name}`, r.sent.map(x => x.p), [want]); }

{ const r = run({ url: '/?spot=hossegor', loading: true, spots: SP }); r.load();
  eq('page encore en chargement : on attend la fin', r.sent.length, 0);
  r.doc.readyState = 'interactive'; r.fire('DOMContentLoaded');
  eq('puis une seule page vue', r.sent.map(x => x.p), ['/?spot=hossegor']); }

if (fails) { console.error(`${fails} échec(s)`); process.exit(1); }
console.log('Mesure d\'audience du site : tout est conforme.');
