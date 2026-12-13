/* Мазмұнды тексеру: node tools/validate.js
   Сценарийлердегі өтулерді, тест сұрақтарын, ЖҚҚ тапсырмаларын және сыртқы сілтемелердің жоқтығын тексереді. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const ctx = { window: {}, console };
ctx.window.DATA = {};
ctx.DATA = ctx.window.DATA;
vm.createContext(ctx);

const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
load('js/icons.js');
['scenarios', 'hazards', 'ppe', 'quiz', 'glossary', 'game'].forEach((n) => load('js/data/' + n + '.js'));

const DATA = ctx.window.DATA;
const ICONS = ctx.window.ICONS;
const errors = [];
const err = (m) => errors.push(m);

/* ---------- Сценарийлер ---------- */
DATA.scenarios.forEach((sc) => {
  const ids = Object.keys(sc.steps);
  if (!sc.steps[sc.start]) err(`${sc.id}: бастапқы қадам жоқ (${sc.start})`);
  if (!ICONS[sc.icon]) err(`${sc.id}: белгіше жоқ (${sc.icon})`);
  const reach = new Set();
  const walk = (id) => {
    if (id === 'end' || reach.has(id)) return;
    reach.add(id);
    const s = sc.steps[id];
    if (!s) { err(`${sc.id}: жоқ қадамға өту (${id})`); return; }
    s.choices.forEach((c) => { if (!c.fatal) walk(c.next); });
  };
  walk(sc.start);
  ids.forEach((id) => { if (!reach.has(id)) err(`${sc.id}.${id}: қадамға жету мүмкін емес`); });

  ids.forEach((id) => {
    const s = sc.steps[id];
    if (!s.text || !s.rule) err(`${sc.id}.${id}: мәтін немесе ереже жоқ`);
    const ok = s.choices.filter((c) => c.ok);
    if (ok.length !== 1) err(`${sc.id}.${id}: дұрыс нұсқа саны ${ok.length} (1 болуы керек)`);
    if (s.choices.length < 2 || s.choices.length > 4) err(`${sc.id}.${id}: нұсқа саны ${s.choices.length}`);
    s.choices.forEach((c, i) => {
      if (!c.t || !c.r) err(`${sc.id}.${id}[${i}]: мәтін немесе салдары жоқ`);
      if (c.fatal) { if (c.next) err(`${sc.id}.${id}[${i}]: fatal нұсқада next болмауы керек`); return; }
      if (!c.next) err(`${sc.id}.${id}[${i}]: next жоқ`);
      if (c.ok && c.d) err(`${sc.id}.${id}[${i}]: дұрыс нұсқада айыппұл бар`);
      if (!c.ok && !(c.d < 0)) err(`${sc.id}.${id}[${i}]: қате нұсқада айыппұл жоқ`);
    });
  });

  // негізгі (қатесіз) жолдың ұзындығы len мәніне тең болуы керек
  let n = 0, cur = sc.start;
  while (cur !== 'end' && n < 50) { n += 1; cur = sc.steps[cur].choices.find((c) => c.ok).next; }
  if (n !== sc.len) err(`${sc.id}: len=${sc.len}, ал қатесіз жол ${n} қадам`);
});

/* ---------- Қауіпті тап ---------- */
DATA.hazards.forEach((h) => {
  if (!ICONS[h.icon]) err(`hazards.${h.id}: белгіше жоқ`);
  h.spots.forEach((a, i) => {
    if (a.x - a.r < 0 || a.x + a.r > 800 || a.y - a.r < 0 || a.y + a.r > 500) err(`hazards.${h.id}[${i}]: нүкте суреттен шығып тұр`);
    h.spots.forEach((b, j) => {
      if (j <= i) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < a.r + b.r) err(`hazards.${h.id}: ${i} және ${j} нүктелері қабаттасады (${d.toFixed(0)} < ${a.r + b.r})`);
    });
  });
});

/* ---------- ЖҚҚ ---------- */
DATA.ppe.tasks.forEach((t) => {
  Object.keys(t.need).concat(Object.keys(t.extra)).forEach((id) => {
    if (!DATA.ppe.items[id]) err(`ppe.${t.id}: белгісіз құрал (${id})`);
  });
  Object.keys(t.need).forEach((id) => { if (t.extra[id]) err(`ppe.${t.id}: ${id} әрі қажет, әрі артық`); });
});
Object.keys(DATA.ppe.items).forEach((id) => {
  if (!ICONS[DATA.ppe.items[id].icon]) err(`ppe.items.${id}: белгіше жоқ`);
});

/* ---------- Тест ---------- */
const seenQ = new Set();
DATA.quiz.forEach((q, i) => {
  if (!DATA.quizTopics[q.t]) err(`quiz[${i}]: белгісіз тақырып (${q.t})`);
  if (q.a.length !== 4) err(`quiz[${i}]: жауап саны ${q.a.length}`);
  if (new Set(q.a).size !== q.a.length) err(`quiz[${i}]: қайталанатын жауап бар`);
  if (!q.e) err(`quiz[${i}]: түсіндірме жоқ`);
  if (seenQ.has(q.q)) err(`quiz[${i}]: сұрақ қайталанған`);
  seenQ.add(q.q);
});

/* ---------- Сөздік ---------- */
const seenT = new Set();
DATA.glossary.forEach((g, i) => {
  if (!DATA.glossaryCats[g.c]) err(`glossary[${i}]: белгісіз санат (${g.c})`);
  if (!g.kk || !g.ru || !g.d) err(`glossary[${i}]: толық емес`);
  if (seenT.has(g.kk)) err(`glossary[${i}]: термин қайталанған (${g.kk})`);
  seenT.add(g.kk);
});

/* ---------- Ойын: Қауіпсіз алаң ---------- */
{
  const G = DATA.game;
  const tools = new Set(G.tools.map((t) => t.id));
  const stations = new Set(G.stations.map((s) => s.id));
  G.tools.forEach((t) => {
    if (!ICONS[t.icon]) err(`game.tools.${t.id}: белгіше жоқ`);
    if (!G.hazards.some((h) => h.tool === t.id)) err(`game.tools.${t.id}: бұл құрал ешбір қауіпке керек емес`);
  });
  G.stations.forEach((s) => {
    if (!G.hazards.some((h) => h.st === s.id)) err(`game.stations.${s.id}: қауіп жоқ`);
    if (s.x < 5 || s.x > 95 || s.y < 10 || s.y > 85) err(`game.stations.${s.id}: орны суреттен шығып тұр`);
  });
  const seenH = new Set();
  G.hazards.forEach((h) => {
    if (!tools.has(h.tool)) err(`game.hazards.${h.id}: белгісіз құрал (${h.tool})`);
    if (!stations.has(h.st)) err(`game.hazards.${h.id}: белгісіз нүкте (${h.st})`);
    if (!ICONS[h.ic]) err(`game.hazards.${h.id}: белгіше жоқ (${h.ic})`);
    if (!h.label || !h.rule) err(`game.hazards.${h.id}: мәтін жоқ`);
    if (seenH.has(h.id)) err(`game.hazards.${h.id}: қайталанған`);
    seenH.add(h.id);
  });
  if (G.hazards.filter((h) => h.lvl === 1).length < 4) err('game: 1-деңгейде қауіп тым аз');
}

/* ---------- Сыртқы сілтемелер (өнім офлайн жұмыс істеуі тиіс) ---------- */
const checkFile = (p) => {
  if (!/\.(html|css|js|svg)$/.test(p)) return;
  const text = fs.readFileSync(p, 'utf8').replace(/http:\/\/www\.w3\.org\/[^"' ]+/g, '');
  const m = text.match(/(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"')]*/i);
  if (m) err(`${path.relative(root, p)}: сыртқы сілтеме табылды (${m[0]})`);
};
const scan = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) scan(p); else checkFile(p);
});
// тек өнімнің өз файлдары тексеріледі
['index.html', 'favicon.svg'].forEach((f) => checkFile(path.join(root, f)));
['css', 'js'].forEach((d) => scan(path.join(root, d)));

console.log(`Сценарий: ${DATA.scenarios.length}, қадам: ${DATA.scenarios.reduce((a, s) => a + Object.keys(s.steps).length, 0)}`);
console.log(`Ойын: ${DATA.game.hazards.length} жағдай, ${DATA.game.tools.length} құрал`);
console.log(`Көрініс: ${DATA.hazards.length}, ЖҚҚ тапсырмасы: ${DATA.ppe.tasks.length}, тест сұрағы: ${DATA.quiz.length}, термин: ${DATA.glossary.length}`);
if (errors.length) {
  console.log(`\nҚАТЕЛЕР (${errors.length}):`);
  errors.forEach((e) => console.log(' - ' + e));
  process.exit(1);
}
console.log('Барлық тексеру сәтті өтті.');
