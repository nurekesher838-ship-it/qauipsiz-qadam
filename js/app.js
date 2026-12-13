/* Қауіпсіз қадам — қолданбаның өзегі: күй, сақтау, бағыттау, ортақ көмекшілер */
(function () {
  'use strict';

  var KEY = 'qauipsiz-qadam-v1';

  function defaults() {
    return {
      name: '',
      theme: '',
      scenarios: {},   // id -> { best, plays, done }
      hazards: {},     // id -> { best, plays }
      ppe: {},         // id -> { best, plays }
      quiz: { best: 0, plays: 0 },
      game: { best: 0, plays: 0 },   // «Қауіпсіз алаң» ойыны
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
    return s;
  }

  var App = window.App = {
    state: load(),
    routes: {},
    cleanups: []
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

  /* ---------- Ұпай мен деңгей ---------- */
  function best(map, id) { return (map[id] && map[id].best) || 0; }

  App.points = function () {
    var s = App.state, p = 0;
    DATA.scenarios.forEach(function (x) { p += best(s.scenarios, x.id); });
    DATA.hazards.forEach(function (x) { p += best(s.hazards, x.id); });
    DATA.ppe.tasks.forEach(function (x) { p += best(s.ppe, x.id); });
    p += (s.quiz.best || 0) * 10;
    p += s.learned.length * 2;
    p += Math.min(100, Math.floor((s.game.best || 0) / 40));
    return p;
  };

  App.maxPoints = function () {
    return DATA.scenarios.length * 100 + DATA.hazards.length * 100 +
      DATA.ppe.tasks.length * 100 + 100 + DATA.glossary.length * 2 + 100;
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

  App.certReady = function () {
    return App.scenariosDone() === DATA.scenarios.length && (App.state.quiz.best || 0) >= 8;
  };

  /* ---------- Жетістік белгілері ---------- */
  App.BADGES = [
    { id: 'first', icon: 'route', name: 'Алғашқы қадам', desc: 'Бір сценарийді сәтті аяқтау',
      test: function () { return App.scenariosDone() >= 1; } },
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
    { id: 'cert', icon: 'cert', name: 'Сертификат иегері', desc: 'Сертификат алу шарттарын орындау',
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

  /* Жаттығу нәтижесін жазу: ең жақсы нәтиже сақталады. true қайтса — жаңа рекорд */
  App.record = function (kind, id, score) {
    var map = App.state[kind];
    var cur = map[id] || { best: 0, plays: 0 };
    var isBest = score > cur.best;
    cur.plays = (cur.plays || 0) + 1;
    if (isBest) cur.best = score;
    map[id] = cur;
    App.save();
    return isBest;
  };

  App.reset = function () {
    var theme = App.state.theme;
    App.state = defaults();
    App.state.theme = theme;
    App.save();
  };

  /* ---------- Тақырып (жарық / қараңғы) ---------- */
  function currentTheme() {
    if (App.state.theme) return App.state.theme;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  function applyTheme() {
    var t = currentTheme();
    document.documentElement.setAttribute('data-theme', t);
    var btn = document.getElementById('themeBtn');
    if (btn) btn.innerHTML = t === 'dark' ? window.ICONS.sun : window.ICONS.moon;
  }

  /* ---------- Мәзір ---------- */
  var NAV = [
    { id: 'home', label: 'Басты', icon: 'home', match: ['home'] },
    { id: 'scenarios', label: 'Сценарий', icon: 'route', match: ['scenarios', 'scenario'] },
    { id: 'train', label: 'Жаттығу', icon: 'target', match: ['train', 'hazards', 'ppe', 'quiz'] },
    { id: 'game', label: 'Ойын', icon: 'gamepad', match: ['game'] },
    { id: 'glossary', label: 'Сөздік', icon: 'book', match: ['glossary'] },
    { id: 'progress', label: 'Жетістік', icon: 'trophy', match: ['progress', 'certificate'] }
  ];

  App.renderChrome = function () {
    var cur = currentRoute().name;
    var nav = document.getElementById('nav');
    nav.innerHTML = NAV.map(function (n) {
      var on = n.match.indexOf(cur) !== -1;
      return '<a href="#/' + n.id + '" class="nav-a' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' +
        App.icon(n.icon) + '<span>' + n.label + '</span></a>';
    }).join('');
    document.getElementById('pointsPill').innerHTML = App.icon('star') + '<b>' + App.points() + '</b><span class="pill-l">ұпай</span>';
  };

  /* ---------- Бағыттау ---------- */
  function currentRoute() {
    var parts = (location.hash || '#/home').replace(/^#\/?/, '').split('/').filter(Boolean);
    return { name: parts[0] || 'home', args: parts.slice(1).map(decodeURIComponent) };
  }

  App.route = function (name, fn) { App.routes[name] = fn; };

  function render() {
    App.cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* тазалау қатесі бетті тоқтатпауы керек */ } });
    App.cleanups = [];
    var r = currentRoute();
    var fn = App.routes[r.name] || App.routes.home;
    var view = document.getElementById('view');
    view.innerHTML = '';
    view.className = 'view view-' + r.name;
    fn(view, r.args);
    App.renderChrome();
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
