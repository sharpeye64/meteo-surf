// Exporte chaque modèle du kit en PNG à sa taille réelle, dans design/instagram/export/.
// 1. Depuis la racine du dépôt : python -m http.server 8767 --bind 127.0.0.1
// 2. Puis : node design/instagram/export.mjs   (Chrome installé ; CHROME=chemin pour un autre emplacement)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'export'), BASE = 'http://127.0.0.1:8767/design/instagram/kit.html';
const IDS = [['photo', 1350], ['mot', 1350], ['portrait', 1350], ['produit', 1350], ['c1', 1350], ['c2', 1350], ['c3', 1350], ['c4', 1350], ['c5', 1350], ['story-cote', 1920], ['story-quiz', 1920], ['reel', 1920]];
mkdirSync(OUT, { recursive: true });
const port = 9336, chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, '--hide-scrollbars', `--user-data-dir=${join(tmpdir(), 'houlalah-kit')}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws; for (let k = 0; k < 40 && !ws; k++) { await sleep(250); try { const t = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = t.find(x => x.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {} }
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
for (const [name, h] of IDS) {
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: h, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `${BASE}?only=${name}` }); await sleep(2500);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, `houlalah-${name}.png`), Buffer.from(r.result.data, 'base64')); console.log(`houlalah-${name}.png`);
}
ws.close(); chrome.kill();
