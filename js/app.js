/* AMAN QADAM — қолданбаның өзегі: күй, сақтау, бағыттау, құзыреттер, ортақ көмекшілер */
(function () {
  'use strict';

  /* Кілт алдыңғы нұсқадан («Қауіпсіз қадам») өзгерген жоқ: бұрынғы нәтижелер сол күйі оқылады */
  var KEY = 'qauipsiz-qadam-v1';
  var VERSION = 2;

  function defaults() {
    return {
      v: VERSION,
      name: '',
      theme: '',
      scenarios: {},   // id -> { best, plays }
      hazards: {},     // id -> { best, plays }
      ppe: {},         // id -> { best, plays }
      quiz: { best: 0, plays: 0 },
      quizStats: {},   // тақырып -> [дұрыс, барлығы]
      quizWrong: [],   // қате жауап берілген сұрақтардың мәтіні (қайталау үшін)
      game: { best: 0, plays: 0 },   // «Қауіпсіз алаң» ойыны
      kezek: { best: 0, plays: 0 },  // «Серверлік залдағы кезекшілік» ойыны
      kezek3d: { best: 0, plays: 0 }, // сол ойынның 3D нұсқасы
      missions: {},    // id -> { best, plays, outcome, skills: { құзырет: [алынды, мүмкін] } }
      attempts: [],    // талпыныстар тарихы
      cards: [],       // CONTROL: оқу карточкалары
      checks: {},      // CONTROL: чек-парақтар, id -> [белгіленген тармақтар]
      learned: [],     // сөздіктегі үйренген терминдер (kk)
      badges: [],
      board: []        // тест рейтингі: { name, score, time, date }
    };
  }

  function load() {
    var s = defaults();
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && typeof raw === 'object') {
        Object.keys(s).forEach(function (k) {
          if (raw[k] !== undefined && raw[k] !== null) s[k] = raw[k];
        });
      }
    } catch (e) { /* сақталған дерек бұзылса — таза күйден бастаймыз */ }
    s.v = VERSION;
    return s;
  }

  var App = window.App = {
    state: load(),
    routes: {},
    cleanups: [],
    ctx: {}          // бөлімдер арасында берілетін уақытша контекст (сақталмайды)
  };

  /* ---------- Көмекшілер ---------- */
  App.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  App.icon = function (name, cls) {
    return '<span class="ic ' + (cls || '') + '">' + (window.ICONS[name] || '') + '</span>';
  };

  App.shuffle = function (arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  App.fmtTime = function (sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  };

  App.today = function () {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
  };

  App.toast = function (html, kind) {
    var box = document.getElementById('toasts');
    var t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = html;
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 3600);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4100);
  };

  App.go = function (hash) { location.hash = hash; };

  App.onLeave = function (fn) { App.cleanups.push(fn); };

  /* Файлды құрылғыға сақтау (экспорт) */
  App.download = function (filename, text, type) {
    var blob = new Blob([text], { type: type || 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  };

  /* ---------- Құзыреттер ---------- */
  App.SKILLS = [
    { id: 'risk', name: 'Қауіпті анықтау' },
    { id: 'decide', name: 'Шешім қабылдау' },
    { id: 'ppe', name: 'ЖҚҚ таңдау' },
    { id: 'docs', name: 'Рұқсат пен құжат' },
    { id: 'team', name: 'Бригадамен жұмыс' },
    { id: 'general', name: 'Жалпы ережелер' },
    { id: 'height', name: 'Биіктіктегі жұмыс' },
    { id: 'well', name: 'Кабельдік құдық' },
    { id: 'electric', name: 'Электр қауіпсіздігі' },
    { id: 'fiber', name: 'Оптикалық талшық' },
    { id: 'fire', name: 'Өрт қауіпсіздігі' },
    { id: 'aid', name: 'Алғашқы көмек' }
  ];

  App.skillName = function (id) {
    for (var i = 0; i < App.SKILLS.length; i++) if (App.SKILLS[i].id === id) return App.SKILLS[i].name;
    return id;
  };

  function best(map, id) { return (map[id] && map[id].best) || 0; }
  function played(map, id) { return !!(map[id] && map[id].plays); }

  /* Әр құзырет бойынша нақты нәтижелерден есептелген пайыз.
     Дерек жоқ болса — null («дерек жоқ» деп көрсетіледі, 0% емес). */
  App.skillMap = function () {
    var s = App.state, acc = {};
    function add(skill, got, max) {
      if (!max) return;
      if (!acc[skill]) acc[skill] = [0, 0];
      acc[skill][0] += got; acc[skill][1] += max;
    }
    DATA.scenarios.forEach(function (x) { if (played(s.scenarios, x.id)) add(x.id, best(s.scenarios, x.id), 100); });
    DATA.hazards.forEach(function (x) { if (played(s.hazards, x.id)) add('risk', best(s.hazards, x.id), 100); });
    DATA.ppe.tasks.forEach(function (x) { if (played(s.ppe, x.id)) add('ppe', best(s.ppe, x.id), 100); });
    Object.keys(s.quizStats).forEach(function (t) {
      var q = s.quizStats[t];
      if (q && q[1]) add(t, q[0] / q[1] * 100, 100);
    });
    Object.keys(s.missions).forEach(function (id) {
      var m = s.missions[id];
      if (!m || !m.skills) return;
      Object.keys(m.skills).forEach(function (k) { add(k, m.skills[k][0], m.skills[k][1]); });
    });
    var out = {};
    App.SKILLS.forEach(function (k) {
      out[k.id] = acc[k.id] ? Math.round(acc[k.id][0] / acc[k.id][1] * 100) : null;
    });
    return out;
  };

  /* ---------- Ұпай мен деңгей ---------- */
  App.missionList = function () {
    return DATA.world.campaigns.filter(function (c) { return c.mission && DATA.world.missions[c.mission]; })
      .map(function (c) { return DATA.world.missions[c.mission]; });
  };

  App.points = function () {
    var s = App.state, p = 0;
    DATA.scenarios.forEach(function (x) { p += best(s.scenarios, x.id); });
    DATA.hazards.forEach(function (x) { p += best(s.hazards, x.id); });
    DATA.ppe.tasks.forEach(function (x) { p += best(s.ppe, x.id); });
    App.missionList().forEach(function (m) { p += best(s.missions, m.id); });
    p += (s.quiz.best || 0) * 10;
    p += s.learned.length * 2;
    p += Math.min(100, Math.floor((s.game.best || 0) / 40));
    return p;
  };

  App.maxPoints = function () {
    return DATA.scenarios.length * 100 + DATA.hazards.length * 100 + DATA.ppe.tasks.length * 100 +
      App.missionList().length * 100 + 100 + DATA.glossary.length * 2 + 100;
  };

  App.RANKS = [
    { min: 0, name: 'Жаңадан бастаушы' },
    { min: 300, name: 'Сақ маман' },
    { min: 700, name: 'Қауіпсіздік шебері' },
    { min: 1100, name: 'Қауіпсіздік сарапшысы' }
  ];

  App.rank = function () {
    var p = App.points(), r = App.RANKS[0], next = null;
    for (var i = 0; i < App.RANKS.length; i++) {
      if (p >= App.RANKS[i].min) { r = App.RANKS[i]; next = App.RANKS[i + 1] || null; }
    }
    return { name: r.name, min: r.min, next: next, points: p };
  };

  App.scenariosDone = function () {
    return DATA.scenarios.filter(function (x) { return best(App.state.scenarios, x.id) >= 70; }).length;
  };

  App.missionsDone = function () {
    return App.missionList().filter(function (m) { return best(App.state.missions, m.id) >= 70; }).length;
  };

  App.certReady = function () {
    return App.scenariosDone() === DATA.scenarios.length && (App.state.quiz.best || 0) >= 8;
  };

  /* ---------- Жетістік белгілері ---------- */
  App.BADGES = [
    { id: 'first', icon: 'route', name: 'Алғашқы қадам', desc: 'Бір сценарийді сәтті аяқтау',
      test: function () { return App.scenariosDone() >= 1; } },
    { id: 'mission', icon: 'globe', name: 'Үйге аман оралу', desc: '«Әлем» бөлімінде бір миссияны 70+ нәтижемен аяқтау',
      test: function () { return App.missionsDone() >= 1; } },
    { id: 'perfect', icon: 'star', name: 'Мінсіз өту', desc: 'Кез келген сценарийден 100 ұпай алу',
      test: function (s) { return DATA.scenarios.some(function (x) { return best(s.scenarios, x.id) === 100; }); } },
    { id: 'allsc', icon: 'shield', name: 'Толық ауысым', desc: 'Барлық сценарийді 70+ ұпаймен өту',
      test: function () { return App.scenariosDone() === DATA.scenarios.length; } },
    { id: 'eye', icon: 'eye', name: 'Қырағы көз', desc: '«Қауіпті тап» көрінісінен 100 ұпай алу',
      test: function (s) { return DATA.hazards.some(function (x) { return best(s.hazards, x.id) === 100; }); } },
    { id: 'allhz', icon: 'target', name: 'Қауіп аңшысы', desc: 'Барлық көріністе 80+ ұпай жинау',
      test: function (s) { return DATA.hazards.every(function (x) { return best(s.hazards, x.id) >= 80; }); } },
    { id: 'ppe', icon: 'p_helmet', name: 'ЖҚҚ білгірі', desc: 'ЖҚҚ тапсырмаларының бәрін қатесіз орындау',
      test: function (s) { return DATA.ppe.tasks.every(function (x) { return best(s.ppe, x.id) === 100; }); } },
    { id: 'card', icon: 'clipboard', name: 'Немқұрайды емес', desc: '«Бақылау» бөлімінде алғашқы оқу карточкасын сақтау',
      test: function (s) { return s.cards.length >= 1; } },
    { id: 'quiz8', icon: 'bulb', name: 'Білімді маман', desc: 'Жедел тесттен 8+ дұрыс жауап',
      test: function (s) { return (s.quiz.best || 0) >= 8; } },
    { id: 'quiz10', icon: 'trophy', name: 'Үздік нәтиже', desc: 'Жедел тесттен 10/10',
      test: function (s) { return (s.quiz.best || 0) >= 10; } },
    { id: 'game', icon: 'gamepad', name: 'Алаң қожасы', desc: '«Қауіпсіз алаң» ойынында 3000 ұпай жинау',
      test: function (s) { return (s.game.best || 0) >= 3000; } },
    { id: 'words', icon: 'book', name: 'Тіл жанашыры', desc: 'Сөздіктен 30 термин үйрену',
      test: function (s) { return s.learned.length >= 30; } },
    { id: 'allwords', icon: 'cards', name: 'Сөздік шебері', desc: 'Сөздіктегі барлық терминді үйрену',
      test: function (s) { return s.learned.length >= DATA.glossary.length; } },
    { id: 'cert', icon: 'cert', name: 'Сертификат иегері', desc: 'Оқу сертификатының шарттарын орындау',
      test: function () { return App.certReady(); } }
  ];

  App.checkBadges = function () {
    var s = App.state, added = [];
    App.BADGES.forEach(function (b) {
      if (s.badges.indexOf(b.id) === -1 && b.test(s)) { s.badges.push(b.id); added.push(b); }
    });
    if (added.length) {
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* сақталмаса да жалғастырамыз */ }
      added.forEach(function (b) {
        App.toast(App.icon(b.icon) + '<div><b>Жаңа жетістік!</b><br>' + App.esc(b.name) + '</div>', 'gold');
      });
    }
  };

  /* ---------- Сақтау ---------- */
  App.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(App.state)); } catch (e) { /* жеке режимде сақталмауы мүмкін */ }
    App.checkBadges();
    App.renderChrome();
  };

  var KIND_NAMES = { scenarios: 'Сценарий', hazards: 'Қауіпті тап', ppe: 'ЖҚҚ таңда', missions: 'Миссия', quiz: 'Тест', game: 'Ойын', kezek: 'Ойын' };

  function titleOf(kind, id) {
    var list = kind === 'scenarios' ? DATA.scenarios : kind === 'hazards' ? DATA.hazards : kind === 'ppe' ? DATA.ppe.tasks : null;
    if (kind === 'missions') return (DATA.world.missions[id] || {}).title || id;
    if (!list) return '';
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].title;
    return id;
  }

  /* Талпынысты тарихқа жазу */
  App.logAttempt = function (kind, title, text, pct) {
    var a = App.state.attempts;
    a.unshift({ k: KIND_NAMES[kind] || kind, t: title, r: text, p: pct, d: App.today() });
    if (a.length > 40) a.length = 40;
  };

  /* Жаттығу нәтижесін жазу: ең жақсы нәтиже сақталады. true қайтса — жаңа рекорд */
  App.record = function (kind, id, score, extra) {
    var map = App.state[kind];
    var cur = map[id] || { best: 0, plays: 0 };
    var isBest = score > cur.best;
    var first = !cur.plays;
    cur.plays = (cur.plays || 0) + 1;
    if (isBest || first) {
      cur.best = Math.max(cur.best || 0, score);
      if (extra) Object.keys(extra).forEach(function (k) { cur[k] = extra[k]; });
    }
    map[id] = cur;
    App.logAttempt(kind, titleOf(kind, id), score + ' / 100', score);
    App.save();
    return isBest;
  };

  App.reset = function () {
    var theme = App.state.theme;
    App.state = defaults();
    App.state.theme = theme;
    App.save();
  };

  /* Прогресті басқа құрылғыға көшіру */
  App.exportState = function () { return JSON.stringify(App.state, null, 1); };

  App.importState = function (text) {
    var raw = JSON.parse(text);
    if (!raw || typeof raw !== 'object' || !raw.scenarios || !raw.quiz) throw new Error('format');
    var s = defaults();
    Object.keys(s).forEach(function (k) { if (raw[k] !== undefined && raw[k] !== null) s[k] = raw[k]; });
    s.v = VERSION;
    App.state = s;
    App.save();
  };

  /* ---------- Тақырып: жарық режим әдепкі ---------- */
  function currentTheme() { return App.state.theme === 'dark' ? 'dark' : 'light'; }

  function applyTheme() {
    var t = currentTheme();
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('themeBtn');
    if (btn) btn.innerHTML = t === 'dark' ? window.ICONS.sun : window.ICONS.moon;
  }

  /* ---------- Мәзір ---------- */
  var NAV = [
    { id: 'home', label: 'Басты', icon: 'home', match: ['home'] },
    { id: 'world', label: 'Әлем', icon: 'globe', match: ['world', 'mission'] },
    { id: 'academy', label: 'Академия', icon: 'academy', match: ['academy', 'train', 'scenarios', 'scenario', 'hazards', 'ppe', 'quiz', 'glossary', 'game', 'kezek', 'kezek3d'] },
    { id: 'control', label: 'Бақылау', icon: 'clipboard', match: ['control'] },
    { id: 'profile', label: 'Менің бейінім', short: 'Бейінім', icon: 'user', match: ['profile', 'progress', 'certificate'] }
  ];

  App.renderChrome = function () {
    var cur = currentRoute().name;
    var nav = document.getElementById('nav');
    nav.innerHTML = NAV.map(function (n) {
      var on = n.match.indexOf(cur) !== -1;
      return '<a href="#/' + n.id + '" class="nav-a' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' +
        App.icon(n.icon) + (n.short ? '<span class="nl-full">' + n.label + '</span><span class="nl-short">' + n.short + '</span>' : '<span>' + n.label + '</span>') + '</a>';
    }).join('');
    document.getElementById('pointsPill').innerHTML = App.icon('star') + '<b>' + App.points() + '</b><span class="pill-l">ұпай</span>';
    var demo = document.getElementById('demoBtn');
    if (demo) demo.classList.toggle('on', cur === 'demo');
  };

  /* ---------- Бағыттау ---------- */
  function currentRoute() {
    var parts = (location.hash || '#/home').replace(/^#\/?/, '').split('/').filter(Boolean);
    return { name: parts[0] || 'home', args: parts.slice(1).map(decodeURIComponent) };
  }
  App.currentRoute = currentRoute;

  App.route = function (name, fn) { App.routes[name] = fn; };

  /* Бір дыбыс ойнатқышы: реплика тек «Тыңдау» батырмасымен қосылады */
  var voice = null;
  App.playVoice = function (src) {
    if (voice) voice.pause();
    voice = new Audio(src);
    voice.play().catch(function () { /* файл жоқ немесе браузер рұқсат бермеді */ });
  };
  App.stopVoice = function () { if (voice) { voice.pause(); voice = null; } };

  function render() {
    App.stopVoice();
    App.cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* тазалау қатесі бетті тоқтатпауы керек */ } });
    App.cleanups = [];
    var r = currentRoute();
    var fn = App.routes[r.name] || App.routes.home;
    var view = document.getElementById('view');
    view.innerHTML = '';
    view.className = 'view view-' + r.name;
    fn(view, r.args);
    App.renderChrome();
    if (App.onRoute) App.onRoute(r);
    window.scrollTo(0, 0);
  }

  App.rerender = render;

  App.start = function () {
    document.getElementById('brandLogo').innerHTML = window.ICONS.logo;
    applyTheme();
    document.getElementById('themeBtn').addEventListener('click', function () {
      App.state.theme = currentTheme() === 'dark' ? 'light' : 'dark';
      App.save();
      applyTheme();
    });
    window.addEventListener('hashchange', render);
    App.checkBadges();
    render();
  };
})();
