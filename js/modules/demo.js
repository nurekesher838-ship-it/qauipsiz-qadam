/* AMAN QADAM — QADAM DEMO: екі минуттық бейне-шолу және интерактивті танысу.
   Демо деректері жадта ғана тұрады және оқу бейініне жазылмайды. */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  function head(sub) {
    return '<div class="w-head"><div><div class="kicker">QADAM DEMO</div><h1>Платформамен танысу</h1><p>' + sub + '</p></div></div>';
  }

  /* ---------- Басты демо беті: бейне-шолу және интерактивті танысу ---------- */
  function landing(view) {
    view.innerHTML = head('Екі минуттық бейне-шолу және өз қолыңызбен өтетін қысқа маршрут.') +
      '<div class="card demo-video">' +
        '<video controls preload="metadata" playsinline poster="video/demo-poster.jpg">' +
          '<source src="video/demo.mp4" type="video/mp4">Браузеріңіз бейнені ойната алмайды.</video>' +
        '<div class="demo-video-cap"><div><h2>Бейне-шолу: «Деректер орталығы алқабы» миссиясы</h2>' +
        '<p class="muted small">Әлем бөлімінің мүмкіндіктері және Екібастұздағы деректер орталығы миссиясының негізгі тапсырмалары: құжаттар мен ЖҚҚ, нысандағы шешім, қауіпті табу, дауысы бар диалог, ауысым қорытындысы; содан кейін Академия, Бақылау, «Менің бейінім» және AMAN анықтамалығы. Дауыс пен субтитр қазақ тілінде; дауысты жасанды интеллект синтездеген.</p></div>' +
        '<span class="tag">≈ 2 минут</span></div>' +
      '</div>' +
      '<div class="grid" style="margin-top:14px">' +
      '<a class="card tile" href="#/demo/live"><div class="tile-ic">' + icon('route') + '</div><div class="tile-body"><h3>Интерактивті танысу</h3><p>Өз қолыңызбен қысқа маршрут: көріністі қарау, шешім, карточка, тест сұрағы және демо-нәтиже.</p><span class="tag">≈ 4 минут</span></div></a>' +
      '</div>';
    var v = view.querySelector('video');
    App.onLeave(function () { if (v) v.pause(); });
  }

  /* ---------- Интерактивті танысу ---------- */
  function live(view) {
    var W = DATA.world;
    var mission = W.missions.caspian;
    var demo = { res: null, card: null, quiz: null };   // демо-бейін: тек жадта
    var STEPS = ['Әлем', 'Миссия', 'Бақылау', 'Академия', 'Менің бейінім'];

    function bar(k) {
      return '<ol class="demo-steps">' + STEPS.map(function (x, n) {
        return '<li><span class="' + (n === k ? 'on' : (n < k ? 'done' : '')) + '">' + (n + 1) + '. ' + x + '</span></li>';
      }).join('') + '</ol>';
    }
    function foot() {
      return '<div class="row" style="margin-top:14px"><span style="flex:1"></span><button class="btn" id="again" type="button">' + icon('refresh') + ' Демоны басынан бастау</button><a class="btn" href="#/demo">Шығу</a></div>';
    }
    function bindFoot() { view.querySelector('#again').addEventListener('click', function () { live(view); }); }

    function stepWorld() {
      var c = W.campaigns[0];
      view.innerHTML = head('Интерактивті танысу · 1 / 5 — науқанды таңдаңыз') + bar(0) +
        '<div class="card"><p class="situation">Нағыз платформада науқанды, маусымды, ауа райын және мамандықты өзіңіз таңдайсыз. Демода шарттар дайын: <b>жаз, ашық ауа райы, күндіз, кабельші-монтажшы</b>.</p>' +
        '<div class="camps camps-4"><button type="button" class="camp on" id="pick">' +
        '<span class="camp-img"><img src="' + esc(c.img) + '" alt="" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><span class="camp-ph">' + icon('globe') + '</span></span>' +
        '<span class="camp-body"><b>' + esc(c.title) + '</b>' + (c.brand ? '<span class="camp-brand">' + esc(c.brand) + '</span>' : '') + '<span class="camp-place">' + icon('pin') + esc(c.place) + '</span><span class="camp-text">' + esc(c.text) + '</span>' +
        '<span class="tag ok">Демо-миссияны бастау →</span></span></button></div></div>' + foot();
      view.querySelector('#pick').addEventListener('click', stepMission);
      bindFoot();
    }

    function stepMission() {
      var params = JSON.parse(JSON.stringify(W.defaults));
      App.runMission(view, mission, params, { demo: true, only: ['inspect', 'pressure'], onFinish: function (res) { demo.res = res; stepControl(); } });
    }

    function stepControl() {
      var f = demo.res.found[0] || { card: 'Ашық люк қоршалмаған', why: 'Адам немесе құрал құлап кетуі мүмкін.', fix: 'Люкті қоршап, ескерту белгілерін қою' };
      view.innerHTML = head('Интерактивті танысу · 3 / 5 — қауіп карточкасы') + bar(2) +
        '<div class="card stack"><p class="situation">Миссияда ' + (demo.res.found.length ? 'сіз тапқан' : 'кездескен') + ' қауіптен оқу карточкасы жасалды. Нағыз платформада оны өңдеп, журналға сақтайсыз.</p>' +
        '<div class="kcard-demo"><div class="row between"><span class="tag">' + icon('pin') + ' ' + esc(mission.place) + '</span><span class="stamp">Оқу үлгісі</span></div>' +
        '<h3>' + esc(f.card) + '</h3><p><b>Ықтимал салдар:</b> ' + esc(f.why) + '</p><p style="margin:0"><b>Ұсынылатын шара:</b> ' + esc(f.fix) + '</p></div>' +
        '<div class="row"><button class="btn primary" id="save" type="button">' + icon('check') + ' Карточканы сақтау (демо)</button></div></div>' + foot();
      view.querySelector('#save').addEventListener('click', function () { demo.card = f; stepAcademy(); });
      bindFoot();
    }

    function stepAcademy() {
      var q = DATA.quiz.filter(function (x) { return x.t === 'well'; })[0];
      var order = App.shuffle([0, 1, 2, 3]);
      var L = ['А', 'Ә', 'Б', 'В'];
      view.innerHTML = head('Интерактивті танысу · 4 / 5 — тест сұрағы') + bar(3) +
        '<div class="card"><div class="step-no">' + esc(DATA.quizTopics[q.t]) + '</div><p class="q-text">' + esc(q.q) + '</p>' +
        '<div class="choices">' + order.map(function (ai, k) {
          return '<button type="button" class="choice" data-i="' + ai + '"><span class="letter">' + L[k] + '</span><span>' + esc(q.a[ai]) + '</span></button>';
        }).join('') + '</div><div id="fb" aria-live="polite"></div></div>' + foot();
      var btns = Array.prototype.slice.call(view.querySelectorAll('.choice'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var ok = +b.getAttribute('data-i') === 0;
          demo.quiz = ok;
          btns.forEach(function (x) {
            x.disabled = true;
            x.className = x === b ? 'choice picked ' + (ok ? 'ok' : 'bad') : (+x.getAttribute('data-i') === 0 ? 'choice reveal' : 'choice dim');
          });
          view.querySelector('#fb').innerHTML = '<div class="feedback ' + (ok ? 'ok' : 'bad') + '"><h3>' + icon(ok ? 'check' : 'cross') + ' ' + (ok ? 'Дұрыс' : 'Қате') + '</h3><p>' + esc(q.e) + '</p>' +
            '<button class="btn primary" id="go" type="button">Демо-нәтижені көру ' + icon('arrow') + '</button></div>';
          view.querySelector('#go').addEventListener('click', stepProfile);
        });
      });
      bindFoot();
    }

    function stepProfile() {
      var r = demo.res;
      var total = r.found.length + r.missed.length;
      var dec = r.log.filter(function (l) { return l.skill === 'decide'; })[0];
      view.innerHTML = head('Интерактивті танысу · 5 / 5 — демо-нәтиже') + bar(4) +
        '<div class="kpis">' +
        '<div class="card kpi"><b>' + r.found.length + ' / ' + total + '</b><span>қауіп табылды</span></div>' +
        '<div class="card kpi"><b>' + (dec && dec.ok ? 'Қауіпсіз' : 'Қауіпті') + '</b><span>қабылданған шешім</span></div>' +
        '<div class="card kpi"><b>' + (demo.card ? '1' : '0') + '</b><span>карточка сақталды</span></div>' +
        '<div class="card kpi"><b>' + (demo.quiz ? '1 / 1' : '0 / 1') + '</b><span>тест сұрағы</span></div></div>' +
        '<div class="card tip" style="margin-top:14px">' + icon('info') + '<p>Бұл сандар осы демодағы әрекеттеріңізден есептелді және <b>оқу бейініңізге жазылған жоқ</b>. Нағыз миссияда нәтиже құзыреттер бойынша сақталып, ұсыныстар беріледі.</p></div>' +
        '<div class="row" style="margin-top:14px"><a class="btn primary" href="#/world">' + icon('play') + ' Нағыз миссияны бастау</a>' +
        '<a class="btn" href="#/profile">' + icon('user') + ' Менің бейінім</a></div>' + foot();
      bindFoot();
    }

    stepWorld();
  }

  App.route('demo', function (view, args) {
    if (args[0] === 'live') return live(view);
    landing(view);
  });
})();
