// Chromium ou WebKit, serveur local, même édition pour toutes les variantes.
// node tests/home_browser.test.cjs <dossier-fixture> [<résultats.json>]
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const { chromium, webkit, devices } = require('playwright-core');

const [fixture, output] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const web = path.join(root, 'web');
const data = fs.existsSync(path.join(fixture, 'data')) ? path.join(fixture, 'data') : fixture;
const full = fs.readFileSync(path.join(data, 'forecast.json'));
const index = fs.readFileSync(path.join(data, 'home-index.json'));
const parsed = JSON.parse(full);
const compact = JSON.parse(index);
const hash = body => crypto.createHash('sha256').update(body).digest('hex');
assert.equal(hash(full), compact.generation);
const now = new Date(Date.parse(parsed.meta.generated) + 60_000);
// Une deuxième édition dans la même minute, avec une valeur météo réellement différente.
const next = JSON.parse(full);
next.spots[0].marine.wave_height[0] += 0.1;
const changed = Buffer.from(JSON.stringify(next));
assert.notEqual(hash(changed), hash(full));
const withoutCounter = html => html.replace(/<script data-goatcounter=[^>]+><\/script>/, '');
const baseline = withoutCounter(execFileSync('git', ['show', '432e2e1:web/index.html'], { cwd: root, encoding: 'utf8' }));
const current = withoutCounter(fs.readFileSync(path.join(web, 'index.html'), 'utf8'));
const baseWorker = execFileSync('git', ['show', '432e2e1:web/sw.js'], { cwd: root });
// La variante exploratoire lance la bibliothèque après le premier rendu du champ.
const parallel = current.replace('await homeLoadAndApply();', `requestAnimationFrame(()=>{
      if(HOME.weather) return;
      requestAnimationFrame(()=>homeLoadLib().catch(()=>{}));
    });
    await homeLoadAndApply();`);
assert.notEqual(parallel, current);
const variants = { before: baseline, after: current, parallel };
const requests = [];
const type = file => ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.css': 'text/css' })[path.extname(file)] || 'application/octet-stream';
const assets = new Map();
function send(req, res, body, contentType) {
  const key = hash(body);
  if (!assets.has(key)) assets.set(key, gzipSync(body));
  const bytes = assets.get(key);
  const headers = { 'Content-Type': contentType, 'Cache-Control': 'max-age=600', ETag: '"' + key + '"' };
  if (req.headers['if-none-match'] === headers.ETag) { res.writeHead(304, headers).end(); return 304; }
  res.writeHead(200, {...headers, 'Content-Length': bytes.length, 'Content-Encoding': 'gzip'}).end(bytes);
  return 200;
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const [scenario, ...parts] = url.pathname.split('/').slice(1);
  const file = parts.join('/');
  let version = scenario.replace(/-(?:cold|warm)-\d+$/, '');
  if (!(version in variants)) version = 'after';
  let reply;
  if (file === 'data/home-index.json') {
    if (scenario === 'slow') await new Promise(resolve => setTimeout(resolve, 2200));
    if (scenario === 'missing') { res.writeHead(404).end(); return; }
    if (scenario === 'cut') { res.destroy(); return; }
    reply = send(req, res, scenario === 'corrupt' ? '{"version":1}' : index, type(file));
  } else if (file === 'data/forecast.json') {
    reply = send(req, res, scenario === 'changed' ? changed : full, type(file));
  } else if (file === '') {
    reply = send(req, res, variants[version], type('index.html'));
  } else if (file === 'sw.js' && version === 'before') {
    reply = send(req, res, baseWorker, type(file));
  } else {
    const candidates = file.endsWith('/') ? [path.join(fixture, file, 'index.html')] : [path.join(web, file)];
    if (file === 'spots/les-cavaliers/') candidates.push(path.join(fixture, 'cavaliers.html'));
    const found = candidates.find(candidate => fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if (!found) { res.writeHead(404).end(); return; }
    reply = send(req, res, fs.readFileSync(found), type(found));
  }
  requests.push({ scenario, file, status: reply });
});

const target = 'Les Cavaliers';
const result = page => page.locator('#hoBody .ho-it').filter({ hasText: target }).first();
const search = page => page.locator('#hmQ');
const weatherReady = page => page.waitForFunction(() => window.isBaseline ? !!state.data : !!HOME.weather);
const detailed = page => page.locator('.pv-id h1').filter({ hasText: target });
const getRows = page => page.evaluate(() => [...document.querySelectorAll('#hoBody .ho-it')].map(e=>e.textContent));
const fullParity = page => page.evaluate(async () => {
  const {raw,models,windModels,tides,coast,offshore,gascogne,coef,reliability,data}=state;
  const value=JSON.stringify([raw,models,windModels,tides,coast,offshore,gascogne,coef,reliability,data]);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
});
const mapData = (page, baseline=false) => page.evaluate(reference => {
  const all=reference?state.data.map(({spot,hours})=>({n:spot.name,hm:Object.fromEntries(hours.map(h=>[tKey(h.time),h]))})):HOME.data;
  return all.map(({n,hm})=>[n,Object.values(hm).map(h=>[h.time,h.H??null,h.T??null,h.D??null,h.v??null,h.wd??null,h.wind??null])])
    .sort((a,b)=>a[0].localeCompare(b[0],'fr'));
}, baseline);

async function mobile(browser, options={}) {
  const context = await browser.newContext({
    ...devices['iPhone 15 Pro'], timezoneId: 'Europe/Paris', locale: 'fr-FR',
    serviceWorkers: options.worker ? 'allow' : 'block',
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(now);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  return {context,page,errors};
}

async function checks(browser, base) {
  const baselinePage = await mobile(browser);
  const expected = await (async () => {
    const {page,context}=baselinePage;
    try {
      await page.goto(base+'/before/',{waitUntil:'domcontentloaded'});
      await search(page).fill('Anglet');
      await result(page).waitFor();
      const rows=await getRows(page);
      const map=await mapData(page,true);
      await result(page).click();
      await page.locator('#hoGo').click();
      await detailed(page).waitFor();
      return {rows,map,full:await fullParity(page)};
    } finally { await context.close(); }
  })();
  for (const scenario of ['slow','missing','corrupt','cut','changed']) {
    const {page,context,errors}=await mobile(browser);
    try {
      await page.goto(base+'/'+scenario+'/',{waitUntil:'domcontentloaded'});
      await search(page).fill('Anglet');
      await page.evaluate(()=>{window.originalSearch=document.activeElement; originalSearch.setSelectionRange(2,4); window.originalResult=document.querySelector('[data-i].ho-it');});
      await result(page).waitFor();
      if(scenario==='slow'){
        assert.equal(await page.evaluate(()=>!!HOME.weather),false);
        assert.match(await result(page).innerText(),/—/);
        await result(page).click();
        await page.waitForURL('**/spots/les-cavaliers/');
        assert.match(await page.locator('h1').innerText(),/Les Cavaliers/);
        await page.goBack({waitUntil:'domcontentloaded'});
        await search(page).fill('Anglet');
        await page.evaluate(()=>{window.originalSearch=document.activeElement; originalSearch.setSelectionRange(2,4); window.originalResult=document.querySelector('[data-i].ho-it');});
      }
      await weatherReady(page);
      assert.deepEqual(await getRows(page),expected.rows);
      assert.deepEqual(await mapData(page),expected.map);
      assert.equal(await page.evaluate(()=>document.activeElement===originalSearch&&originalSearch.value==='Anglet'&&
        originalSearch.selectionStart===2&&originalSearch.selectionEnd===4&&
        originalResult===document.querySelector('[data-i].ho-it')),true);
      if(scenario==='changed'){
        assert.equal(await page.evaluate(()=>HOME.weather.generation),hash(full));
        await result(page).click();
        await page.locator('#hoNums .ho-nums').waitFor();
        await page.locator('#hoGo').click();
        await detailed(page).waitFor();
        assert.equal(await page.evaluate(()=>state.generation),hash(changed));
        assert.equal(await page.evaluate(()=>HOME.weather.generation),hash(full));
        await page.goBack();
        await search(page).waitFor();
        assert.equal(await page.evaluate(()=>HOME.weather.generation),hash(changed));
        await page.goForward();
        await detailed(page).waitFor();
      }
      assert.deepEqual(errors,[]);
      console.log('OK',scenario);
    } finally { await context.close(); }
  }
  const {page,context,errors} = await mobile(browser,{worker:true});
  try {
    const url=base+'/worker/';
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await weatherReady(page);
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    assert(!requests.some(r=>r.scenario==='worker'&&r.file==='data/forecast.json'));
    await search(page).fill('Anglet');
    await result(page).click();
    await page.locator('#hoFv').click();
    assert.equal(await page.locator('#hoFv').getAttribute('aria-pressed'),'true');
    await page.locator('#hoGo').click();
    await detailed(page).waitFor();
    assert.deepEqual(await fullParity(page),expected.full);
    await page.waitForFunction(async()=>!!await (await caches.open('houlalah-weather-v1')).match('data/forecast.json'));
    assert.equal(requests.filter(r=>r.scenario==='worker'&&r.file==='data/forecast.json').length,1);
    const direct=await context.newPage();
    await direct.clock.setFixedTime(now);
    await direct.goto(url+'?spot=les-cavaliers',{waitUntil:'domcontentloaded'});
    await detailed(direct).waitFor();
    assert(requests.some(r=>r.scenario==='worker'&&r.file==='data/forecast.json'&&r.status===304));
    await context.setOffline(true);
    await direct.reload({waitUntil:'domcontentloaded'});
    await detailed(direct).waitFor();
    assert.equal(await direct.evaluate(()=>state.cached),true);
    assert.match(await direct.locator('.fgen').textContent(),/Copie enregistrée/);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await weatherReady(page);
    assert.match(await page.locator('#hoStatus').textContent(),/Copie enregistrée/);
    await search(page).fill('Anglet');
    await page.locator('#hoBody [data-b]').first().click();
    await page.locator('.ho-buoy .ho-gt').waitFor();
    // Date très au-delà du dernier créneau : aucune hauteur sous « Maintenant ».
    await page.clock.setFixedTime(new Date(+now+10*86400000));
    await page.evaluate(()=>homeClock());
    assert.equal(await page.evaluate(()=>HOME.data.every(s=>homeHour(s)===null)),true);
    assert.deepEqual(errors,[]);
    console.log('OK PWA : précharge, revalidation, copie hors ligne, favoris, mesures et expiration');
  } finally { await context.close(); }
}

async function throttleMobile(context,page,bypassCache){
  const session=await context.newCDPSession(page);
  await session.send('Network.enable');
  if(bypassCache) await session.send('Network.setCacheDisabled',{cacheDisabled:true});
  await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
  await session.send('Emulation.setCPUThrottlingRate',{rate:4});
}
async function journey(browser, base, mode, run, cache) {
  const {context,page,errors} = await mobile(browser,{worker:cache==='warm'});
  const scenario=mode+'-'+cache+'-'+run;
  const url=base+'/'+scenario+'/';
  async function visit(throttle) {
    if(throttle) await throttleMobile(context,page,cache==='cold');
    await page.goto(url,{waitUntil:'commit'});
    await search(page).fill('Anglet');
    await result(page).waitFor();
    const searchMs=await page.evaluate(()=>performance.now());
    // La sélection anticipée ouvre une page datée. Ce scénario attend délibérément l’aperçu météo interactif.
    await weatherReady(page);
    const rows=await getRows(page);
    await result(page).click();
    await page.locator('#hoNums .ho-nums').waitFor();
    const previewMs=await page.evaluate(()=>performance.now());
    await page.locator('#hoGo').click();
    await detailed(page).waitFor();
    const detailMs=await page.evaluate(()=>performance.now());
    return {searchMs,previewMs,detailMs,rows};
  }
  try {
    if(mode==='before') await page.addInitScript(()=>window.isBaseline=true);
    if(cache==='warm'){
      await visit(false);
      await page.waitForFunction(()=>navigator.serviceWorker.controller);
      await page.waitForFunction(async()=>{for(const key of await caches.keys()) if(await (await caches.open(key)).match('data/forecast.json')) return true;return false;});
    }
    const result=await visit(true);
    assert.deepEqual(errors,[]);
    return {mode,run,cache,...result};
  } finally {await context.close();}
}

async function mapJourney(browser,base,mode,run){
  const {context,page}=await mobile(browser);
  try{
    await throttleMobile(context,page,true);
    await page.goto(base+'/'+mode+'-cold-'+run+'/',{waitUntil:'commit'});
    const visibleMarker=()=>page.waitForFunction(()=>{
      if(!window.maplibregl||!HOME.map) return false;
      return [...document.querySelectorAll('#hmMap .ho-mw:not([hidden]) .ho-m')].find(el=>{
        const bounds=el.getBoundingClientRect();
        return bounds.width&&bounds.top>=0&&bounds.right<=innerWidth&&bounds.left>=0&&bounds.bottom<=innerHeight&&
          +getComputedStyle(el).opacity>0&&el.textContent.includes('m')&&
          el.contains(document.elementFromPoint(bounds.x+bounds.width/2,bounds.y+bounds.height/2));
      });
    });
    await visibleMarker();
    const firstMarkerMs=await page.evaluate(()=>performance.now());
    const ready=await page.waitForFunction(()=>HOME.map?.isStyleLoaded()&&HOME.map.areTilesLoaded(),{timeout:32000}).then(()=>true,()=>false);
    const basemapMs=ready?await page.evaluate(()=>performance.now()):null;
    let clicked=false;
    if(mode==='after'){
      const marker=(await visibleMarker()).asElement();
      const name=await marker.getAttribute('aria-label');
      await marker.click();
      await page.locator('#hoNums').waitFor();
      assert.equal(await page.evaluate(()=>HOME.data.find(s=>s.i===HOME.sel)?.n),name);
      clicked=true;
    }
    return {mode,run,firstMarkerMs,basemapMs,clicked};
  }finally{await context.close();}
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await (process.env.PERF_WEBKIT?webkit:chromium).launch({args:process.env.PERF_WEBKIT?[]:['--enable-unsafe-swiftshader']});
  try {
    if(!process.env.PERF_SKIP_CHECKS) await checks(browser,base);
    if(output){
      const report={engine:browser.version(),fixture:hash(full),generation:parsed.meta.generated,network:{latencyMs:150,downloadKbps:1600,uploadKbps:750,cpu:4},runs:[],maps:[]};
      const save=()=>fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
      const rounds=Number(process.env.PERF_ROUNDS||5);
      for(let run=1;run<=rounds;run++){
        const order=(process.env.PERF_VARIANTS||'before,after,parallel').split(',');
        const first=run%order.length;
        for(const mode of [...order.slice(first),...order.slice(0,first)]){
          const sample=await journey(browser,base,mode,run,'cold');
          if(report.runs.length) assert.deepEqual(sample.rows,report.runs[0].rows);
          report.runs.push(sample);
          console.log(mode,run,...['searchMs','previewMs','detailMs'].map(k=>Math.round(sample[k])));
          save();
        }
      }
      for(let run=1;run<=Number(process.env.PERF_WARM_ROUNDS??3);run++){
        for(const mode of ['before','after']){
          const sample=await journey(browser,base,mode,run,'warm');
          assert.deepEqual(sample.rows,report.runs[0].rows);
          report.runs.push(sample); save();
          console.log('warm',mode,run,...['searchMs','previewMs','detailMs'].map(k=>Math.round(sample[k])));
        }
      }
      for(let run=1;run<=Number(process.env.PERF_MAP_ROUNDS??0);run++){
        for(const mode of ['before','after']){
          const sample=await mapJourney(browser,base,mode,run);
          report.maps.push(sample); save(); console.log('map',sample);
        }
      }
    }
  } finally { await browser.close(); server.close(); }
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
