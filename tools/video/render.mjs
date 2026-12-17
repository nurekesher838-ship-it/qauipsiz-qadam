// compose.html сахнасын кадрма-кадр headless Edge-те салып, ffmpeg-ке береді.
// node tools/video/render.mjs stills <t1,t2,...>      -> build/stills/*.jpg (тексеруге)
// node tools/video/render.mjs video <ffmpeg.exe>        -> build/picture.mp4 (дыбыссыз) және build/cues.json
// node tools/video/render.mjs master <ffmpeg.exe>       -> build/picture_master.mp4: кадрлар PNG (шығынсыз), CRF 12, теледидар ауқымы
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serve, launch, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const BUILD = path.join(HERE, 'build');
const FPS = 30;
const [mode, arg] = process.argv.slice(2);

const { server, base } = await serve(ROOT);
const b = await launch(1920, 1080);
const { send, evaluate } = b;
try {
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: base + '/tools/video/compose.html' });
  for (let i = 0; i < 100; i++) { try { if (await evaluate('!!window.ready')) break; } catch { } await sleep(100); }
  await evaluate('window.ready');
  const total = await evaluate('window.TOTAL_FRAMES');
  console.log('frames', total, (total / FPS).toFixed(1) + ' s');
  fs.writeFileSync(path.join(BUILD, 'cues.json'), JSON.stringify({ total: total / FPS, cues: await evaluate('window.CUES') }, null, 1));
  const grab = async f => Buffer.from(await evaluate(`(function () { renderFrame(${f}); return document.getElementById('c').toDataURL('image/jpeg', 0.93).slice(23); })()`), 'base64');

  if (mode === 'stills') {
    const dir = path.join(BUILD, 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const s of arg.split(',')) {
      const f = Math.round(parseFloat(s) * FPS);
      fs.writeFileSync(path.join(dir, `t${String(s).padStart(6, '0')}.jpg`), await grab(f));
    }
  } else if (mode === 'video' || mode === 'master') {
    const hq = mode === 'master';
    const out = path.join(BUILD, hq ? 'picture_master.mp4' : 'picture.mp4');
    const enc = hq
      ? ['-c:v', 'png', '-i', '-', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt709',
         '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-profile:v', 'high']
      : ['-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p'];
    const ff = spawn(arg, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS)].concat(enc, ['-r', String(FPS), out]), { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    const grabPng = async f => Buffer.from(await evaluate(`(function () { renderFrame(${f}); return document.getElementById('c').toDataURL('image/png').slice(22); })()`), 'base64');
    for (let f = 0; f < total; f++) {
      const jpg = hq ? await grabPng(f) : await grab(f);
      if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 300 === 0) console.log(`frame ${f}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('done', out);
  }
} finally {
  b.close(); server.close();
  setTimeout(() => process.exit(0), 900);
}
