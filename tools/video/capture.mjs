// Бейне-шолуға арналған экран кадрлары: платформаны headless Edge-те сценарий бойынша өтіп,
// әр кадрды PNG ретінде және курсор баратын элементтердің координаттарын shots.json-ға сақтайды.
// Іске қосу: node tools/video/capture.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const OUT = path.join(HERE, 'build', 'shots');
fs.mkdirSync(OUT, { recursive: true });
const CW = 1600, CH = 900, DPR = 1.2;          // CSS пиксель -> 1920x1080 кадр (браузер масштабы 120 %)
const PARAMS = { role: 'montaj', preset: 'jaz_kun', level: 'orta', team: 'merdiger' };

const HELPERS = `window.V = (function () {
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function $(s) { return typeof s === 'string' ? document.querySelector(s) : s; }
  function rect(s) {
    var e = $(s); if (!e) return null;
    var b = e.getBoundingClientRect();
    return [b.left, b.top + window.scrollY, b.width, b.height];
  }
  async function imgs() {
    document.querySelectorAll('img[loading=lazy]').forEach(function (i) { i.loading = 'eager'; });
    await Promise.all([].slice.call(document.images).map(function (i) {
      return i.complete ? 0 : new Promise(function (r) { i.onload = i.onerror = r; setTimeout(r, 5000); });
    }));
    await wait(150);
  }
  function set(sel, v) { var e = $(sel); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }
  var ctx = { role: 'montaj', season: 'jaz', weather: 'ashyq', time: 'kun', team: 'merdiger', level: 'orta', mode: 'oqu' };
  function step() {
    var h = document.querySelector('.m-panel h2'); if (!h) return null;
    return DATA.world.missions.dcv.steps.filter(function (s) { return s.title === h.textContent && App.World.match(s.when, ctx); })[0] || null;
  }
  function need(v) { return v === true || (v && typeof v === 'object' && App.World.match(v, ctx)); }
  function okBtn() {
    var st = step();
    return [].slice.call(document.querySelectorAll('.choice:not([disabled])')).filter(function (b) { return st.opts[+b.getAttribute('data-i')].ok; })[0];
  }
  function pickRight(only) {
    var st = step();
    [].slice.call(document.querySelectorAll('.ppe-item[data-id]')).forEach(function (b) {
      var it = st.items.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
      var want = need(it.need) && (!only || only.indexOf(it.id) !== -1);
      var on = b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true';
      if (want !== on) b.click();
    });
  }
  function isHaz(s) {
    var v = s.hazard;
    if (v === true || v === false || v == null) return !!v;
    if (Array.isArray(v)) return v.some(function (w) { return App.World.match(w, ctx); });
    return App.World.match(v, ctx);
  }
  async function mark(id, haz) {
    $('.spot[data-id="' + id + '"]').click(); await wait(120);
    $(haz ? '#mH' : '#mN').click(); await wait(120);
  }
  async function markAll() {
    var st = step();
    for (var i = 0; i < st.spots.length; i++) {
      var s = st.spots[i];
      if (!App.World.match(s.when, ctx) || !$('.spot[data-id="' + s.id + '"]')) continue;
      await mark(s.id, isHaz(s));
    }
  }
  async function advance() {
    var go = $('#go');
    if (go) { go.click(); await wait(400); return 'go'; }
    if ($('.choice:not([disabled])')) { okBtn().click(); await wait(400); return 'choice'; }
    if ($('#check')) { pickRight(); $('#check').click(); await wait(400); return 'pick'; }
    if ($('#done')) { await markAll(); $('#done').click(); await wait(200); if ($('#done')) $('#done').click(); await wait(400); return 'inspect'; }
    return null;
  }
  function dump() {
    var h = document.querySelector('.m-panel h2, #view h1, #view h2');
    return location.hash + ' | ' + (h ? h.textContent : '') + ' | ' + [].slice.call(document.querySelectorAll('#view button, #view a.btn')).slice(0, 14).map(function (b) {
      return (b.id || b.className.split(' ').slice(0, 2).join('.')) + ':' + b.textContent.trim().slice(0, 24);
    }).join(' ; ');
  }
  return { wait: wait, $: $, rect: rect, imgs: imgs, set: set, step: step, okBtn: okBtn, pickRight: pickRight, mark: mark, markAll: markAll, advance: advance, dump: dump, ctx: ctx };
})(); true`;

const { server, base } = await serve(ROOT);
const b = await launch(CW, CH);
const { send, evaluate } = b;
const shots = [];
let mobile = false;

async function metrics(w, h, dpr, isMobile) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: !!isMobile });
  if (isMobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  mobile = !!isMobile;
}
async function go(hash) {
  await evaluate(`location.hash = ${JSON.stringify(hash)}; true`);
  await sleep(450);
  await evaluate('V.imgs()');
}
async function js(expr) { return evaluate(`(async function () { ${expr} })()`); }
async function dump(tag) { console.log('  ' + tag + ' :: ' + await evaluate('V.dump()')); }

// targets: { key: selector }  ->  кадрдағы пиксельдер [x, y, w, h]
async function shot(name, targets = {}, opts = {}) {
  await evaluate('V.imgs()');
  if (opts.scrollTo) await js(`var e = V.$(${JSON.stringify(opts.scrollTo)}); if (e) e.scrollIntoView({ block: '${opts.block || 'center'}' }); await V.wait(250);`);
  else if (!opts.keepScroll) await js('window.scrollTo(0, 0); await V.wait(120);');
  const dpr = mobile ? 2 : DPR;
  const info = await js(`return { sy: window.scrollY, dh: document.documentElement.scrollHeight, hh: (document.querySelector('header.top') || { offsetHeight: 0 }).offsetHeight,
    t: Object.fromEntries(Object.entries(${JSON.stringify(targets)}).map(function (kv) { return [kv[0], V.rect(kv[1])]; })) };`);
  let png, h, sy = info.sy;
  if (opts.full) {
    await js("document.body.classList.add('cap-full'); await V.wait(60);");
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: mobile ? 390 : CW, height: info.dh, scale: 1 } });
    await js("document.body.classList.remove('cap-full');");
    png = r.result.data; h = Math.round(info.dh * dpr); sy = 0;
  } else {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    png = r.result.data; h = Math.round((mobile ? 844 : CH) * dpr);
  }
  const file = name + '.png';
  fs.writeFileSync(path.join(OUT, file), Buffer.from(png, 'base64'));
  const t = {};
  for (const [k, v] of Object.entries(info.t)) {
    if (!v) { console.log('  ! no target', name, k); continue; }
    t[k] = [v[0] * dpr, (v[1] - sy) * dpr, v[2] * dpr, v[3] * dpr].map(n => Math.round(n));
  }
  shots.push({ name, file, w: Math.round((mobile ? 390 : CW) * dpr), h, full: !!opts.full, header: Math.round(info.hh * dpr), t });
  console.log('shot', name, opts.full ? `(full ${h}px)` : '');
}

try {
  await metrics(CW, CH, DPR, false);
  await send('Page.navigate', { url: base + '/index.html#/home' });
  await sleep(1200);
  await evaluate("localStorage.clear(); true");
  await send('Page.navigate', { url: base + '/index.html?v=' + Date.now() + '#/home' });
  await sleep(1500);
  await evaluate(HELPERS);
  // Толық бетті түсіргенде бекітілген элементтер (AMAN түймесі) бет соңына ауып кетпеуі үшін
  await js("var st = document.createElement('style'); st.textContent = 'body.cap-full .aman { display: none !important; } #toasts { display: none !important; } .flash-inner, .flash-inner * { transition: none !important; } #view *, #view *::before, #view *::after, .aman * { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; transition-delay: 0s !important; } *, *::before, *::after { caret-color: transparent !important; }'; document.head.appendChild(st);");
  await evaluate('V.imgs()');

  // 1. Басты бет
  await shot('home', { hero: '.hero2', sects: '.sects', world: 'header.top a[href="#/world"]', dirs: '.hero2-dirs' }, { full: true });

  // 2. Әлем: карта -> Екібастұз -> параметрлер
  await go('#/world');
  await shot('world', { zone: '.map-zone[data-zone=ekibastuz] .dot', map: '.w-map' });
  await js("V.$('.map-zone[data-zone=ekibastuz]').dispatchEvent(new MouseEvent('click', { bubbles: true })); await V.wait(300);");
  await shot('world_zone', { card: '.camp[data-camp=dcv]', role: '[data-param=role]', preset: '#preset', level: '[data-param=level]', params: '.w-params', side: '#wSide' });
  await js("V.set('[data-param=role]', 'montaj'); await V.wait(80); V.set('#preset', 'jaz_kun'); await V.wait(80); V.set('[data-param=level]', 'orta'); await V.wait(150);");
  await shot('world_level', { level: '[data-param=level]', more: '.param-more summary', params: '.w-params' });
  await js("V.$('.param-more summary').click(); await V.wait(200);");
  await shot('world_more', { team: '[data-param=team]', params: '.w-params' });
  await js("V.set('[data-param=team]', 'merdiger'); await V.wait(200);");
  await shot('world_team', { team: '[data-param=team]', start: '#wSide a.btn.primary', side: '#wSide' });

  // 3. Миссия
  await js("V.$('#wSide a.btn.primary').click(); await V.wait(600);");
  await evaluate('V.imgs()');
  await dump('brief');
  await shot('brief', { go: '#go', scene: '.m-scene', panel: '.m-panel' });
  await js("V.$('#go').click(); await V.wait(400);");
  await dump('docs');
  await shot('docs', { a: '.ppe-item[data-id=naryad]', b: '.ppe-item[data-id=nusqama]', c: '.ppe-item[data-id=merdiger]', grid: '.ppe-grid' }, { scrollTo: '.m-panel', block: 'start' });
  await js("V.pickRight(['naryad', 'nusqama', 'merdiger']); await V.wait(200);");
  await shot('docs_marked', { a: '.ppe-item[data-id=naryad]', b: '.ppe-item[data-id=nusqama]', c: '.ppe-item[data-id=merdiger]', check: '#check' }, { scrollTo: '.m-panel', block: 'start' });
  await js("V.pickRight(); V.$('#check').click(); await V.wait(400);");
  await js("V.$('#go').click(); await V.wait(400);");
  await dump('kit');
  await js("V.pickRight(); await V.wait(200);");
  await shot('kit', { grid: '.ppe-grid', check: '#check' }, { scrollTo: '.m-panel', block: 'start' });
  await js("V.$('#check').click(); await V.wait(400); V.$('#go').click(); await V.wait(400);");
  await dump('arrive');
  await shot('arrive', { say: '.say', play: '.say-play' });
  await js("await V.advance(); await V.advance();");
  await dump('contractor');
  await shot('contractor', { say: '.say', play: '.say-play', choices: '.choices' });
  await js("await V.advance(); await V.advance();");
  await dump('inspect');
  await evaluate('V.imgs()');
  await shot('inspect', { tr: '.spot[data-id=transheya]', mb: '.spot[data-id=minbar]', qq: '.spot[data-id=qalqan]', scene: '.m-scene', panel: '.m-panel' });
  await js("V.$('.spot[data-id=transheya]').click(); await V.wait(150);");
  await shot('insp_t', { mh: '#mH', det: '#det', tr: '.spot[data-id=transheya]' });
  await js("V.$('#mH').click(); await V.wait(150); V.$('.spot[data-id=minbar]').click(); await V.wait(150);");
  await shot('insp_m', { mh: '#mH', det: '#det', mb: '.spot[data-id=minbar]' });
  await js("V.$('#mH').click(); await V.wait(150); V.$('.spot[data-id=qalqan]').click(); await V.wait(150);");
  await shot('insp_q', { mh: '#mH', det: '#det', qq: '.spot[data-id=qalqan]' });
  await js("V.$('#mH').click(); await V.wait(150);");
  await shot('insp_marked', { done: '#done', objs: '#objs', cnt: '#cHaz' });
  await js("await V.markAll(); V.$('#done').click(); await V.wait(200); if (V.$('#done')) V.$('#done').click(); await V.wait(400);");
  await dump('inspect result');
  await shot('insp_res', { go: '#go', panel: '.m-panel' });
  await js("V.$('#go').click(); await V.wait(400);");
  for (let i = 0; i < 6; i++) {
    const t = await evaluate("(V.step() || {}).id || ''");
    if (t === 'pressure') break;
    await evaluate('V.advance()');
  }
  await dump('pressure');
  await js("V.okBtn().classList.add('__ok'); return true;");
  await shot('pressure', { say: '.say', play: '.say-play', ok: '.choice.__ok', choices: '.choices' });
  await js("V.$('.choice.__ok').click(); await V.wait(400);");
  await shot('pressure_fb', { effect: '#fb .effect', rule: '#fb .rule', picked: '.choice.picked', go: '#fb #go' }, { scrollTo: '#fb .effect', block: 'end' });
  await js("V.$('#go').click(); await V.wait(400);");
  for (let i = 0; i < 8; i++) {
    const t = await evaluate("(V.step() || {}).id || ''");
    if (t === 'switch') break;
    await evaluate('V.advance()');
  }
  await dump('switch');
  await js("V.okBtn().classList.add('__ok'); return true;");
  await shot('switch', { say: '.say', ok: '.choice.__ok', choices: '.choices' });
  await js("V.$('.choice.__ok').click(); await V.wait(400);");
  await shot('switch_fb', { effect: '#fb .effect', rule: '#fb .rule' }, { scrollTo: '#fb .effect', block: 'end' });
  for (let i = 0; i < 14; i++) { const r = await evaluate('V.advance()'); if (!r) break; }
  await sleep(500);
  await dump('debrief');
  await shot('debrief', { ring: '.result-ring', card: '[data-card="0"]', risk: '.risk-list', skills: '.m-panel' }, { full: true });

  // 4. Бақылау: карточка
  await js("V.$('[data-card=\"0\"]').click(); await V.wait(500);");
  await dump('card');
  await shot('card_form', { save: '#save', form: '#view .card' });
  await js("V.$('#save').click(); await V.wait(500);");
  await dump('journal');
  await shot('journal', { first: '#view .card' });

  // 5. Академия: алдымен алты сценарий автоматты түрде дұрыс өтіледі (сертификат шарты), кадрға түспейді
  for (const id of await evaluate('DATA.scenarios.map(function (s) { return s.id; })')) {
    console.log('  scenario', id);
    await go('#/scenario/' + id);
    await js(`V.$('#go') && V.$('#go').click(); await V.wait(250);
      var sc = DATA.scenarios.filter(function (s) { return s.id === ${JSON.stringify(id)}; })[0];
      for (var n = 0; n < 20; n++) {
        var sit = V.$('.situation'); var ch = document.querySelectorAll('.choice:not([disabled])');
        if (!sit || !ch.length) break;
        var st = Object.keys(sc.steps).map(function (k) { return sc.steps[k]; }).filter(function (x) { return x.text === sit.textContent; })[0];
        var btn = [].slice.call(ch).filter(function (b) { return st.choices[+b.getAttribute('data-i')].ok; })[0];
        btn.click(); await V.wait(200);
        var nx = V.$('#next'); if (!nx) break; nx.click(); await V.wait(250);
      }`);
  }
  console.log('  scenarios done:', await evaluate('App.scenariosDone()'));
  await go('#/academy');
  await dump('academy');
  await shot('academy', { grid: '#view .grid' });
  await go('#/quiz');
  await js("V.$('#go').click(); await V.wait(400);");
  await js("V.$('.choice[data-i=\"0\"]').classList.add('__ok'); return true;");
  await shot('quiz_q', { ok: '.choice.__ok', q: '.q-text' });
  await js("V.$('.choice.__ok').click(); await V.wait(400);");
  await shot('quiz_fb', { fb: '#fb', ok: '.choice.picked' }, { scrollTo: '#fb', block: 'end' });
  await js("for (var n = 0; n < 12; n++) { var nx = V.$('#next'); if (!nx) break; nx.click(); await V.wait(250); var c = V.$('.choice[data-i=\"0\"]:not([disabled])'); if (!c) break; c.click(); await V.wait(250); }");
  await dump('quiz end');
  console.log('  quiz best:', await evaluate('App.state.quiz.best'));
  await go('#/glossary');
  await shot('glossary', { card: '#flip' });
  await js("V.$('#flip').click(); await V.wait(700);");
  await shot('glossary_flip', { card: '#flip' });

  // 6. Профиль
  await go('#/profile');
  await dump('profile');
  await shot('profile', { head: '#view h1' }, { full: true });
  await go('#/certificate');
  await js("var i = V.$('#nm'); if (i) { i.value = 'Демо қызметкер'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } await V.wait(300);");
  await dump('certificate');
  await shot('certificate', {}, { full: true });

  // 7. AMAN
  await go('#/home');
  await js("V.$('#amanFab').click(); await V.wait(400);");
  await shot('aman_open', { input: '#amanIn', panel: '.aman-panel', fab: '#amanFab' });
  await js("var i = V.$('#amanIn'); i.value = 'наряд-рұқсат'; V.$('#amanForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); await V.wait(500);");
  await shot('aman_ans', { log: '#amanLog', panel: '.aman-panel' });
  await js("V.$('#amanClose') && V.$('#amanClose').click(); await V.wait(200);");

  // 8. Телефон
  await metrics(390, 844, 2, true);
  await go('#/home');
  await sleep(300);
  await shot('phone_home', {});
  await go('#/world/dcv');
  await shot('phone_world', {});

  fs.writeFileSync(path.join(HERE, 'build', 'shots.json'), JSON.stringify(shots, null, 1));
  console.log('saved', shots.length, 'shots');
} finally {
  b.close(); server.close();
  setTimeout(() => process.exit(0), 900);
}
