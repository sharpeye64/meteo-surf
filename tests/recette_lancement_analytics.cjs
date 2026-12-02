// Le candidat Analytics est monté dans un worktree de recette distinct.
// node tests/recette_lancement_analytics.cjs <worktree> <météo> <fiche-statique-générée>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, devices } = require('playwright-core');

const [worktree, weather, staticPage] = process.argv.slice(2);
const home = fs.readFileSync(path.join(worktree,'web/index.html'));
const full = fs.readFileSync(path.join(weather,'forecast.json'));
const index = fs.readFileSync(path.join(weather,'home-index.json'));
const spot = fs.readFileSync(staticPage);
const counter = fs.readFileSync(path.join(worktree,'tests/fixtures/goatcounter-count.js'),'utf8');
const clock = new Date(Date.parse(JSON.parse(full).meta.generated)+60000);
let delayIndex = false;
const server = http.createServer((request,response)=>{
  const route = new URL(request.url,'http://localhost').pathname;
  const reply = (type,body) => response.writeHead(200,{'Content-Type':type}).end(body);
  if(route==='/') return reply('text/html; charset=utf-8',home);
  if(route==='/spots/les-cavaliers/') return reply('text/html; charset=utf-8',spot);
  if(route==='/data/forecast.json') return reply('application/json',full);
  if(route==='/data/home-index.json') return setTimeout(()=>reply('application/json',index),delayIndex?2500:0);
  response.writeHead(404).end();
});

async function trial(browser,base,type){
  const context=await browser.newContext({...devices['iPhone 15 Pro'],serviceWorkers:'block'});
  const sent=[];
  let scripts=0;
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===base) return route.continue();
    if(url.hostname==='gc.zgo.at'&&url.pathname==='/count.js'){
      scripts++;
      return route.fulfill({contentType:'text/javascript',body:'window.goatcounter.allow_local=true;\n'+counter});
    }
    if(url.hostname==='houlalah.goatcounter.com'&&url.pathname==='/count'){
      sent.push({path:url.searchParams.get('p'),event:url.searchParams.get('e'),query:url.searchParams.get('q')});
      return route.fulfill({status:204});
    }
    return route.abort();
  });
  if(type==='opposition') await context.addInitScript(()=>localStorage.setItem('skipgc','t'));
  const page=await context.newPage();
  await page.clock.setFixedTime(clock);
  delayIndex=type==='statique';
  const seen=expected=>sent.filter(e=>e.path===expected);
  try{
    await page.goto(base+'/?utm_source=insta&prive=ignore',{waitUntil:'domcontentloaded'});
    await page.locator('#hmQ').fill('Anglet');
    const row=page.locator('#hoBody .ho-it').filter({hasText:'Les Cavaliers'}).first();
    await row.waitFor();
    if(type==='statique'){
      await row.click();
      await page.waitForURL('**/spots/les-cavaliers/');
      await page.waitForFunction(()=>window.goatcounter?.count);
      await new Promise(resolve=>setTimeout(resolve,300));
      assert.equal(seen('/spots/les-cavaliers/').length,1);
      assert.equal(seen('/?spot=les-cavaliers').length,0);
      assert.equal(seen('ev/prevision').length,1);
    }else{
      await page.waitForFunction(()=>!!HOME.weather);
      if(type==='opposition-en-cours'){
        await page.waitForFunction(()=>window.goatcounter?.count);
        await new Promise(resolve=>setTimeout(resolve,200));
        await page.evaluate(()=>localStorage.setItem('skipgc','t'));
      }
      await row.click();
      await page.locator('#hoGo').click();
      await page.locator('.pv-id h1').filter({hasText:'Les Cavaliers'}).waitFor();
      await new Promise(resolve=>setTimeout(resolve,300));
      if(type==='opposition'){
        assert.equal(scripts,0);
        assert.deepEqual(sent,[]);
      }else if(type==='opposition-en-cours'){
        assert.equal(seen('/?spot=les-cavaliers').length,0);
        assert.equal(seen('ev/prevision').length,0);
      }else{
        assert.equal(seen('ev/recherche/choix').length,1);
        assert.equal(seen('/?spot=les-cavaliers').length,1);
        assert.equal(seen('ev/prevision').length,1);
        assert.equal(seen('/')[0].query,'?utm_source=insta');
      }
    }
    assert(!JSON.stringify(sent).includes('ignore'));
    console.log('OK Analytics',type,sent.map(e=>e.path).join(', '));
  }finally{ await context.close(); }
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch();
  try{
    for(const mode of ['premier-détail','statique','opposition','opposition-en-cours']) await trial(browser,base,mode);
  }finally{ await browser.close(); server.close(); }
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
