// Banc local. Aucun fichier de web/ n'est modifié et aucune donnée n'est publiée.
// node mesurer.cjs <dossier-relevé> <worktree-PR21> [répétitions]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium, devices } = require('playwright-core');

const [root, reference, repeat = 3] = process.argv.slice(2);
const web = path.resolve(__dirname, '../../web');
const origin = 'https://houlalah.fr';
const input = file => fs.readFileSync(path.join(root, file));
const publicHtml = input('live.html').toString('utf8').replace(/\r\n/g, '\n');
const pr21 = fs.readFileSync(path.join(reference, 'web/index.html'), 'utf8').replace(/\r\n/g, '\n');
const forecast = input('forecast.json');
const compact = input('home-index.json');
const from21 = (first, last) => {
  const start = pr21.indexOf(first);
  const end = pr21.indexOf(last, start);
  assert(start >= 0 && end > start, first);
  return pr21.slice(start, end);
};
function replace(source, needle, replacement) {
  assert(needle instanceof RegExp ? needle.test(source) : source.includes(needle), String(needle));
  return source.replace(needle, replacement);
}
function instrument(source) {
  const mark = (needle, label) => { source = replace(source, needle, needle + ` performance.mark('${label}');`); };
  mark('async function start(){', 'start');
  mark("if(!r.ok) throw new Error('forecast.json '+r.status);", 'forecast-headers');
  source = replace(source, 'const j=await r.json(); const byName={};', "const j=await r.json(); performance.mark('forecast-parsed'); const byName={};");
  mark('state.data=SPOTS.map((s,i)=>analyse(s,state.raw[i].m,state.raw[i].w));', 'forecast-analysed');
  source = replace(source, 'HOME.ready=true;', "HOME.ready=true; performance.mark('search-bound-' + (window.catalogPending ? 'catalog' : 'weather'));");
  source = replace(source, "map.on('load',()=>{ homeMapTheme(map);", "map.on('load',()=>{ performance.mark('map-load'); homeMapTheme(map);");
  mark('homeMarks(); homeFit(true);', 'markers-created');
  return source;
}
function prototype(variant) {
  let html = instrument(publicHtml);
  if (variant !== 'A') {
    html = replace(html, /<link rel="stylesheet" href="https:\/\/cdn\.jsdelivr\.net\/npm\/leaflet@[^\n]+>\r?\n<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/leaflet@[^\n]+<\/script>/, '');
  }
  if (variant === 'C' || variant === 'D') {
    let loader = from21('let HOME_COMPACT=', 'async function loadServer(');
    loader = replace(loader, 'const j=await r.json();', "const j=await r.json(); performance.mark('index-parsed');");
    loader = replace(loader, "HOME_COMPACT=true;", "HOME_COMPACT=true; performance.mark('index-decoded');");
    html = replace(html, 'async function loadServer(){', loader + 'async function loadServer(){');
    let close = from21('async function homeClose(target,button){', '  homeMark(); try{ sessionStorage.removeItem');
    close = replace(close, 'loadServer(generation)', 'loadServer().then(()=>{HOME_COMPACT=false;if(state.meta.generated!==generation)HOME.ready=false;})');
    html = replace(html, 'function homeClose(){', close);
    html = replace(html, "if(typeof oceanKick==='function') oceanKick();\n}\nfunction homeTopBtn()", "if(typeof oceanKick==='function') oceanKick();\n  return true;\n}\nfunction homeTopBtn()");
    html = replace(html, 'document.getElementById(\'hoGo\').onclick=()=>{', 'document.getElementById(\'hoGo\').onclick=async()=>{');
    html = replace(html, 'homeClose(); go(s.i);', 'if(!await homeClose(s.i,document.getElementById(\'hoGo\'))) return; go(s.i);');
    html = replace(html, /    await load\(\);\s*const showHome=homeWanted\(\);[^\n]*/,
      "    const showHome=homeWanted();\n    if(showHome){ try{ await loadHomeIndex(); }catch(e){ await load(); } } else { await load(); }");
  }
  if (variant === 'D') {
    // Réutilise la recherche et ses styles, sans chiffre tant que les données ne sont pas prêtes.
    // Une sélection précoce permet d'ouvrir la fiche statique existante.
    html = replace(html, 'async function homeOpen(fromSpot){', "async function homeOpen(fromSpot, catalogOnly=false){");
    html = replace(html, 'homePanel();\n    const ind=', "homePanel();\n    if(catalogOnly){ document.querySelectorAll('.ho-tools,.ho-dock,#hmGeo,#hoFavB,#hoMenuB,#hoZones').forEach(x=>x.hidden=true); return; }\n    const ind=");
    html = replace(html, 'function homeSpot(s,fly){', "function homeSpot(s,fly){\n  if(window.catalogPending && s){ location.href='spots/'+slugOf(s.n)+'/'; return; }");
    html = replace(html, '    if(showHome){ try{ await loadHomeIndex(); }',
      "    if(showHome){ window.catalogPending=true; state.data=SPOTS.map(spot=>({spot,hours:[]})); homeOpen(false,true); }\n    if(showHome){ try{ await loadHomeIndex(); }");
    html = replace(html, '    if(showHome) homeOpen();',
      "    if(showHome){ const old=document.getElementById('hmQ'); const q=old?.value; const focus=old===document.activeElement; window.catalogPending=false; HOME.ready=false; homeOpen(); if(q||focus){ const input=document.getElementById('hmQ'); input.value=q||''; if(focus)input.focus(); input.dispatchEvent(new Event('input',{bubbles:true})); } }");
  }
  return html;
}
const encode = data => zlib.gzipSync(data, { level: 6 });
const bodies = { full: encode(forecast), compact: encode(compact) };
const htmls = Object.fromEntries(['A', 'B', 'C', 'D'].map(variant => [variant, encode(prototype(variant))]));
const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://127.0.0.1');
  const [variant, ...segments] = pathname.split('/').slice(1);
  const file = segments.join('/');
  function send(body, type, zipped) {
    const headers = { 'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'max-age=600' };
    if (zipped) headers['Content-Encoding'] = 'gzip';
    res.writeHead(200, headers).end(body);
  }
  if (!file && htmls[variant]) return send(htmls[variant], 'text/html; charset=utf-8', true);
  if (file === 'data/forecast.json') return send(bodies.full, 'application/json', true);
  if (file === 'data/home-index.json') return send(bodies.compact, 'application/json', true);
  if (file === 'spots/les-cavaliers/' && fs.existsSync(path.join(root, 'cavaliers.html'))) {
    return send(encode(input('cavaliers.html')), 'text/html; charset=utf-8', true);
  }
  if (/^brand\/[a-z0-9._-]+$/.test(file) && fs.existsSync(path.join(web, file))) {
    return send(fs.readFileSync(path.join(web, file)), file.endsWith('.svg') ? 'image/svg+xml' : 'image/png');
  }
  res.writeHead(404).end();
});

async function measure(browser, url, probe = {}) {
  const context = await browser.newContext({
    ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1,
    locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block',
  });
  try {
    await context.route(/goatcounter\.com|gc\.zgo\.at|open-meteo\.com/, request => request.abort());
    if (probe.holdData) await context.route('**/data/home-index.json', async route => {
      await new Promise(resolve => setTimeout(resolve, 6000));
      await route.continue().catch(() => {});
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750, connectionType: 'cellular4g',
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.addInitScript(() => {
      window.lab = {};
      function frame() {
        const q = document.getElementById('hmQ');
        if (!lab.search && q?.getClientRects().length) lab.search = performance.now();
        const result = Array.from(document.querySelectorAll('#hoBody .ho-it')).find(el => el.textContent.includes('Les Cavaliers'));
        if (!lab.result && result?.getClientRects().length) lab.result = performance.now();
        if (!lab.marker) {
          for (const mark of document.querySelectorAll('.ho-mw:not([hidden]) .ho-m')) {
            const box = mark.getBoundingClientRect(), style = getComputedStyle(mark);
            if (box.width && box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight && +style.opacity > 0) {
              if (!window.maplibregl) continue;
              lab.marker = performance.now(); break;
            }
          }
        }
        if (performance.now() < 26000) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
      const json = Response.prototype.json;
      Response.prototype.json = function (...args) {
        if (!this.url.includes('/data/forecast.json') || !this.ok) return json.apply(this, args);
        performance.mark('browser-json-start');
        return json.apply(this, args).then(value => {
          performance.mark('browser-json-end'); return value;
        });
      };
    });
    const reply = await page.goto(url, { waitUntil: 'commit', timeout: 50000 });
    assert.equal(reply.status(), 200);
    const q = page.locator('#hmQ');
    await q.fill('Anglet', { timeout: 22000 });
    const hit = page.locator('#hoBody .ho-it').filter({ hasText: 'Les Cavaliers' });
    await hit.waitFor({ timeout: 5000 });
    if (probe.holdData) {
      assert.equal(await page.evaluate(() => window.catalogPending), true);
      assert.match(await hit.innerText(), /—/);
      await hit.click();
      await page.waitForURL('**/spots/les-cavaliers/');
      assert.match(await page.locator('h1').innerText(), /Les Cavaliers/);
      assert.deepEqual(errors, []);
      return { fallback: page.url(), errors };
    }
    await page.waitForFunction(() => window.lab?.marker && performance.now() > 9000, { timeout: 16000 });
    if (probe.mapLoad) {
      await page.waitForFunction(() => performance.getEntriesByName('map-load').length, { timeout: 16000 }).catch(() => {});
    }
    const data = await page.evaluate(() => {
      const profile = entry => ({
        path: entry.name, start: Math.round(entry.startTime), response: Math.round(entry.responseStart),
        end: Math.round(entry.responseEnd), wire: entry.transferSize, body: entry.encodedBodySize,
        decoded: entry.decodedBodySize, delivery: entry.deliveryType || null,
      });
      return {
        ...lab, query: document.getElementById('hmQ')?.value,
        marks: Object.fromEntries(performance.getEntriesByType('mark').map(e => [e.name, Math.round(e.startTime)])),
        fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
        navigation: profile(performance.getEntriesByType('navigation')[0]),
        resources: performance.getEntriesByType('resource').map(profile),
        edition: typeof state !== 'undefined' ? state.meta?.generated : null,
        resultValues: [...document.querySelectorAll('#hoBody .ho-it')].map(e => e.textContent.trim()),
        values: typeof HOME !== 'undefined' ? HOME.data.map(s => [s.n, Object.values(s.hm).map(h => [h.time,h.H,h.T,h.D,h.v,h.wd,h.wind??null])]) : null,
        buoys: typeof HOME !== 'undefined'
          ? HOME.bu.map(b => [b.id,b.L,b.lat,b.lon]).sort((a,b) => a[0].localeCompare(b[0]))
          : null,
      };
    });
    assert.equal(data.query, 'Anglet');
    assert(data.resultValues.some(x => x.includes('Les Cavaliers')));
    assert.deepEqual(errors, []);
    return data;
  } finally { await context.close(); }
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const report = { engine: browser.version(), sizes: {
    html: Buffer.byteLength(publicHtml), forecast: forecast.length, forecastGzip: bodies.full.length,
    compact: compact.length, compactGzip: bodies.compact.length,
  }, runs: [] };
  const save = () => fs.writeFileSync(path.join(root, 'resultats.json'), JSON.stringify(report, null, 2));
  try {
    const baseline = await measure(browser, origin + '/');
    const { values, buoys, ...live } = baseline;
    report.live = live; save();
    console.log('live', Math.round(live.search), Math.round(live.result), Math.round(live.marker));
    let expected;
    for (let i = 0; i < Number(repeat); i++) {
      const order = ['A', 'B', 'C', 'D'];
      for (const variant of [...order.slice(i % 4), ...order.slice(0, i % 4)]) {
        const { values, buoys, ...data } = await measure(browser, base + '/' + variant + '/', { mapLoad: i === 0 });
        assert.equal(values.length,214);
        if (!expected) expected = { values, buoys };
        assert.deepEqual(values, expected.values, 'parité des 214 séries horaires');
        assert.deepEqual(buoys, expected.buoys, 'parité des observations et coordonnées');
        assert.equal(data.resources.some(r => r.path.endsWith('/data/forecast.json')), variant === 'A' || variant === 'B');
        report.runs.push({ variant, round: i + 1, ...data });
        save();
        console.log(variant, i + 1, Math.round(data.search), Math.round(data.result), Math.round(data.marker), data.marks);
      }
    }
    report.earlyClick = await measure(browser, base + '/D/', { holdData: true });
    save();
    console.log('parité des données et sélection anticipée OK');
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
