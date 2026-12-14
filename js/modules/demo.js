/* AMAN QADAM — QADAM DEMO: жылдам шолу, интерактивті танысу және бөлімдер бойынша анықтама.
   Демо деректері жадта ғана тұрады және оқу профиліне жазылмайды. */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  var SLIDE_SEC = 14;

  var SLIDES = [
    { ic: 'home', tag: 'Басты бет', title: 'AMAN QADAM — қауіпсіз байланыс әлемі',
      text: 'Байланыс саласы қызметкерлеріне арналған оқу платформасы. Төрт бөлім бір маршрутқа біріккен: қауіпті байқа, шешім қабылда, шараны жаз, білімді бекіт.',
      pts: ['Интерфейс пен оқу материалы — қазақ тілінде', 'Тіркелусіз, интернетсіз де жұмыс істейді', 'Телефон мен компьютерге бейімделген'], href: '#/home', go: 'Басты бетті ашу' },
    { ic: 'globe', tag: 'QADAM WORLD', title: 'Науқан, аймақ және шарттар',
      text: 'Картадан аймақты немесе арнайы науқанды таңдайсыз. Мамандық, маусым, ауа райы, тәулік уақыты, бригада құрамы мен қиындық миссияның барысын өзгертеді.',
      pts: ['Жеті науқан: Каспий жағалауынан кеңсеге дейін', 'Маусым мен ауа райы көріністі де, қауіптерді де өзгертеді', 'Оқу режимі және оқу емтиханы'], href: '#/world', go: '«Әлем» бөлімін ашу' },
    { ic: 'route', tag: 'Миссия', title: 'Бір жұмыс күні — сегіз кезең',
      text: 'Тапсырма, дайындық, нысанға келу, қауіпті анықтау, шешім қабылдау, жұмысты орындау, ауысым қорытындысы және үйге аман оралу.',
      pts: ['Көріністі қарап, әр нысанды тексересіз', 'Әріптеспен және басшымен диалог', 'Уақыт есептелмейді: шешімнің сапасы бағаланады'], href: '#/world', go: 'Миссияны таңдау' },
    { ic: 'alert', tag: 'QADAM EFFECT', title: 'Әр шешімнің салдары бар',
      text: 'Қауіпті шешім миссияны талдауға немесе қауіпсіз түзетуге апарады. Оқу режимінде тармаққа оралып, басқа шешімнің салдарын салыстыруға болады.',
      pts: ['Жұмысты қауіпсіз кейінге қалдыру да — табыс', 'Жарақат ойын-сауық ретінде көрсетілмейді', 'Әр шешімнен кейін ереже түсіндіріледі'], href: '#/world', go: '«Әлем» бөлімін ашу' },
    { ic: 'clipboard', tag: 'QADAM CONTROL', title: 'Қауіп карточкасы және чек-парақтар',
      text: 'Миссияда табылған қауіптен бір түймемен оқу карточкасы жасалады: нысан, қауіп, ықтимал салдар, ұсынылатын шара. Карточкалар журналға сақталып, экспортталады.',
      pts: ['Бес чек-парақ: құдық, биіктік, электр, оптика, кеңсе', 'Барлық жерде «Оқу үлгісі» белгісі бар', 'Нақты есеп ешқайда жіберілмейді'], href: '#/control', go: '«Бақылау» бөлімін ашу' },
    { ic: 'academy', tag: 'QADAM ACADEMY', title: 'Оқу, тест және жаттығулар',
      text: 'Жағдаяттық тапсырмалар, жедел және тақырыптық тест, қателерді қайталау, «Қауіпті тап», «ЖҚҚ таңда», қазақша-орысша сөздік және шағын ойын.',
      pts: ['Әр жауаптан кейін түсіндірме беріледі', 'Сұрақтар мен жауаптар кездейсоқ ретпен шығады', 'Бөлім «Әлем» бөлімінен тәуелсіз жұмыс істейді'], href: '#/academy', go: '«Академия» бөлімін ашу' },
    { ic: 'user', tag: 'QADAM PROFILE', title: 'Нәтижелер нақты жауаптардан есептеледі',
      text: 'Құзыреттер картасы, талпыныстар тарихы, ұсыныстар, жетістіктер және атаулы оқу сертификаты. Тексерілмеген тақырып «дерек жоқ» деп көрсетіледі.',
      pts: ['Дерек тек осы құрылғыда сақталады', 'Прогресті файлға сақтап, басқа құрылғыға көшіруге болады', 'Сертификат — оқу мәртебесінде, рұқсат емес'], href: '#/profile', go: '«Профиль» бөлімін ашу' },
    { ic: 'chat', tag: 'AMAN', title: 'Көмекші әр бетте қол астында',
      text: 'Оң жақ төменгі бұрыштағы дөңгелек белгіше — AMAN анықтамалығы. Ол сөздіктен, ережелерден және тест түсіндірмелерінен іздеп, дереккөзін көрсетеді.',
      pts: ['Офлайн жұмыс істейді', 'Жасанды интеллектке еліктемейді: табылмаса, ашық айтады', 'Нақты жұмысқа рұқсатты растамайды'], href: '#/home', go: 'Басты бетке өту' }
  ];

  var HELP = [
    ['Қауіпсіздік әлемі (QADAM WORLD)', 'Науқанды немесе картадағы аймақты таңдаңыз, сол жақтағы параметрлерді өзгертіңіз, содан кейін «Миссияны бастау» түймесін басыңыз. Миссия сегіз кезеңнен тұрады. Қазір CASPIAN FIBER науқаны толық өтіледі, қалғандары дайындалып жатыр.'],
    ['Қауіпсіздік академиясы (QADAM ACADEMY)', 'Алты жағдаяттық тапсырма, жедел тест (10 сұрақ, 5 минут), тақырыптық тест, қателерді қайталау, «Қауіпті тап», «ЖҚҚ таңда», сөздік және «Қауіпсіз алаң» шағын ойыны.'],
    ['Қауіпсіздік бақылауы (QADAM CONTROL)', 'Қауіп карточкасын қолмен немесе миссия қорытындысынан жасаңыз. Чек-парақтарда жұмысқа дайындықты тармақ бойынша белгілеңіз. Бәрі «Оқу үлгісі» ретінде осы құрылғыда сақталады.'],
    ['Менің нәтижелерім (QADAM PROFILE)', 'Құзыреттер, тарих, жетістіктер, оқу сертификаты. Атыңызды енгізіп, прогресті файлға сақтай немесе толық өшіре аласыз.'],
    ['AMAN анықтамалығы', 'Оң жақ төменгі бұрыштағы белгішені басыңыз. Сұрақты кілт сөзбен жазыңыз: «газталдағыш», «наряд-рұқсат». Бұл — офлайн іздеу, жасанды интеллект емес.'],
    ['Жоспардағы мүмкіндіктер', 'Қалған алты науқанның миссиялары, 3D-көрініс, фотоны талдау (VISION), командалық миссия және мазмұн редакторы (STUDIO) әзірге жоқ. Олар дайын болғанда ғана қосылады.']
  ];

  function head(sub) {
    return '<div class="w-head"><div><div class="kicker">QADAM DEMO</div><h1>Платформамен танысу</h1><p>' + sub + '</p></div>' +
      '<span class="stamp">Демо деректері профильге жазылмайды</span></div>';
  }

  /* ---------- Таңдау беті ---------- */
  function landing(view) {
    view.innerHTML = head('Үш тәсіл: екі минуттық шолу, өз қолыңызбен қысқа маршрут немесе бөлімдер бойынша анықтама.') +
      '<div class="grid">' +
      '<a class="card tile" href="#/demo/tour"><div class="tile-ic">' + icon('play') + '</div><div class="tile-body"><h3>Жылдам шолу</h3><p>Сегіз слайд, шамамен екі минут. Автоматты немесе қолмен басқару.</p><span class="tag">≈ 2 минут</span></div></a>' +
      '<a class="card tile" href="#/demo/live"><div class="tile-ic">' + icon('route') + '</div><div class="tile-body"><h3>Интерактивті танысу</h3><p>Қысқа маршрут: көріністі қарау, шешім, карточка, тест сұрағы және демо-нәтиже.</p><span class="tag">≈ 4 минут</span></div></a>' +
      '<a class="card tile" href="#/demo/help"><div class="tile-ic">' + icon('info') + '</div><div class="tile-body"><h3>Бөлімдер бойынша анықтама</h3><p>Әр бөлім не үшін керек және оны қалай қолдану керек.</p><span class="tag">Анықтама</span></div></a>' +
      '</div>';
  }

  /* ---------- Жылдам шолу ---------- */
  function tour(view) {
    var i = 0, auto = true, left = SLIDE_SEC, timer = null;

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    App.onLeave(stop);

    function tick() {
      if (!auto) return;
      left -= 0.25;
      var bar = view.querySelector('#tBar');
      if (bar) bar.style.width = ((SLIDE_SEC - left) / SLIDE_SEC * 100) + '%';
      if (left <= 0) { if (i < SLIDES.length - 1) { i += 1; draw(); } else { auto = false; draw(); } }
    }

    function draw() {
      left = SLIDE_SEC;
      var s = SLIDES[i];
      view.innerHTML = head('Жылдам шолу · ' + (i + 1) + ' / ' + SLIDES.length) +
        '<div class="card demo-slide"><div class="demo-ic">' + icon(s.ic) + '</div><div class="demo-body">' +
        '<span class="tag">' + esc(s.tag) + '</span><h2>' + esc(s.title) + '</h2><p class="situation">' + esc(s.text) + '</p>' +
        '<ul class="demo-pts">' + s.pts.map(function (p) { return '<li>' + icon('check') + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ul>' +
        '<a class="more" href="' + s.href + '">' + esc(s.go) + ' ' + icon('arrow') + '</a></div></div>' +
        '<div class="bar" style="margin:14px 0 10px"><div class="bar-fill" id="tBar" style="width:0;transition:none"></div></div>' +
        '<ol class="demo-steps">' + SLIDES.map(function (x, k) {
          return '<li><button type="button" class="' + (k === i ? 'on' : (k < i ? 'done' : '')) + '" data-k="' + k + '">' + esc(x.tag) + '</button></li>';
        }).join('') + '</ol>' +
        '<div class="row" style="margin-top:14px">' +
        '<button class="btn" id="prev" type="button"' + (i ? '' : ' disabled') + '>' + icon('back') + ' Артқа</button>' +
        (i < SLIDES.length - 1 ? '<button class="btn primary" id="next" type="button">Келесі ' + icon('arrow') + '</button>'
          : '<a class="btn primary" href="#/demo/live">Интерактивті танысуға өту ' + icon('arrow') + '</a>') +
        '<button class="btn" id="auto" type="button">' + icon(auto ? 'pause' : 'play') + (auto ? ' Тоқтата тұру' : ' Автоматты көрсету') + '</button>' +
        '<span style="flex:1"></span><a class="btn" href="#/world">Өткізу</a><a class="btn" href="#/demo">Шығу</a></div>';

      view.querySelector('#prev').addEventListener('click', function () { if (i) { i -= 1; draw(); } });
      var n = view.querySelector('#next');
      if (n) n.addEventListener('click', function () { i += 1; draw(); });
      view.querySelector('#auto').addEventListener('click', function () { auto = !auto; draw(); });
      Array.prototype.forEach.call(view.querySelectorAll('.demo-steps button'), function (b) {
        b.addEventListener('click', function () { i = +b.getAttribute('data-k'); draw(); });
      });
    }

    stop();
    timer = setInterval(tick, 250);
    draw();
  }

  /* ---------- Интерактивті танысу ---------- */
  function live(view) {
    var W = DATA.world;
    var mission = W.missions.caspian;
    var demo = { res: null, card: null, quiz: null };   // демо-профиль: тек жадта
    var STEPS = ['Әлем', 'Миссия', 'Бақылау', 'Академия', 'Профиль'];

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
        '<div class="card tip" style="margin-top:14px">' + icon('info') + '<p>Бұл сандар осы демодағы әрекеттеріңізден есептелді және <b>оқу профиліңізге жазылған жоқ</b>. Нағыз миссияда нәтиже құзыреттер бойынша сақталып, ұсыныстар беріледі.</p></div>' +
        '<div class="row" style="margin-top:14px"><a class="btn primary" href="#/world">' + icon('play') + ' Нағыз миссияны бастау</a>' +
        '<a class="btn" href="#/profile">' + icon('user') + ' Менің профилім</a></div>' + foot();
      bindFoot();
    }

    stepWorld();
  }

  /* ---------- Анықтама ---------- */
  function help(view) {
    view.innerHTML = head('Бөлімдер бойынша анықтама') +
      '<div class="stack">' + HELP.map(function (h, i) {
        return '<details class="card help"' + (i === 0 ? ' open' : '') + '><summary>' + esc(h[0]) + '</summary><p>' + esc(h[1]) + '</p></details>';
      }).join('') + '</div>' +
      '<div class="row" style="margin-top:14px"><a class="btn" href="#/demo">' + icon('back') + ' Демо</a><a class="btn primary" href="#/demo/tour">Жылдам шолу ' + icon('arrow') + '</a></div>';
  }

  App.route('demo', function (view, args) {
    if (args[0] === 'tour') return tour(view);
    if (args[0] === 'live') return live(view);
    if (args[0] === 'help') return help(view);
    landing(view);
  });
})();
