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
['scenarios', 'hazards', 'ppe', 'quiz', 'glossary', 'game', 'world', 'control'].forEach((n) => load('js/data/' + n + '.js'));
// миссиялар бөлек файлдарда: js/data/missions/<id>.js
const MISSION_FILES = ['dcv', 'ftth', 'auyl', 'g5', 'ai', 'kense'];
const preErrors = [];
MISSION_FILES.forEach((n) => { try { load('js/data/missions/' + n + '.js'); } catch (e) { preErrors.push('js/data/missions/' + n + '.js: ' + e.message); } });

const DATA = ctx.window.DATA;
const ICONS = ctx.window.ICONS;
const errors = preErrors.slice();
const err = (m) => errors.push(m);
let audioCount = 0;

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

/* ---------- QADAM WORLD: науқандар мен миссиялар ---------- */
const SKILLS = ['risk', 'decide', 'ppe', 'docs', 'team', 'general', 'height', 'well', 'electric', 'fiber', 'fire', 'aid'];
let combosChecked = 0;
{
  const W = DATA.world;
  const match = (when, c) => !when || Object.keys(when).every((k) => (Array.isArray(when[k]) ? when[k].includes(c[k]) : c[k] === when[k]));
  const isTrue = (v, c) => (v === true || v === false || v == null ? !!v : (Array.isArray(v) ? v.some((w) => match(w, c)) : match(v, c)));
  // {кілт} — аймаққа тәуелді сөз (миссияның words өрісі); ауыстырылмай қалса, мәтін бос деп есептеледі
  const fill = (t, c) => (c && c.words ? t.replace(/\{(\w+)\}/g, (m0, k) => (c.words[k] != null ? c.words[k] : m0)) : t);
  const text = (v, c) => {
    const t = fill(typeof v === 'string' ? v : (v || []).filter((x) => match(x.when, c)).map((x) => x.t)[0] || '', c);
    return /\{\w+\}/.test(t) ? '' : t;
  };
  const opts = (id) => W.params.find((p) => p.id === id).opts.map((o) => o.id);
  const fileOk = (f) => fs.existsSync(path.join(root, f));

  const campIds = new Set();
  W.campaigns.forEach((c) => {
    if (campIds.has(c.id)) err(`world.campaigns.${c.id}: қайталанған`);
    campIds.add(c.id);
    if (c.mission && !W.missions[c.mission]) err(`world.campaigns.${c.id}: миссия жоқ (${c.mission})`);
    c.topics.forEach((t) => { if (!SKILLS.includes(t)) err(`world.campaigns.${c.id}: белгісіз құзырет (${t})`); });
    if (!fileOk(c.img)) err(`world.campaigns.${c.id}: сурет жоқ (${c.img})`);
  });
  W.map.zones.forEach((z) => z.camps.forEach((id) => { if (!campIds.has(id)) err(`world.map.${z.id}: белгісіз науқан (${id})`); }));
  W.params.forEach((p) => { if (!ICONS[p.icon]) err(`world.params.${p.id}: белгіше жоқ (${p.icon})`); });
  Object.keys(W.weatherBySeason).forEach((sn) => W.weatherBySeason[sn].forEach((w) => { if (!opts('weather').includes(w)) err(`world.weatherBySeason.${sn}: белгісіз ауа райы (${w})`); }));
  if (!fileOk('img/hero.jpg')) err('img/hero.jpg: басты беттің суреті жоқ');

  Object.keys(W.missions).forEach((mid) => {
    const m = W.missions[mid];
    const where = (s) => `world.missions.${mid}.${s.id}`;
    const ids = new Set();
    m.skills.forEach((k) => { if (!SKILLS.includes(k)) err(`world.missions.${mid}: белгісіз құзырет (${k})`); });
    m.roles.forEach((r) => { if (!opts('role').includes(r)) err(`world.missions.${mid}: белгісіз мамандық (${r})`); });
    ['done', 'postponed', 'unsafe'].forEach((k) => { if (!m.endings[k]) err(`world.missions.${mid}: аяқталу мәтіні жоқ (${k})`); });
    const VARIANTS = ['night', 'winter', 'rain', 'fog', 'wind'];
    Object.keys(m.scenes).forEach((sc) => {
      const v = m.scenes[sc];
      if (!v || !/\.jpg$/.test(v.src || '')) { err(`world.missions.${mid}.scenes.${sc}: src жоқ`); return; }
      if (!fileOk(v.src)) err(`world.missions.${mid}.scenes.${sc}: сурет жоқ (${v.src})`);
      (v.variants || []).forEach((k) => {
        if (!VARIANTS.includes(k)) err(`world.missions.${mid}.scenes.${sc}: белгісіз нұсқа (${k})`);
        const f = v.src.replace(/\.jpg$/, '-' + k + '.jpg');
        if (!fileOk(f)) err(`world.missions.${mid}.scenes.${sc}: сурет жоқ (${f})`);
      });
    });
    if (!m.scenes.home) err(`world.missions.${mid}: «home» көрінісі жоқ`);
    // Аймақтық нұсқалар: облыс картада бар және осы миссияның науқанын көрсетеді, суреттері орнында
    Object.keys(m.regions || {}).forEach((rid) => {
      const R = m.regions[rid];
      const z = W.map.zones.find((x) => x.id === rid);
      const camp = W.campaigns.find((x) => x.mission === mid);
      if (!z) err(`world.missions.${mid}.regions.${rid}: картада мұндай облыс жоқ`);
      else if (!camp || !z.camps.includes(camp.id)) err(`world.missions.${mid}.regions.${rid}: облыста бұл науқан жоқ`);
      if (!R.name || !R.place) err(`world.missions.${mid}.regions.${rid}: атауы немесе орны жоқ`);
      if (R.card && !fileOk(R.card)) err(`world.missions.${mid}.regions.${rid}: карточка суреті жоқ (${R.card})`);
      Object.keys(R.scenes || {}).forEach((sc) => {
        const v = R.scenes[sc];
        if (!m.scenes[sc]) err(`world.missions.${mid}.regions.${rid}.scenes.${sc}: миссияда мұндай көрініс жоқ`);
        if (!fileOk(v.src)) err(`world.missions.${mid}.regions.${rid}.scenes.${sc}: сурет жоқ (${v.src})`);
        (v.variants || []).forEach((k) => {
          const f = v.src.replace(/\.jpg$/, '-' + k + '.jpg');
          if (!fileOk(f)) err(`world.missions.${mid}.regions.${rid}.scenes.${sc}: сурет жоқ (${f})`);
        });
      });
    });
    ['inspect', 'pressure'].forEach((k) => { if (!m.steps.some((x) => x.id === k)) err(`world.missions.${mid}: «${k}» қадамы жоқ (демо-бағытқа қажет)`); });

    let prev = 0;
    // Миссияда дыбыс бар болса, әр реплика мен оның әр нұсқасы дыбысталуы керек
    const voiced = m.steps.some((s) => s.audio || (Array.isArray(s.say) && s.say.some((v) => v.audio)));
    m.steps.forEach((s) => {
      if (ids.has(s.id)) err(`${where(s)}: қайталанған қадам`);
      if (voiced && s.say) {
        if (Array.isArray(s.say)) s.say.forEach((v, i) => { if (!v.audio && !s.audio) err(`${where(s)}: реплика нұсқасы дыбысталмаған (${i})`); });
        else if (!s.audio) err(`${where(s)}: реплика дыбысталмаған`);
      }
      [s.audio].concat(Array.isArray(s.say) ? s.say.map((v) => v.audio) : []).filter(Boolean).forEach((f) => {
        if (!/^audio\/.+\.mp3$/.test(f) || !fileOk(f)) err(`${where(s)}: дыбыс файлы жоқ (${f})`);
        audioCount += 1;
      });
      ids.add(s.id);
      if (!(s.stage >= 1 && s.stage <= 6)) err(`${where(s)}: кезең 1–6 аралығында болуы тиіс`);
      if (s.stage < prev) err(`${where(s)}: кезеңдер реті бұзылған`);
      prev = s.stage;
      if (!m.scenes[s.scene]) err(`${where(s)}: көрініс жоқ (${s.scene})`);
      if (!s.title) err(`${where(s)}: атауы жоқ`);
      if (s.type !== 'info' && !SKILLS.includes(s.skill)) err(`${where(s)}: белгісіз құзырет (${s.skill})`);
      if (s.type === 'choice') {
        if (!s.rule || !s.ask) err(`${where(s)}: ереже немесе сұрақ жоқ`);
        if (s.opts.filter((o) => o.ok && !o.when).length !== 1) err(`${where(s)}: дәл бір қауіпсіз шешім болуы тиіс`);
        if (s.opts.length < 3) err(`${where(s)}: кемінде 3 нұсқа қажет`);
        s.opts.forEach((o, i) => {
          if (!o.t || !o.r) err(`${where(s)}.opts[${i}]: мәтін немесе салдар жоқ`);
          if (o.back && (o.ok || o.half)) err(`${where(s)}.opts[${i}]: қауіпсіз шешімге «back» қойылмайды`);
          if (o.end && !m.endings[o.end]) err(`${where(s)}.opts[${i}]: белгісіз аяқталу (${o.end})`);
        });
      } else if (s.type === 'pick') {
        const seen = new Set();
        s.items.forEach((it) => {
          if (seen.has(it.id)) err(`${where(s)}.${it.id}: қайталанған`);
          seen.add(it.id);
          if (!ICONS[it.ic]) err(`${where(s)}.${it.id}: белгіше жоқ (${it.ic})`);
          if (!it.t || !it.why) err(`${where(s)}.${it.id}: мәтін жоқ`);
        });
      } else if (s.type === 'inspect') {
        const seen = new Set();
        s.spots.forEach((p) => {
          if (seen.has(p.id)) err(`${where(s)}.${p.id}: қайталанған`);
          seen.add(p.id);
          if (p.x - p.r < 0 || p.x + p.r > 100 || p.y < 3 || p.y > 97) err(`${where(s)}.${p.id}: нүкте суреттен шығып тұр`);
          if (!p.name || !p.look || !p.why) err(`${where(s)}.${p.id}: мәтін жоқ`);
          if (p.hazard && (!p.card || !p.fix)) err(`${where(s)}.${p.id}: карточка мәтіні немесе шара жоқ`);
        });
        // нүктелер бір-бірін толық жаппауы тиіс (3:2 суретте)
        s.spots.forEach((a, i) => s.spots.slice(i + 1).forEach((b) => {
          const d = Math.hypot(a.x - b.x, (a.y - b.y) * 2 / 3);
          if (d < Math.min(a.r, b.r)) err(`${where(s)}: «${a.id}» мен «${b.id}» нүктелері қабаттасып тұр`);
        }));
      } else if (s.type !== 'info') err(`${where(s)}: белгісіз қадам түрі (${s.type})`);
    });

    /* Параметрлердің барлық рұқсат етілген тіркесі: әр кезеңде қадам бар ма, мәтіндер бос емес пе */
    const regions = [''].concat(Object.keys(m.regions || {}));
    regions.forEach((region) => m.roles.forEach((role) => opts('season').forEach((season) => W.weatherBySeason[season].forEach((weather) =>
      opts('time').forEach((time) => opts('team').forEach((team) => opts('level').forEach((level) => {
        const R = region ? m.regions[region] : null;
        const c = { role, season, weather, time, team, level, mode: 'oqu', region: region || undefined,
          words: Object.assign({}, m.words || {}, (R && R.words) || {}) };
        const tag = `world.missions.${mid} [${region ? region + '/' : ''}${role}/${season}/${weather}/${time}/${team}/${level}]`;
        combosChecked += 1;
        const steps = m.steps.filter((s) => match(s.when, c));
        for (let st = 1; st <= 6; st++) if (!steps.some((s) => s.stage === st)) err(`${tag}: ${st}-кезеңде қадам жоқ`);
        steps.forEach((s) => {
          if (s.type === 'info' && !text(s.text, c)) err(`${tag}.${s.id}: мәтін бос`);
          if (s.type === 'choice') {
            const vis = s.opts.filter((o) => match(o.when, c));
            if (vis.length < 3) err(`${tag}.${s.id}: нұсқа аз`);
            vis.forEach((o) => { if (!text(o.t, c) || !text(o.r, c)) err(`${tag}.${s.id}: нұсқаның мәтіні бос`); });
            if (s.who && !text(s.say, c)) err(`${tag}.${s.id}: диалог мәтіні бос`);
          }
          if (s.type === 'pick') {
            const vis = s.items.filter((it) => match(it.when, c));
            if (!vis.some((it) => isTrue(it.need, c))) err(`${tag}.${s.id}: қажетті зат жоқ`);
            if (!text(s.prompt, c)) err(`${tag}.${s.id}: тапсырма мәтіні бос`);
          }
          if (s.type === 'inspect') {
            const vis = s.spots.filter((p) => match(p.when, c));
            const hz = vis.filter((p) => isTrue(p.hazard, c)).length;
            if (hz < 3) err(`${tag}.${s.id}: қауіп тым аз (${hz})`);
            if (vis.length - hz < 1) err(`${tag}.${s.id}: қалыпты нысан жоқ`);
            vis.forEach((p) => { if (!text(p.look, c) || !text(p.why, c)) err(`${tag}.${s.id}.${p.id}: мәтін бос`); });
          }
        });
      })))))));
  });

  /* CONTROL */
  DATA.control.checklists.forEach((l) => {
    if (!ICONS[l.icon]) err(`control.checklists.${l.id}: белгіше жоқ (${l.icon})`);
    if (l.items.length < 4) err(`control.checklists.${l.id}: тармақ аз`);
  });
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
console.log(`Науқан: ${DATA.world.campaigns.length}, миссия: ${Object.keys(DATA.world.missions).length}, тексерілген шарт тіркесі: ${combosChecked}, дыбысталған реплика: ${audioCount}`);
console.log(`Көрініс: ${DATA.hazards.length}, ЖҚҚ тапсырмасы: ${DATA.ppe.tasks.length}, тест сұрағы: ${DATA.quiz.length}, термин: ${DATA.glossary.length}`);
if (errors.length) {
  console.log(`\nҚАТЕЛЕР (${errors.length}):`);
  errors.forEach((e) => console.log(' - ' + e));
  process.exit(1);
}
console.log('Барлық тексеру сәтті өтті.');
