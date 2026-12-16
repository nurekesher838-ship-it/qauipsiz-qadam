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
// 16.12.2026 — 7-нұсқа ескертулер бойынша жаңа сценарий: сәлемдесусіз; Әлем — алдымен мүмкіндіктер, содан кейін мысал;
// миссия басынан аяғына дейін емес, негізгі тапсырмалар; диалог үш қадаммен; қалған бөлімдер мәзір ретімен бір сөйлеммен.
// Уақыт диктор сөзіне байланады: until: 'сөз' — кадр осы сөзде аяқталады; at: { w: 'сөз' } — белгі/курсор осы сөзде.
const TOP = { r: [0, 0, 1920, 1080] };
const SCENES = [
  { ch: 'AMAN QADAM', voice: 'N01', pre: 0.45, post: 0.6, beats: [
    { intro: true, d: 1.4 },
    { shot: 'home', d: 'fill', cam: [{ r: [96, 40, 1728, 972] }, { k: 'sects', pad: 140, minW: 1920 }],
      hi: [{ k: 's1', at: { w: 'Әлем' }, to: { w: 'Академия' } }, { k: 's2', at: { w: 'Академия' }, to: { w: 'Бақылау' } },
           { k: 's3', at: { w: 'Бақылау' }, to: { w: '«Менің' } }, { k: 's4', at: { w: '«Менің' } }] }] },
  { ch: 'Әлем', voice: 'N02', beats: [
    { shot: 'world', until: 'басқа', cam: [TOP], hi: [{ k: 'map', at: { w: 'аймақты' }, to: { w: 'жұмыс' } }, { k: 'camps', at: { w: 'жұмыс' }, to: { w: 'мамандықты' } },
      { k: 'role', at: { w: 'мамандықты' }, to: { w: 'басқа' } }, { k: 'level', at: { w: 'қиындықты' }, to: { w: 'басқа' } }], cur: { k: 'more', at: -0.15, click: true } },
    { shot: 'world_more', d: 1.9, cam: [TOP], hi: [{ k: 'moreIn', at: 0.1 }], cur: { k: 'more', at: 1.7, click: true } },
    { shot: 'world', d: 'fill', cam: [TOP] }] },
  { ch: 'Әлем · мысал', voice: 'N03', beats: [
    { shot: 'world', until: 'деректер', cam: [TOP, { r: [0, 180, 1920, 1080] }], cur: { k: 'zone', at: { w: 'Павлодар' }, click: true } },
    { shot: 'world_zone', d: 0.9, cam: [{ r: [0, 180, 1920, 1080] }], cur: { k: 'card', at: 0.6, click: true }, hi: [{ k: 'card', at: 0.75 }] },
    { shot: 'world_sel', d: 'fill', cam: [{ r: [0, 180, 1920, 1080] }], hi: [{ k: 'params', at: { w: 'мамандық,' } }],
      cur: { k: 'params', at: { w: 'мамандық,' }, click: false }, cur2: [{ k: 'start', at: -0.35 }] }] },
  { ch: 'Миссия · дайындық', voice: 'N04', beats: [
    { shot: 'brief', until: 'Алдымен', cam: [{ r: 'full' }], hi: [{ k: 'dots', at: 0.3 }], cur: { k: 'go', at: -0.3, click: true } },
    { shot: 'docs', d: 0.7, cam: [{ k: 'grid', pad: 40 }] },
    { shot: 'docs_marked', until: 'ЖҚҚ-ны', cam: [{ k: 'grid', pad: 40 }], hi: [{ k: 'grid', at: 0.3 }], cur: { k: 'check', at: -0.3, click: true } },
    { shot: 'kit_marked', d: 'fill', cam: [{ k: 'grid', pad: 40 }], hi: [{ k: 'grid', at: 0.2 }], cur: { k: 'check', at: -0.4, click: true } }] },
  { ch: 'Миссия · нысанда', voice: 'N05', beats: [
    { shot: 'arrive', d: 'fill', cam: [{ r: 'full' }, { k: 'choices', pad: 160 }], hi: [{ k: 'ok', at: { w: 'дұрыс' } }], cur: { k: 'ok', at: { w: 'алдымен' }, click: true } }] },
  { ch: 'Қауіпті анықтау', voice: 'N06', beats: [
    { shot: 'inspect', until: 'траншеяны', cam: [{ r: 'full' }, { k: 'scene', pad: 30 }], cur: { k: 'tr', at: -0.2, click: true } },
    { shot: 'insp_t', until: 'мінбарды', cam: [{ r: 'full' }], hi: [{ k: 'det', at: 0.1 }], cur: { k: 'mb', at: -0.2, click: true } },
    { shot: 'insp_m', until: 'электр', cam: [{ r: 'full' }], hi: [{ k: 'det', at: 0.1 }], cur: { k: 'qq', at: -0.2, click: true } },
    { shot: 'insp_q', d: 1.3, cam: [{ r: 'full' }], hi: [{ k: 'det', at: 0.1 }], cur: { k: 'mh', at: 1.0, click: true } },
    { shot: 'insp_marked', d: 'fill', cam: [{ r: 'full' }, { k: 'scene', pad: 30 }], hi: [{ k: 'cnt', at: 0.2 }] }] },
  { ch: 'Шешім · диалог', voice: 'N07', beats: [
    { shot: 'pressure', d: 'fill', cam: [{ r: 'full' }, { k: 'say', pad: 220 }], hi: [{ k: 'sit', at: 0.2, to: { w: 'Асхат' } }, { k: 'say', at: { w: 'Асхат' } }, { k: 'choices', at: { w: 'Не' } }] }] },
  { ch: 'Шешім · диалог', voice: 'N08', beats: [
    { shot: 'pressure', d: 'fill', cam: [{ k: 'say', pad: 220 }], hi: [{ k: 'say', at: 0 }], cur: { k: 'play', at: { w: 'қосып,' }, click: true } }] },
  { ch: 'Шешім · диалог', voice: 'ASKHAT', pre: 0.15, post: 0.25, beats: [
    { shot: 'pressure', d: 'fill', cam: [{ k: 'say', pad: 220 }, { k: 'say', pad: 160 }], hi: [{ k: 'say', at: 0 }] }] },
  { ch: 'Шешім · QADAM EFFECT', voice: 'N09', post: 1.2, beats: [
    { shot: 'pressure', d: 1.3, cam: [{ k: 'say', pad: 220 }, { k: 'choices', pad: 160 }], hi: [{ k: 'ok', at: 0.2 }], cur: { k: 'ok', at: 1.0, click: true } },
    { shot: 'pressure_fb', d: 'fill', cam: [{ k: 'effect', pad: 120 }, { k: 'effect', pad: 70 }], hi: [{ k: 'effect', at: 0.3 }, { k: 'rule', at: { w: 'ережені' } }] }] },
  { ch: 'Қалған кезеңдер · қорытынды', voice: 'N10', pre: 1.2, post: 1.6, beats: [
    { shot: 'step_scaffold', d: 1.5, cam: [{ r: 'full' }], hi: [{ k: 'ok', at: 0.3 }], cur: { k: 'ok', at: 1.05, click: true } },
    { shot: 'step_lockout', d: 1.5, cam: [{ r: 'full' }], hi: [{ k: 'ok', at: 0.3 }], cur: { k: 'ok', at: 1.05, click: true } },
    { shot: 'step_fiber', until: 'қорытындыда', cam: [{ r: 'full' }], hi: [{ k: 'ok', at: 0.3 }], cur: { k: 'ok', at: 1.05, click: true } },
    { shot: 'debrief', until: 'шешімдер', cam: [{ k: 'top', pad: 60, minW: 1920 }, { k: 'skills', pad: 80, minW: 1920 }], hi: [{ k: 'skills', at: { w: 'құзыреттер' } }] },
    // сол бетпен камера құзыреттерден шешімдер журналына сырғиды (екі кадр бір-біріне қабаттаспайды)
    { shot: 'debrief', d: 'fill', noFade: true, cam: [{ k: 'skills', pad: 80, minW: 1920 }, { k: 'journal', pad: 30, minW: 1920 }], hi: [{ k: 'journal', at: 1.4 }] }] },
  { ch: 'Академия', voice: 'N11', beats: [
    { shot: 'academy', d: 1.0, cam: [{ r: 'full' }] },
    { shot: 'quiz_q', d: 1.0, cam: [{ r: 'full' }], cur: { k: 'ok', at: 0.75, click: true } },
    { shot: 'quiz_fb', d: 1.1, cam: [{ k: 'fb', pad: 200 }], hi: [{ k: 'fb', at: 0.1 }] },
    { shot: 'glossary_flip', d: 'fill', cam: [{ r: 'full' }] }] },
  { ch: 'Бақылау', voice: 'N12', beats: [
    { shot: 'journal', d: 'fill', cam: [{ r: 'full' }, { k: 'first', pad: 160, minW: 1920 }], hi: [{ k: 'first', at: 0.4 }] }] },
  { ch: 'Менің бейінім', voice: 'N13', beats: [
    { shot: 'profile', until: 'сертификат', cam: [{ r: [0, 0, 1920, 1080] }, { r: [0, 900, 1920, 1080] }] },
    { shot: 'certificate', d: 'fill', cam: [{ r: [0, 0, 1920, 1080] }, { r: [0, 300, 1920, 1080] }] }] },
  { ch: 'AMAN анықтамалығы', voice: 'N14', subLeft: true, beats: [
    { shot: 'aman_open', d: 1.2, cam: [{ r: 'full' }, { k: 'panel', pad: 60 }], cur: { k: 'input', at: 0.4, click: true }, type: { k: 'input', text: 'наряд-рұқсат', from: 0.45, to: 1.1 } },
    { shot: 'aman_ans', d: 'fill', cam: [{ k: 'panel', pad: 60 }], hi: [{ k: 'log', at: 0.2 }] }] },
  { ch: 'Телефонда да', voice: 'N15', beats: [{ phone: ['phone_home', 'phone_world'], d: 'fill' }] },
  { ch: '', voice: 'N16', pre: 0.2, post: 1.1, beats: [{ outro: true, d: 'fill' }] },
];

// ------------------------------------------------------------------ жүктеу
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + src)); i.src = src; }); }

window.ready = (async () => {
  const shots = await (await fetch(DIR + 'shots.json')).json();
  shots.forEach(s => { SHOTS[s.name] = s; });
  VO = await (await fetch(DIR + 'voice/durations.json')).json();
  ASKHAT = VO.dur.ASKHAT;
  await Promise.all(shots.map(async s => { IMG[s.name] = await loadImg(DIR + 'shots/' + s.file); }));
  IMG.hero = await loadImg('../../img/hero.jpg');
  build();
  return true;
})();

// ------------------------------------------------------------------ уақыт кестесі
let TL = [], TOTAL = 0, CUES = [], CURSOR = [];
function voiceDur(id) { return id === 'ASKHAT' ? ASKHAT : VO.dur[id]; }
// сөздің диктор жолындағы шамамен уақыты (мәтіндегі орнына пропорционал)
function wordTime(id, w) {
  const txt = voiceText(id); const i = txt.indexOf(w);
  if (i < 0) { console.warn('no word', id, w); return 0; }
  return voiceDur(id) * i / txt.length;
}
function voiceText(id) {
  if (id === 'ASKHAT') return 'Асхат: «Мінбар дайын тұр ғой. Мен шығып, кабельді қабырғадағы тесіктен өткізе салайын — бес минуттық жұмыс…»';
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
    const scene = { t0: t, ch: sc.ch, subLeft: !!sc.subLeft, beats: [], voice: sc.voice, v0: t + pre, v1: t + pre + vd };
    CUES.push({ t: scene.v0, src: 'tools/video/build/voice/' + sc.voice + '.wav', kind: sc.voice === 'ASKHAT' ? 'line' : 'voice' });
    // кадр ұзақтығы: сан, until (сөзде аяқталады) немесе 'fill' (тек соңғы кадр — сахнаның қалған уақыты)
    const W_AT = w => scene.v0 + wordTime(sc.voice, w);
    let bt = t;
    for (const b of sc.beats) {
      const d = b.d === 'fill' ? Math.max(1.2, t + dur - bt) : b.until ? Math.max(0.6, W_AT(b.until) - bt) : b.d;
      const rel = v => (v && typeof v === 'object' && v.w ? W_AT(v.w) - bt : v);
      b.hi = (b.hi || []).map(h => Object.assign({}, h, { at: rel(h.at), to: h.to == null ? undefined : rel(h.to) }));
      if (b.cur) b.cur = Object.assign({}, b.cur, { at: rel(b.cur.at) });
      if (b.cur2) b.cur2 = b.cur2.map(c => Object.assign({}, c, { at: rel(c.at) }));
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
    let u = clamp((t - beat.t0 - h.at) / 0.35);
    if (h.to != null) u = Math.min(u, clamp(1 - (t - beat.t0 - h.to) / 0.3));
    if (u <= 0) continue;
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
  if (!beat.intro) {   // соңғы кадр: мекенжайсыз, тек жоба туралы жол
    ctx.globalAlpha = o3(clamp((t - beat.t0 - 0.6) / 0.9)) * .9;
    ctx.font = `400 28px ${FONT}`; ctx.fillStyle = '#cfeefc';
    ctx.fillText('«Қазақтелеком» АҚ байқауына арналған оқу жобасы · мемлекеттік тілде', W / 2, 640);
  }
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
  const parts = text.match(/[^.!?]+[.!?]+»?|[^.!?]+$/g).map(s => s.trim()).filter(Boolean);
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

// Субтитр: команданың талабы бойынша фонсыз және бөлім атауынсыз, тек мәтін.
// Ақ әріп қара жиекпен және көлеңкемен — ашық та, күңгірт те экранда оқылады.
function drawLower(sc, t) {
  const text = subAt(sc, t);
  if (!text) return;
  ctx.save();
  ctx.font = `600 40px ${FONT}`;
  const lines = wrap(text, 1500);
  const lh = 54;
  const left = sc.subLeft;
  const x = left ? 80 : W / 2, y0 = H - 56 - lines.length * lh;
  ctx.textBaseline = 'top'; ctx.textAlign = left ? 'left' : 'center'; ctx.lineJoin = 'round';
  lines.forEach((l, i) => {
    const y = y0 + i * lh;
    ctx.shadowColor = 'rgba(0, 0, 0, .55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 2;
    ctx.strokeStyle = 'rgba(8, 18, 34, .95)'; ctx.lineWidth = 8; ctx.strokeText(l, x, y);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#fff'; ctx.fillText(l, x, y);
  });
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
  const fade = prev && !beat.noFade ? clamp((t - beat.t0) / XF) : 1;
  const draw = (b, tt, a) => { if (b.shot) drawShot(b, tt, a); else if (b.phone) { ctx.globalAlpha = a; drawPhone(b, tt); ctx.globalAlpha = 1; } else if (b.outro || b.intro) { ctx.globalAlpha = a; drawOutro(b, tt); ctx.globalAlpha = 1; } };
  if (fade < 1 && prev) draw(prev, prev.t1 - 0.001, 1);
  draw(beat, t, fade);
  const uiShot = !!beat.shot;
  if (uiShot) drawCursor(t, 1);
  if (!beat.outro && !beat.intro) drawLower(sc, t);
  // басы мен соңы
  if (t < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (t > TOTAL - 0.8) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - (TOTAL - 0.8)) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  return [];
};
