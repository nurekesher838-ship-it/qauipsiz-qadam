/* Қауіпсіз қадам — басты бет және «Жаттығу» бөлімі */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;

  var TIPS = [
    'Жұмысты бастар алдында бір минут ойланыңыз: не дұрыс болмауы мүмкін және одан қалай қорғанамын?',
    'Асығыстық пен «бір жолға ештеңе етпес» деген ой — жазатайым оқиғалардың ең жиі себебі.',
    'Қауіпті жағдайды байқасаңыз, үндемей қалмаңыз: жұмысты тоқтатып, басшыға хабарлаңыз.',
    'ЖҚҚ тек дұрыс киілгенде ғана қорғайды: каска бауы тағылуы, белдік бекітілуі керек.',
    'Құдыққа түспес бұрын ауаны газталдағышпен өлшеңіз: қауіпті газдың иісі болмауы мүмкін.',
    '«Ажыратылды» деген «кернеу жоқ» дегенді білдірмейді. Кернеу көрсеткішімен тексеріңіз.',
    'Талшық ұшына ешқашан көзбен қарамаңыз: лазер сәулесі көрінбейді, бірақ көзді зақымдайды.',
    'Эвакуация жолы әрқашан бос болуы керек. Дәлізге қойылған қорап өрт кезінде өмірге қауіп төндіреді.',
    'Жұмысқа жарамсыз құралды «тағы бір рет» қолданбаңыз — оны ауыстыруды талап етіңіз.',
    'Зардап шегушіге көмектеспес бұрын өз қауіпсіздігіңізге көз жеткізіңіз.'
  ];

  var SOS = [
    { n: '112', t: 'Бірыңғай құтқару қызметі' },
    { n: '101', t: 'Өрт сөндіру қызметі' },
    { n: '102', t: 'Полиция' },
    { n: '103', t: 'Жедел жәрдем' },
    { n: '104', t: 'Газ қызметі' }
  ];

  function countDone(list, map, min) {
    return list.filter(function (x) { return map[x.id] && map[x.id].best >= min; }).length;
  }

  function tile(href, ic, title, text, meta) {
    return '<a class="card tile" href="' + href + '"><div class="tile-ic">' + icon(ic) + '</div>' +
      '<div class="tile-body"><h3>' + title + '</h3><p>' + text + '</p>' + meta + '</div></a>';
  }

  /* ---------- Басты бет ---------- */
  App.route('home', function (view) {
    var s = App.state;
    var rank = App.rank();
    var scDone = App.scenariosDone();
    var nextSc = DATA.scenarios.filter(function (x) { return !(s.scenarios[x.id] && s.scenarios[x.id].best >= 70); })[0];
    var started = rank.points > 0;
    var cta = nextSc ? '#/scenario/' + nextSc.id : '#/train';
    var ctaText = !started ? 'Тренажерді бастау' : (nextSc ? 'Жалғастыру: ' + esc(nextSc.title) : 'Жаттығуларға өту');
    var tip = TIPS[new Date().getDate() % TIPS.length];
    var hello = s.name ? 'Сәлем, ' + esc(s.name) + '!' : 'Қауіпсіз жұмыс — үйге аман оралу';

    view.innerHTML =
      '<section class="hero">' +
        '<div class="hero-art">' + window.ICONS.logo + '</div>' +
        '<h1>' + hello + '</h1>' +
        '<p>Байланыс саласы қызметкерінің жұмыс күнін бастан өткеріп, қауіпті жағдайда дұрыс шешім қабылдауды үйреніңіз. Қателесу тек осы жерде ғана қауіпсіз.</p>' +
        '<a class="btn accent" href="' + cta + '">' + ctaText + ' ' + icon('arrow') + '</a>' +
        '<div class="hero-stats">' +
          '<div class="hstat"><b>' + rank.points + '</b><span>ұпай</span></div>' +
          '<div class="hstat"><b>' + scDone + ' / ' + DATA.scenarios.length + '</b><span>сценарий өтілді</span></div>' +
          '<div class="hstat"><b>' + s.badges.length + ' / ' + App.BADGES.length + '</b><span>жетістік</span></div>' +
        '</div>' +
      '</section>' +

      '<h2 class="section-title">Бөлімдер</h2>' +
      '<div class="grid">' +
        tile('#/scenarios', 'route', 'Сценарийлер', 'Алты нақты жұмыс жағдайы: биіктік, құдық, электр, оптика, өрт, алғашқы көмек.',
          '<span class="tag">' + scDone + ' / ' + DATA.scenarios.length + ' өтілді</span>') +
        tile('#/train', 'eye', 'Қауіпті тап', 'Суреттегі жұмыс орнынан барлық қауіпті уақытында табыңыз.',
          '<span class="tag">' + countDone(DATA.hazards, s.hazards, 1) + ' / ' + DATA.hazards.length + ' көрініс</span>') +
        tile('#/train', 'p_helmet', 'ЖҚҚ таңда', 'Жұмыс түріне қарай жеке қорғаныш құралдарын дұрыс іріктеңіз.',
          '<span class="tag">' + countDone(DATA.ppe.tasks, s.ppe, 1) + ' / ' + DATA.ppe.tasks.length + ' тапсырма</span>') +
        tile('#/game', 'gamepad', 'Ойын: Қауіпсіз алаң', 'Сіз — ауысым шеберісіз: алаңдағы қауіпті уақыт біткенше дұрыс шарамен жойыңыз.',
          '<span class="tag">Рекорд: ' + (s.game.best || 0) + '</span>') +
        tile('#/quiz', 'bulb', 'Жедел тест', '10 сұрақ, 5 минут. Біліміңізді тексеріп, рейтингке кіріңіз.',
          '<span class="tag">Ең жақсы нәтиже: ' + (s.quiz.best || 0) + ' / 10</span>') +
        tile('#/glossary', 'book', 'Сөздік', 'Еңбек қауіпсіздігінің қазақша терминдері — карточкалармен үйреніңіз.',
          '<span class="tag">' + s.learned.length + ' / ' + DATA.glossary.length + ' термин</span>') +
        tile('#/progress', 'trophy', 'Жетістіктер', 'Деңгейіңіз, белгілеріңіз және атаулы сертификат.',
          '<span class="tag">' + esc(rank.name) + '</span>') +
      '</div>' +

      '<h2 class="section-title">' + icon('bulb') + ' Күннің кеңесі</h2>' +
      '<div class="card tip">' + icon('shield') + '<p>' + esc(tip) + '</p></div>' +

      '<h2 class="section-title">' + icon('phone') + ' Шұғыл қызмет нөмірлері</h2>' +
      '<div class="card"><div class="sos">' + SOS.map(function (x) {
        return '<div class="sos-item"><b>' + x.n + '</b><span>' + x.t + '</span></div>';
      }).join('') + '</div></div>';
  });

  /* ---------- Жаттығу бөлімі ---------- */
  App.route('train', function (view) {
    var s = App.state;

    function scoreTag(rec) {
      if (!rec || !rec.plays) return '<span class="tag">Әлі орындалмаған</span>';
      return '<span class="tag ' + (rec.best >= 80 ? 'ok' : 'warn') + '">Ең жақсы нәтиже: ' + rec.best + '</span>';
    }

    var hz = DATA.hazards.map(function (h) {
      return '<a class="card sc-card" href="#/hazards/' + h.id + '">' +
        '<div class="sc-top"><div class="tile-ic big">' + icon(h.icon) + '</div><h3>' + esc(h.title) + '</h3></div>' +
        '<p>' + esc(h.sub) + '</p>' +
        '<div class="row between">' + scoreTag(s.hazards[h.id]) + '<span class="muted small">' + h.spots.length + ' қауіп</span></div></a>';
    }).join('');

    var pp = DATA.ppe.tasks.map(function (t) {
      return '<a class="card sc-card" href="#/ppe/' + t.id + '">' +
        '<div class="sc-top"><div class="tile-ic big">' + icon(t.icon) + '</div><h3>' + esc(t.title) + '</h3></div>' +
        '<p>' + esc(t.sub) + '</p>' +
        '<div class="row between">' + scoreTag(s.ppe[t.id]) + '</div></a>';
    }).join('');

    view.innerHTML =
      '<div class="pagehead"><h1>Жаттығу</h1><p>Қысқа ойын-тапсырмалар: байқағыштық, ЖҚҚ іріктеу және білімді тексеру.</p></div>' +
      '<h2 class="section-title">' + icon('eye') + ' Қауіпті тап</h2>' +
      '<p class="muted">Суреттегі қауіпті жерлерді басып белгілеңіз. Уақыт шектеулі, ал қате басу ұпайды азайтады.</p>' +
      '<div class="grid">' + hz + '</div>' +
      '<h2 class="section-title">' + icon('p_helmet') + ' ЖҚҚ таңда</h2>' +
      '<p class="muted">Жұмыс түріне қажетті қорғаныш құралдарын таңдаңыз. Артық зат та қате болып саналады.</p>' +
      '<div class="grid">' + pp + '</div>' +
      '<h2 class="section-title">' + icon('bulb') + ' Жедел тест</h2>' +
      '<a class="card tile" href="#/quiz"><div class="tile-ic">' + icon('clock') + '</div>' +
      '<div class="tile-body"><h3>10 сұрақ · 5 минут</h3><p>Сұрақтар барлық тақырыптан кездейсоқ іріктеледі. Әр жауаптан кейін түсіндірме беріледі.</p>' +
      '<span class="tag">Ең жақсы нәтиже: ' + (s.quiz.best || 0) + ' / 10</span></div></a>';
  });
})();
