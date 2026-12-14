/* AMAN QADAM — AMAN көмекшісі: офлайн анықтамалық.
   Бұл жасанды интеллект емес: жауап тек платформадағы оқу материалдарынан (сөздік, ережелер, тест түсіндірмелері)
   кілт сөз бойынша ізделеді және дереккөзі көрсетіледі. Ештеңе табылмаса — ашық айтылады. */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;

  var KB = null;       // { title, text, src, href }
  var history = [];    // { who: 'me' | 'aman', html }
  var open = false;

  var STOP = ['және', 'үшін', 'қалай', 'қандай', 'неге', 'деген', 'туралы', 'керек', 'болады', 'бола', 'екен', 'бар', 'жоқ', 'мен', 'бен', 'пен', 'ма', 'ме', 'ба', 'бе', 'не', 'бұл', 'сол', 'осы', 'кезде', 'кезінде', 'істеу', 'істеймін', 'айтшы', 'айт'];

  var NAV = [
    { k: ['миссия', 'world', 'науқан'], t: 'Миссияны QADAM WORLD бөлімінен бастайсыз: науқанды, маусымды, ауа райын және мамандықты таңдап, «Миссияны бастау» түймесін басыңыз.', href: '#/world', l: 'WORLD бөлімін ашу' },
    { k: ['сертификат'], t: 'Оқу сертификаты алты жағдаяттық тапсырманы 70+ ұпаймен өтіп, жедел тесттен 8+ дұрыс жауап алғанда ашылады.', href: '#/profile', l: 'Менің нәтижелерім' },
    { k: ['карточка', 'control', 'чек-парақ'], t: 'Қауіп карточкасы QADAM CONTROL бөлімінде қолмен немесе миссия қорытындысындағы «Карточка жасау» түймесімен жасалады. Чек-парақтар да сол бөлімде.', href: '#/control', l: 'CONTROL бөлімін ашу' },
    { k: ['тест тапсыр', 'academy', 'академия', 'сөздік қайда'], t: 'Тест, жағдаяттық тапсырмалар, «Қауіпті тап», «ЖҚҚ таңда», сөздік пен шағын ойын QADAM ACADEMY бөлімінде.', href: '#/academy', l: 'ACADEMY бөлімін ашу' },
    { k: ['демо', 'платформа'], t: 'Платформамен екі минутта танысу үшін жоғарыдағы «Демо» түймесін басыңыз: жылдам шолу, интерактивті танысу және бөлімдер бойынша анықтама бар.', href: '#/demo', l: 'Демоны ашу' },
    { k: ['нәтиже қалай', 'профиль', 'прогресс', 'ұпай', 'құзырет'], t: 'Нәтижелеріңіз, құзыреттер картасы, талпыныстар тарихы және жетістіктер QADAM PROFILE бөлімінде. Дерек тек осы құрылғыда сақталады.', href: '#/profile', l: 'PROFILE бөлімін ашу' }
  ];

  function build() {
    if (KB) return KB;
    KB = [];
    DATA.glossary.forEach(function (g) {
      KB.push({ title: g.kk, text: g.d + ' (орысша: ' + g.ru + ')', src: 'Сөздік', href: '#/glossary' });
    });
    DATA.scenarios.forEach(function (sc) {
      Object.keys(sc.steps).forEach(function (k) {
        var st = sc.steps[k];
        if (st.rule) KB.push({ title: sc.title, text: st.rule, src: 'Жағдаяттық тапсырма: ' + sc.title, href: '#/scenario/' + sc.id });
      });
    });
    DATA.quiz.forEach(function (q) {
      KB.push({ title: q.q, text: q.e, src: 'Тест: ' + DATA.quizTopics[q.t], href: '#/quiz/topic/' + q.t });
    });
    DATA.game.hazards.forEach(function (h) {
      KB.push({ title: h.label, text: h.rule, src: 'Ойын: Қауіпсіз алаң', href: '#/game' });
    });
    Object.keys(DATA.world.missions).forEach(function (id) {
      var m = DATA.world.missions[id];
      m.steps.forEach(function (st) {
        if (st.rule) KB.push({ title: st.title, text: st.rule, src: 'WORLD миссиясы: ' + m.title, href: '#/world' });
      });
    });
    return KB;
  }

  function tokens(q) {
    return q.toLowerCase().replace(/[^a-zа-яёәғқңөұүһі0-9\s-]/g, ' ').split(/\s+/).filter(function (w) {
      return w.length >= 3 && STOP.indexOf(w) === -1;
    }).map(function (w) { return w.length > 5 ? w.slice(0, 5) : w; });   // жалғауларды ескермеу үшін сөз түбіріне жуықтаймыз
  }

  function search(q) {
    var tk = tokens(q);
    if (!tk.length) return [];
    var scored = [];
    build().forEach(function (e) {
      var t = e.title.toLowerCase(), x = e.text.toLowerCase(), sc = 0, hit = 0;
      tk.forEach(function (w) {
        var a = t.indexOf(w) !== -1, b = x.indexOf(w) !== -1;
        if (a) sc += 3;
        if (b) sc += 1;
        if (a || b) hit += 1;
      });
      if (hit && (hit === tk.length || hit >= 2 || tk.length === 1)) scored.push({ e: e, sc: sc + hit * 2 });
    });
    scored.sort(function (a, b) { return b.sc - a.sc; });
    var out = [], seen = {};
    scored.forEach(function (s) {
      if (out.length < 3 && !seen[s.e.text]) { seen[s.e.text] = 1; out.push(s.e); }
    });
    return out;
  }

  function answer(q) {
    var low = q.toLowerCase();
    var nav = NAV.filter(function (n) { return n.k.some(function (k) { return low.indexOf(k) !== -1; }); })[0];
    var html = '';
    /* Платформа туралы сұраққа — тек бағыттау жауабы */
    if (nav) {
      return '<p>' + esc(nav.t) + '</p><p><a href="' + nav.href + '">' + esc(nav.l) + ' →</a></p>';
    }
    var found = search(q);
    if (!found.length) {
      return '<p>Бұл сұрақ бойынша тексерілген оқу материалы табылмады. Мен жасанды интеллект емеспін: тек осы платформадағы сөздіктен, ережелерден және тест түсіндірмелерінен іздеймін.</p>' +
        '<p>Сұрақты қысқа кілт сөзбен қайталап көріңіз (мысалы: «газталдағыш», «наряд-рұқсат», «өрт сөндіргіш») немесе жауапты маманға жүгініңіз.</p>';
    }
    html += found.map(function (e) {
      return '<div class="a-item"><b>' + esc(e.title) + '</b><p>' + esc(e.text) + '</p><a class="a-src" href="' + e.href + '">Дереккөз: ' + esc(e.src) + '</a></div>';
    }).join('');
    html += '<p class="a-note">Бұл — оқу материалы. Нақты жұмысқа рұқсатты жауапты маман растайды.</p>';
    return html;
  }

  /* Ашық тұрған бетке сәйкес дайын сұрақтар */
  function chips() {
    var r = App.currentRoute();
    var topic = {
      height: ['Сақтандыру белдігі', 'Қатты жел кезінде', 'Наряд-рұқсат'],
      well: ['Газталдағыш', 'Құдыққа түсу', 'Бақылаушы'],
      electric: ['Кернеу көрсеткіші', 'Бұғаттау', 'Диэлектрлік қолғап'],
      fiber: ['Талшық қалдығы', 'Лазер сәулесі', 'Қорғаныш көзілдірігі'],
      fire: ['Өрт сөндіргіш', 'Эвакуация', 'Серверлік бөлмедегі өрт'],
      aid: ['Тоқ соққанда', 'Жүрек массажы', 'Қан кету']
    };
    if (r.name === 'mission' || r.name === 'world') return ['Құдыққа түсу', 'Газталдағыш', 'Қатты жел кезінде', 'Миссия қалай өтеді?'];
    if (r.name === 'scenario' && topic[r.args[0]]) return topic[r.args[0]];
    if (r.name === 'control') return ['Карточка қалай жасалады?', 'Наряд-рұқсат', 'Қоршау'];
    if (r.name === 'profile' || r.name === 'certificate') return ['Сертификатты қалай аламын?', 'Нәтиже қалай есептеледі?'];
    return ['Платформа қалай жұмыс істейді?', 'Газталдағыш', 'Наряд-рұқсат', 'Сертификатты қалай аламын?'];
  }

  function render() {
    var box = document.getElementById('aman');
    if (!box) return;
    box.className = 'aman' + (open ? ' open' : '');
    if (!open) {
      box.innerHTML = '<button class="aman-fab" id="amanFab" type="button" aria-label="AMAN анықтамалығын ашу" title="AMAN анықтамалығы">' + window.ICONS.aman + '</button>';
      box.querySelector('#amanFab').addEventListener('click', function () { open = true; render(); });
      return;
    }
    if (!history.length) {
      history.push({ who: 'bot', html: '<p>Сәлем! Мен — AMAN, офлайн анықтамалықпын. Сұрағыңызды кілт сөзбен жазыңыз, мен платформадағы тексерілген оқу материалынан іздеймін.</p>' });
    }
    box.innerHTML = '<div class="aman-panel" role="dialog" aria-label="AMAN анықтамалығы">' +
      '<div class="aman-head"><span class="aman-ava">' + window.ICONS.aman + '</span><div><b>AMAN</b><small>Офлайн анықтамалық · ЖИ қосылмаған</small></div>' +
      '<button class="icon-btn" id="amanMin" type="button" aria-label="Жию">' + window.ICONS.minus + '</button>' +
      '<button class="icon-btn" id="amanClose" type="button" aria-label="Жабу және тарихты тазалау">' + window.ICONS.cross + '</button></div>' +
      '<div class="aman-log" id="amanLog" aria-live="polite">' + history.map(function (m) {
        return '<div class="msg ' + m.who + '">' + m.html + '</div>';
      }).join('') + '</div>' +
      '<div class="aman-chips">' + chips().map(function (c) { return '<button type="button" class="chip" data-q="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '<form class="aman-form" id="amanForm"><input class="input" id="amanIn" maxlength="120" placeholder="Сұрағыңызды жазыңыз…" aria-label="Сұрақ" autocomplete="off">' +
      '<button class="btn primary" type="submit" aria-label="Жіберу">' + icon('send') + '</button></form></div>';

    var log = box.querySelector('#amanLog');
    log.scrollTop = log.scrollHeight;
    function ask(q) {
      q = q.trim();
      if (!q) return;
      history.push({ who: 'me', html: '<p>' + esc(q) + '</p>' });
      history.push({ who: 'bot', html: answer(q) });
      if (history.length > 30) history = history.slice(-30);
      render();
      var input = document.getElementById('amanIn');
      if (input) input.focus();
    }
    box.querySelector('#amanForm').addEventListener('submit', function (e) { e.preventDefault(); ask(box.querySelector('#amanIn').value); });
    Array.prototype.forEach.call(box.querySelectorAll('.aman-chips .chip'), function (b) {
      b.addEventListener('click', function () { ask(b.getAttribute('data-q')); });
    });
    box.querySelector('#amanMin').addEventListener('click', function () { open = false; render(); });
    box.querySelector('#amanClose').addEventListener('click', function () { open = false; history = []; render(); });
    Array.prototype.forEach.call(box.querySelectorAll('.aman-log a'), function (a) {
      a.addEventListener('click', function () { if (window.innerWidth < 860) { open = false; render(); } });
    });
  }

  App.Aman = { search: search, answer: answer, render: render };

  /* Бет ауысқанда тарих сақталады, дайын сұрақтар ғана жаңарады */
  App.onRoute = function () { render(); };
})();
