// Шағын CDP көмекшісі: репозиторийді жергілікті серверде ашып, headless Edge-ті басқарады.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe']
  .find(p => fs.existsSync(p));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.json': 'application/json', '.mp4': 'video/mp4', '.webp': 'image/webp' };

export async function serve(root) {
  const server = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

export async function launch(w, h) {
  // Edge жаңартудан кейін қайта іске қосылмаса, headless режимде бірден жабылады — онда Chrome қолданылады
  const browsers = [EDGE].concat(['C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(f => fs.existsSync(f)));
  let edge, wsUrl;
  for (const exe of browsers) {
    const profile = path.join(process.env.TEMP || '.', 'aman-video-' + path.basename(exe, '.exe') + '-' + process.pid);
    edge = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
      '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows', '--disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion', `--window-size=${w},${h}`, '--force-device-scale-factor=1', 'about:blank'],
      { stdio: ['ignore', 'ignore', 'pipe'] });
    wsUrl = await new Promise((resolve) => {
      let buf = '';
      edge.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) resolve(m[1]); });
      edge.on('exit', () => resolve(null));
      setTimeout(() => resolve(null), 15000);
    });
    if (wsUrl) break;
    try { edge.kill(); } catch { }
    console.log('  браузер іске қосылмады:', exe);
  }
  if (!wsUrl) throw new Error('No headless browser started');
  const port = new URL(wsUrl).port;
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    // Беттегі confirm/alert терезесі скриптті тоқтатып қоймауы үшін
    if (m.method === 'Page.javascriptDialogOpening') {
      console.log('  dialog:', m.params.type, (m.params.message || '').slice(0, 80));
      ws.send(JSON.stringify({ id: ++id, method: 'Page.handleJavaScriptDialog', params: { accept: true } }));
    }
  });
  const send =(method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  async function evaluate(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.error) throw new Error(JSON.stringify(r.error));
    if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 900));
    return r.result?.result?.value;
  }
  await send('Page.enable');
  await send('Runtime.enable');
  function close() {
    try { ws.close(); } catch { }
    edge.kill();
    setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch { } }, 800);
  }
  return { send, evaluate, close };
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
