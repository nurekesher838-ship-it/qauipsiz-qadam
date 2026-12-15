'use strict';
// AMAN QADAM — екі минуттық бейне-шолу, 1920x1080 @ 30 fps.
// Платформаның нақты экран кадрлары (capture.mjs) үстіне камера қозғалысы, курсор, белгілеу,
// бөлім атауы мен субтитр салынады. Диктор мәтіні мен уақыты — narration.py (durations.json).

const W = 1920, H = 1080, FPS = 30;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const FONT = '"Segoe UI", "Segoe UI Variable", Arial, sans-serif';
const BRAND = '#005BAA', SKY = '#009EDB', AMBER = '#FFB020';

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const o3 = t => 1 - Math.pow(1 - t, 3);

let SHOTS = {}, IMG = {}, VO = null, ASKHAT = 10.4;
const DIR = 'build/';

// ------------------------------------------------------------------ сценарий
// Әр сахна: бөлім атауы, диктор жолы (voice), кадрлар тізбегі (beats).
// beat: shot — кадр аты; d — ұзақтығы (сек) немесе 'fill'; cam — [бастапқы, соңғы] фокус;
// cur — курсор: { k: нысан, at: басу уақыты (beat ішінде), click }; hi — белгіленетін нысандар.
const SCENES = [
  { ch: 'AMAN QADAM', voice: 'N01', pre: 0.7, post: 0.5, beats: [
    { shot: 'home', d: 'fill', cam: [{ r: [0, 0, 1920, 1080] }, { r: [96, 40, 1728, 972] }], hi: [{ k: 'dirs', at: 6.2 }] }] },
  { ch: 'Төрт бөлім', voice: 'N02', post: 0.4, beats: [
    { shot: 'home', d: 'fill', cam: [{ r: [96, 40, 1728, 972] }, { k: 'sects', pad: 120, minW: 1920 }], hi: [{ k: 'sects', at: 1.6 }] }] },
  { ch: 'Әлем', voice: 'N03', post: 0.3, beats: [
    { shot: 'world', d: 2.6, cam: [{ r: 'full' }, { k: 'map', pad: 60 }], cur: { k: 'zone', at: 2.2, click: true } },
    { shot: 'world_zone', d: 3.4, cam: [{ k: 'map', pad: 60 }, { r: 'full' }], hi: [{ k: 'card', at: 0.5 }], cur: { k: 'level', at: 3.0, click: true } },
    { shot: 'world_level', d: 'fill', cam: [{ r: 'full' }, { k: 'params', pad: 140 }], hi: [{ k: 'level', at: 0.1 }] }] },
  { ch: 'Әлем', voice: 'N04', post: 0.3, beats: [
    { shot: 'world_level', d: 1.1, cam: [{ k: 'params', pad: 140 }], cur: { k: 'more', at: 0.9, click: true } },
    { shot: 'world_more', d: 1.6, cam: [{ k: 'params', pad: 140 }], cur: { k: 'team', at: 1.3, click: true } },
    { shot: 'world_team', d: 'fill', cam: [{ k: 'params', pad: 140 }, { r: 'full' }], hi: [{ k: 'team', at: 0.1 }], cur: { k: 'start', at: -0.25, click: true } }] },
  { ch: 'Миссия · Деректер орталығы алқабы', voice: 'N05', post: 0.3, beats: [
    { shot: 'brief', d: 1.4, cam: [{ r: 'full' }], cur: { k: 'go', at: 1.15, click: true } },
    { shot: 'docs', d: 1.9, cam: [{ k: 'grid', pad: 40 }], cur: { k: 'a', at: 0.7, click: true }, cur2: [{ k: 'b', at: 1.15 }, { k: 'c', at: 1.65 }] },
    { shot: 'docs_marked', d: 1.2, cam: [{ k: 'grid', pad: 40 }], hi: [{ k: 'a', at: 0 }, { k: 'b', at: 0 }, { k: 'c', at: 0 }] },
    { shot: 'kit', d: 1.6, cam: [{ k: 'grid', pad: 40 }, { k: 'grid', pad: 80 }] },
    { shot: 'contractor', d: 'fill', cam: [{ r: 'full' }, { k: 'say', pad: 260 }], hi: [{ k: 'say', at: 0.4 }] }] },
  { ch: 'Қауіпті анықтау', voice: 'N06', post: 0.3, beats: [
    { shot: 'inspect', d: 1.4, cam: [{ r: 'full' }, { k: 'scene', pad: 30 }], cur: { k: 'tr', at: 1.15, click: true } },
    { shot: 'insp_t', d: 1.9, cam: [{ r: 'full' }], hi: [{ k: 'det', at: 0.1 }], cur: { k: 'mh', at: 1.6, click: true } },
    { shot: 'insp_m', d: 1.7, cam: [{ r: 'full' }], hi: [{ k: 'mb', at: 0 }], cur: { k: 'mh', at: 1.4, click: true } },
    { shot: 'insp_q', d: 1.7, cam: [{ r: 'full' }], hi: [{ k: 'qq', at: 0 }], cur: { k: 'mh', at: 1.4, click: true } },
    { shot: 'insp_marked', d: 'fill', cam: [{ r: 'full' }, { k: 'objs', pad: 200 }], hi: [{ k: 'cnt', at: 0.2 }] }] },
  { ch: 'Шешім · QADAM EFFECT', voice: 'ASKHAT', pre: 0.2, post: 0.3, beats: [
    { shot: 'pressure', d: 'fill', cam: [{ r: 'full' }, { k: 'say', pad: 220 }], cur: { k: 'play', at: 0.55, click: true }, hi: [{ k: 'say', at: 0.7 }] }] },
  { ch: 'Шешім · QADAM EFFECT', voice: 'N07', post: 0.4, beats: [
    { shot: 'pressure', d: 1.5, cam: [{ k: 'say', pad: 220 }, { k: 'choices', pad: 160 }], cur: { k: 'ok', at: 1.25, click: true } },
    { shot: 'pressure_fb', d: 'fill', cam: [{ k: 'effect', pad: 120 }, { k: 'effect', pad: 70 }], hi: [{ k: 'effect', at: 0.4 }, { k: 'rule', at: 2.2 }] }] },
  { ch: 'Электр қауіпсіздігі', voice: 'N08', post: 0.3, beats: [
    { shot: 'switch', d: 2.6, cam: [{ r: 'full' }, { k: 'choices', pad: 200 }], hi: [{ k: 'say', at: 0.2 }], cur: { k: 'ok', at: 2.3, click: true } },
    { shot: 'switch_fb', d: 'fill', cam: [{ k: 'effect', pad: 110 }], hi: [{ k: 'rule', at: 0.6 }] }] },
  { ch: 'Ауысым қорытындысы · Бақылау', voice: 'N09', post: 0.3, beats: [
    { shot: 'debrief', d: 3.4, cam: [{ r: [0, 0, 1920, 1080] }, { k: 'risk', pad: 200, minW: 1920 }], hi: [{ k: 'ring', at: 0.3 }], cur: { k: 'card', at: 3.1, click: true } },
    { shot: 'card_form', d: 2.4, cam: [{ r: 'full' }], cur: { k: 'save', at: 2.1, click: true } },
    { shot: 'journal', d: 'fill', cam: [{ r: 'full' }], hi: [{ k: 'first', at: 0.2 }] }] },
  { ch: 'Академия', voice: 'N10', post: 0.3, beats: [
    { shot: 'academy', d: 1.4, cam: [{ r: 'full' }] },
    { shot: 'quiz_q', d: 1.6, cam: [{ r: 'full' }], cur: { k: 'ok', at: 1.3, click: true } },
    { shot: 'quiz_fb', d: 1.8, cam: [{ k: 'fb', pad: 200 }], hi: [{ k: 'fb', at: 0.2 }] },
    { shot: 'glossary', d: 0.9, cam: [{ r: 'full' }], cur: { k: 'card', at: 0.7, click: true } },
    { shot: 'glossary_flip', d: 'fill', cam: [{ r: 'full' }] }] },
  { ch: 'Профиль', voice: 'N11', post: 0.3, beats: [
    { shot: 'profile', d: 3.4, cam: [{ r: [0, 0, 1920, 1080] }, { r: [0, 900, 1920, 1080] }] },
    { shot: 'certificate', d: 'fill', cam: [{ r: [0, 0, 1920, 1080] }, { r: [0, 420, 1920, 1080] }] }] },
  { ch: 'AMAN анықтамалығы', voice: 'N12', post: 0.3, subLeft: true, beats: [
    { shot: 'aman_open', d: 1.5, cam: [{ r: 'full' }, { k: 'panel', pad: 60 }], cur: { k: 'input', at: 0.6, click: true }, type: { k: 'input', text: 'наряд-рұқсат', from: 0.7, to: 1.4 } },
    { shot: 'aman_ans', d: 'fill', cam: [{ k: 'panel', pad: 60 }], hi: [{ k: 'log', at: 0.3 }] }] },
  { ch: 'Телефонда да', voice: 'N13', post: 0.4, beats: [{ phone: ['phone_home', 'phone_world'], d: 'fill' }] },
  { ch: '', voice: 'N14', pre: 0.2, post: 1.4, beats: [{ outro: true, d: 'fill' }] },
];

// ------------------------------------------------------------------ жүктеу
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + src)); i.src = src; }); }

window.ready = (async () => {
  const shots = await (await fetch(DIR + 'shots.json')).json();
  shots.forEach(s => { SHOTS[s.name] = s; });
  VO = await (await fetch(DIR + 'voice/durations.json')).json();
  ASKHAT = await new Promise(r => { const a = new Audio('../../audio/dcv/03.mp3'); a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(10.4); });
  await Promise.all(shots.map(async s => { IMG[s.name] = await loadImg(DIR + 'shots/' + s.file); }));
  IMG.hero = await loadImg('../../img/hero.jpg');
  build();
  return true;
})();

// ------------------------------------------------------------------ уақыт кестесі
let TL = [], TOTAL = 0, CUES = [], CURSOR = [];
function voiceDur(id) { return id === 'ASKHAT' ? ASKHAT : VO.dur[id]; }
function voiceText(id) {
  if (id === 'ASKHAT') return 'Асхат: «Мінбар дайын тұр ғой. Мен шығып, кабельді қабырғадағы тесіктен өткізе салайын — бес минуттық жұмыс. Қоршауын іздеп жүрсек, күн батады.»';
  return VO.text[id];
}

function focusRect(shot, f) {
  const s = SHOTS[shot];
  if (!f || f.r === 'full') return [0, 0, s.w, Math.min(s.h, 1080)];
  let r;
  if (f.r) r = f.r.slice();
  else {
    const t = s.t[f.k];
    if (!t) { console.warn('no focus', shot, f.k); return [0, 0, s.w, 1080]; }
    const p = f.pad || 0;
    r = [t[0] - p, t[1] - p, t[2] + 2 * p, t[3] + 2 * p];
  }
  // 16:9 пропорциясына келтіріп, кадр шегінде ұстау
  let [x, y, w, h] = r;
  if (f.minW) { const nw = Math.max(w, f.minW); x -= (nw - w) / 2; w = nw; }
  const cx = x + w / 2, cy = y + h / 2;
  if (w / h > 16 / 9) h = w * 9 / 16; else w = h * 16 / 9;
  w = Math.min(w, s.w); h = w * 9 / 16;
  x = clamp(cx - w / 2, 0, s.w - w); y = clamp(cy - h / 2, 0, Math.max(0, s.h - h));
  return [x, y, w, h];
}

function build() {
  let t = 0;
  TL = []; CUES = []; CURSOR = [];
  for (const sc of SCENES) {
    const vd = voiceDur(sc.voice);
    const pre = sc.pre == null ? 0.25 : sc.pre;
    const dur = pre + vd + (sc.post || 0.3);
    const fixed = sc.beats.reduce((a, b) => a + (b.d === 'fill' ? 0 : b.d), 0);
    const fills = sc.beats.filter(b => b.d === 'fill').length;
    const fillD = Math.max(1.2, (dur - fixed) / Math.max(1, fills));
    const scene = { t0: t, ch: sc.ch, subLeft: !!sc.subLeft, beats: [], voice: sc.voice, v0: t + pre, v1: t + pre + vd };
    CUES.push({ t: scene.v0, src: sc.voice === 'ASKHAT' ? 'audio/dcv/03.mp3' : 'tools/video/build/voice/' + sc.voice + '.wav', kind: sc.voice === 'ASKHAT' ? 'line' : 'voice' });
    let bt = t;
    for (const b of sc.beats) {
      const d = b.d === 'fill' ? fillD : b.d;
      const beat = Object.assign({}, b, { t0: bt, t1: bt + d });
      if (b.shot) {
        beat.c0 = focusRect(b.shot, b.cam[0]);
        beat.c1 = focusRect(b.shot, b.cam[1] || b.cam[0]);
      }
      scene.beats.push(beat);
      // курсор кілт-нүктелері (экран координатасында)
      const clicks = [];
      if (b.cur) clicks.push(Object.assign({}, b.cur));
      (b.cur2 || []).forEach(c => clicks.push(Object.assign({ click: true }, c)));
      for (const c of clicks) {
        const at = c.at < 0 ? d + c.at : c.at;
        const ta = bt + at;
        const tr = SHOTS[b.shot].t[c.k];
        if (!tr) { console.warn('no cursor target', b.shot, c.k); continue; }
        const p = toScreen(beat, ta, tr[0] + tr[2] / 2, tr[1] + tr[3] / 2);
        CURSOR.push({ t: ta, x: p[0], y: p[1], click: c.click !== false });
        if (c.click !== false) CUES.push({ t: ta, src: 'click', kind: 'click' });
      }
      bt += d;
    }
    scene.t1 = bt;
    t = Math.max(bt, t + dur);
    scene.t1 = t;
    scene.beats[scene.beats.length - 1].t1 = t;
    TL.push(scene);
  }
  TOTAL = t;
  window.TOTAL_FRAMES = Math.ceil(TOTAL * FPS);
  window.CUES = CUES;
}

function camAt(beat, t) {
  const u = io(clamp((t - beat.t0) / Math.max(0.01, beat.t1 - beat.t0)));
  return beat.c0.map((v, i) => lerp(v, beat.c1[i], u));
}
function toScreen(beat, t, x, y) {
  const c = camAt(beat, t); const s = W / c[2];
  return [(x - c[0]) * s, (y - c[1]) * s];
}

// ------------------------------------------------------------------ сызу
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawShot(beat, t, alpha) {
  const s = SHOTS[beat.shot], img = IMG[beat.shot];
  const c = camAt(beat, t); const k = W / c[2];
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(img, c[0], c[1], c[2], c[3], 0, 0, W, H);
  // ұзын бетте жоғарғы мәзір орнында қалады (нақты беттегідей)
  if (s.full && c[1] > 2 && Math.abs(c[2] - W) < 2 && s.header) ctx.drawImage(img, 0, 0, s.w, s.header, 0, 0, W, s.header * k);
  // белгілеу
  for (const h of beat.hi || []) {
    const tr = s.t[h.k]; if (!tr) continue;
    const u = clamp((t - beat.t0 - h.at) / 0.35); if (u <= 0) continue;
    const e = o3(u), pad = 10 + (1 - e) * 26;
    const x = (tr[0] - c[0]) * k - pad, y = (tr[1] - c[1]) * k - pad, w = tr[2] * k + pad * 2, hh = tr[3] * k + pad * 2;
    ctx.save(); ctx.globalAlpha = alpha * e;
    ctx.shadowColor = 'rgba(255,176,32,.65)'; ctx.shadowBlur = 22;
    ctx.lineWidth = 5; ctx.strokeStyle = AMBER; rr(x, y, w, hh, 16); ctx.stroke();
    ctx.restore();
  }
  // мәтін теру (AMAN)
  if (beat.type) {
    const tr = s.t[beat.type.k];
    const u = clamp((t - beat.t0 - beat.type.from) / (beat.type.to - beat.type.from));
    if (tr && u > 0) {
      const txt = beat.type.text.slice(0, Math.round(beat.type.text.length * u));
      const x = (tr[0] - c[0]) * k, y = (tr[1] - c[1]) * k, w = tr[2] * k, hh = tr[3] * k;
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 6, y + 6, w - 12, hh - 12);
      ctx.fillStyle = '#16233a'; ctx.font = `${Math.round(hh * 0.42)}px ${FONT}`; ctx.textBaseline = 'middle';
      ctx.fillText(txt, x + 16, y + hh / 2);
    }
  }
  ctx.restore();
}

function drawPhone(beat, t) {
  bg(t);
  const names = beat.phone;
  const ph = 860, pw = Math.round(ph * 390 / 844);
  names.forEach((n, i) => {
    const u = o3(clamp((t - beat.t0 - i * 0.35) / 0.8));
    const x = W / 2 + (i - (names.length - 1) / 2) * (pw + 120) - pw / 2;
    const y = (H - ph) / 2 + (1 - u) * 80 - 20 + Math.sin((t + i) * 1.2) * 4;
    ctx.save(); ctx.globalAlpha = u;
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 24;
    ctx.fillStyle = '#0d1522'; rr(x - 16, y - 16, pw + 32, ph + 32, 62); ctx.fill();
    ctx.shadowColor = 'transparent';
    const sb = 46;   // телефонның күй жолағы
    ctx.save(); rr(x, y, pw, ph, 48); ctx.clip();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, pw, ph);
    ctx.drawImage(IMG[n], 0, 0, IMG[n].width, IMG[n].height * (ph - sb) / ph, x, y + sb, pw, ph - sb);
    ctx.fillStyle = '#16233a'; ctx.font = `600 20px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillText('9:41', x + 34, y + 25);
    ctx.fillRect(x + pw - 62, y + 19, 26, 12); ctx.restore();
    ctx.fillStyle = '#0d1522'; rr(x + pw / 2 - 56, y + 12, 112, 26, 13); ctx.fill();
    ctx.restore();
  });
}

function bg(t) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0f2442'); g.addColorStop(.55, BRAND); g.addColorStop(1, SKY);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = .16; ctx.drawImage(IMG.hero, 0, 0, W, H); ctx.restore();
}

function drawOutro(beat, t) {
  bg(t);
  const u = o3(clamp((t - beat.t0) / 0.9));
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.globalAlpha = u;
  ctx.font = `800 132px ${FONT}`; ctx.fillText('AMAN QADAM', W / 2, 430 + (1 - u) * 30);
  ctx.font = `600 48px ${FONT}`; ctx.fillStyle = '#cfeefc'; ctx.fillText('Қауіпсіз байланыс әлемі', W / 2, 510);
  const u2 = o3(clamp((t - beat.t0 - 0.5) / 0.9)); ctx.globalAlpha = u2;
  ctx.font = `italic 600 58px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText('Бір қадам. Бір шешім. Бір өмір.', W / 2, 640);
  ctx.globalAlpha = o3(clamp((t - beat.t0 - 1.1) / 0.9)) * .9;
  ctx.font = `500 32px ${FONT}`; ctx.fillStyle = '#cfeefc';
  ctx.fillText('nurekesher838-ship-it.github.io/qauipsiz-qadam', W / 2, 760);
  ctx.font = `400 26px ${FONT}`;
  ctx.fillText('«Қазақтелеком» АҚ байқауына арналған оқу жобасы · мемлекеттік тілде', W / 2, 808);
  ctx.restore();
}

function cursorAt(t) {
  if (!CURSOR.length || t < CURSOR[0].t - 0.9) return null;
  let i = 0; while (i < CURSOR.length && CURSOR[i].t <= t) i++;
  const prev = CURSOR[i - 1], next = CURSOR[i];
  let x, y;
  if (!prev) { const u = io(clamp((t - (next.t - 0.9)) / 0.9)); x = lerp(W * .62, next.x, u); y = lerp(H * .9, next.y, u); }
  else if (!next || next.t - prev.t > 1.6 && t < next.t - 0.8) { x = prev.x; y = prev.y; }
  else { const st = Math.max(prev.t, next.t - 0.8); const u = io(clamp((t - st) / (next.t - st))); x = lerp(prev.x, next.x, u); y = lerp(prev.y, next.y, u); }
  const click = prev && prev.click ? t - prev.t : 99;
  return { x, y, click };
}

function drawCursor(t, alpha) {
  const c = cursorAt(t); if (!c) return;
  ctx.save(); ctx.globalAlpha = alpha;
  if (c.click < 0.5) {
    const u = c.click / 0.5;
    ctx.strokeStyle = `rgba(255,176,32,${1 - u})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(c.x, c.y, 14 + u * 34, 0, Math.PI * 2); ctx.stroke();
  }
  const s = c.click < 0.15 ? 0.88 : 1;
  ctx.translate(c.x, c.y); ctx.scale(1.5 * s, 1.5 * s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(5.5, 17); ctx.lineTo(9.5, 26); ctx.lineTo(13, 24.5); ctx.lineTo(9, 15.8); ctx.lineTo(16, 15.8); ctx.closePath();
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#111'; ctx.stroke();
  ctx.restore();
}

// субтитрді сөйлем бөліктеріне бөліп, ұзындығына қарай уақыт беру
function chunks(text) {
  const parts = text.match(/[^.!?»]+[.!?»]+|[^.!?»]+$/g).map(s => s.trim()).filter(Boolean);
  const out = [];
  for (const p of parts) {
    if (p.length <= 95) { out.push(p); continue; }
    const sub = p.split(/(?<=[,:—])\s+/); let cur = '';
    for (const s of sub) { if ((cur + ' ' + s).trim().length > 90 && cur) { out.push(cur.trim()); cur = s; } else cur = (cur + ' ' + s).trim(); }
    if (cur) out.push(cur);
  }
  return out;
}
const SUBCACHE = {};
function subAt(sc, t) {
  if (t < sc.v0 - 0.1 || t > sc.v1 + 0.25) return null;
  const list = SUBCACHE[sc.voice] || (SUBCACHE[sc.voice] = chunks(voiceText(sc.voice)));
  const total = list.reduce((a, s) => a + s.length, 0);
  let acc = 0; const u = clamp((t - sc.v0) / (sc.v1 - sc.v0)) * total;
  for (const s of list) { acc += s.length; if (u <= acc) return s; }
  return list[list.length - 1];
}

function wrap(text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > maxW && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  return lines;
}

function drawLower(sc, t) {
  const text = subAt(sc, t);
  const ch = sc.ch;
  if (!text && !ch) return;
  ctx.save();
  ctx.font = `600 38px ${FONT}`;
  const lines = text ? wrap(text, 1480) : [];
  const lh = 50, padX = 40, padY = 22;
  const wText = Math.max(...lines.map(l => ctx.measureText(l).width), 0);
  ctx.font = `800 22px ${FONT}`;
  const wCh = ch ? ctx.measureText(ch.toUpperCase()).width + 30 : 0;
  const bw = Math.max(wText, wCh) + padX * 2;
  const bh = padY * 2 + lines.length * lh + (ch ? 40 : 0);
  const x = sc.subLeft ? 60 : (W - bw) / 2, y = H - 48 - bh;
  ctx.fillStyle = 'rgba(10, 24, 46, .92)'; rr(x, y, bw, bh, 22); ctx.fill();
  ctx.fillStyle = BRAND; rr(x, y, 10, bh, 5); ctx.fill();
  let yy = y + padY;
  if (ch) {
    ctx.fillStyle = '#7fd4ff'; ctx.font = `800 22px ${FONT}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText(ch.toUpperCase(), x + padX, yy + 2); yy += 40;
  }
  ctx.fillStyle = '#fff'; ctx.font = `600 38px ${FONT}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  lines.forEach((l, i) => ctx.fillText(l, x + padX, yy + i * lh));
  ctx.restore();
}

const XF = 0.22;
window.renderFrame = function (f) {
  const t = f / FPS;
  ctx.fillStyle = '#0b1a30'; ctx.fillRect(0, 0, W, H);
  const sc = TL.find(s => t >= s.t0 && t < s.t1) || TL[TL.length - 1];
  const bi = sc.beats.findIndex(b => t >= b.t0 && t < b.t1);
  const beat = sc.beats[bi < 0 ? sc.beats.length - 1 : bi];
  // алдыңғы кадрмен жұмсақ ауысу
  const all = TL.flatMap(s => s.beats); const gi = all.indexOf(beat); const prev = all[gi - 1];
  const fade = prev ? clamp((t - beat.t0) / XF) : 1;
  const draw = (b, tt, a) => { if (b.shot) drawShot(b, tt, a); else if (b.phone) { ctx.globalAlpha = a; drawPhone(b, tt); ctx.globalAlpha = 1; } else if (b.outro) { ctx.globalAlpha = a; drawOutro(b, tt); ctx.globalAlpha = 1; } };
  if (fade < 1 && prev) draw(prev, prev.t1 - 0.001, 1);
  draw(beat, t, fade);
  const uiShot = !!beat.shot;
  if (uiShot) drawCursor(t, 1);
  if (!beat.outro) drawLower(sc, t);
  // басы мен соңы
  if (t < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (t > TOTAL - 0.8) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - (TOTAL - 0.8)) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return [];
};
