/* AMAN QADAM — басты бет және QADAM ACADEMY бөлімі */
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

  /* Заставкадағы байланыс желісі: шартты карта, түйіндер мен магистраль сызықтары */
  function netSvg() {
    var M = DATA.world.map, Wd = 420, Hd = 200, lon0 = 46, lon1 = 88, lat0 = 40, lat1 = 56;
    function px(lon) { return ((lon - lon0) / (lon1 - lon0) * Wd).toFixed(1); }
    function py(lat) { return ((lat1 - lat) / (lat1 - lat0) * Hd).toFixed(1); }
    var pos = {};
    M.zones.forEach(function (z) { pos[z.id] = [+px(z.lon), +py(z.lat)]; });
    // Аймақ нүктелерінен бөлек — облыс орталықтары, бүкіл ел желіге қосылғанын көрсету үшін
    var CITIES = { oral: [51.37, 51.23], atyrau: [51.92, 47.11], aktobe: [57.17, 50.28], kostanay: [63.62, 53.21],
      petropavl: [69.15, 54.87], kokshetau: [69.39, 53.28], kyzylorda: [65.51, 44.85], taraz: [71.37, 42.9],
      taldyk: [78.38, 45.02], semey: [80.23, 50.41], jezkazgan: [67.71, 47.78] };
    Object.keys(CITIES).forEach(function (k) { pos[k] = [+px(CITIES[k][0]), +py(CITIES[k][1])]; });
    var links = [['oral', 'aktobe'], ['oral', 'atyrau'], ['atyrau', 'aktau'], ['atyrau', 'aktobe'], ['aktobe', 'kostanay'],
      ['aktobe', 'kyzylorda'], ['kostanay', 'petropavl'], ['kostanay', 'astana'], ['petropavl', 'kokshetau'], ['kokshetau', 'astana'],
      ['astana', 'ekibastuz'], ['ekibastuz', 'semey'], ['semey', 'shygys'], ['shygys', 'taldyk'], ['taldyk', 'almaty'],
      ['almaty', 'taraz'], ['taraz', 'ontustik'], ['ontustik', 'kyzylorda'], ['kyzylorda', 'jezkazgan'], ['jezkazgan', 'qaragandy'],
      ['qaragandy', 'astana'], ['qaragandy', 'almaty'], ['aktau', 'kyzylorda']];
    var land = M.outline.map(function (p, i) { return (i ? 'L' : 'M') + px(p[0]) + ' ' + py(p[1]); }).join(' ') + 'Z';
    var lines = links.filter(function (l) { return pos[l[0]] && pos[l[1]]; }).map(function (l, i) {
      var a = pos[l[0]], b = pos[l[1]];
      return '<path class="net-line" style="animation-delay:-' + (i * 0.37).toFixed(2) + 's" d="M' + a[0] + ' ' + a[1] + ' L' + b[0] + ' ' + b[1] + '"/>';
    }).join('');
    var big = {}; M.zones.forEach(function (z) { big[z.id] = true; });
    var nodes = Object.keys(pos).map(function (k, i) {
      var p = pos[k];
      return '<circle class="net-pulse" style="animation-delay:-' + (i * 0.31).toFixed(2) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (big[k] ? 5 : 3.6) + '"/>' +
        '<circle class="net-node' + (big[k] ? '' : ' sm') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (k === 'astana' ? 5 : (big[k] ? 3.6 : 2.6)) + '"/>';
    }).join('');
    return '<svg class="hero2-net" viewBox="0 0 ' + Wd + ' ' + Hd + '" aria-hidden="true"><path class="net-land" d="' + land + '"/>' + lines + nodes + '</svg>';
  }

  var DIRS = [
    { camp: 'caspian', t: 'Магистральдық оптика' },
    { camp: 'dcv', t: 'Деректер орталықтары' },
    { camp: 'ftth', t: 'Үйге дейінгі оптика' },
    { camp: 'g5', t: 'Мобильді желі және 5G' },
    { camp: 'auyl', t: 'Ауылдық байланыс' }
  ];

  function dirsHtml() {
    return '<div class="hero2-dirs">' + DIRS.map(function (d) {
      var c = DATA.world.campaigns.filter(function (x) { return x.id === d.camp; })[0];
      if (!c) return '';
      return '<a class="hero2-dir" href="#/world/' + c.id + '"><img src="' + esc(c.img) + '" alt="" loading="lazy" onerror="this.remove()"><span>' + esc(d.t) + '</span></a>';
    }).join('') + '</div>';
  }

  function sect(href, ic, name, kk, text) {
    return '<a class="card sect" href="' + href + '"><div class="sect-ic">' + icon(ic) + '</div>' +
      '<div><div class="sect-kk">' + kk + '</div><div class="sect-name">' + name + '</div><p>' + text + '</p></div>' +
      '<span class="sect-go">' + icon('arrow') + '</span></a>';
  }

  /* ---------- Басты бет ---------- */
  App.route('home', function (view) {
    var s = App.state;
    var tip = TIPS[new Date().getDate() % TIPS.length];
    var camps = DATA.world.campaigns.slice(0, 4).map(function (c) {
      return '<a class="camp" href="#/world/' + c.id + '">' +
        '<span class="camp-img"><img src="' + esc(c.img) + '" alt="" loading="lazy" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><span class="camp-ph">' + icon('globe') + '</span></span>' +
        '<span class="camp-body"><b>' + esc(c.title) + '</b>' + (c.brand ? '<span class="camp-brand">' + esc(c.brand) + '</span>' : '') + '<span class="camp-place">' + icon('pin') + esc(c.place) + '</span>' +
        '<span class="camp-text">' + esc(c.text) + '</span></span></a>';
    }).join('');

    view.innerHTML =
      '<section class="hero2">' +
        '<img class="hero2-img" src="img/hero.jpg" alt="" onerror="this.remove()">' + netSvg() +
        '<div class="hero2-in">' +
          '<div class="kicker">' + (s.name ? 'Сәлем, ' + esc(s.name) + '!' : 'Байланыс саласы қызметкерлеріне арналған оқу платформасы') + '</div>' +
          '<h1>AMAN QADAM</h1>' +
          '<div class="hero2-sub">Қауіпсіз байланыс әлемі</div>' +
          '<p class="hero2-text">Сенімді байланыс қауіпсіз еңбектен басталады.</p>' +
          '<div class="row"><a class="btn primary" href="#/world">' + icon('play') + ' Миссияны бастау</a>' +
          '<a class="btn glass" href="#/demo">' + icon('eye') + ' Платформаны көру</a></div>' +
          '<div class="hero2-facts"><span><b>7</b> науқан</span><span><b>85</b> шешім</span><span><b>50</b> тексеретін нысан</span><span><b>8100</b> жағдай нұсқасы</span></div>' +
        '</div>' +
        dirsHtml() +
      '</section>' +
      '<p class="muted small hero2-note">«Қазақтелеком» АҚ байқауына арналған оқу жобасы: байланыс операторының негізгі жұмыс түрлері бойынша еңбек қауіпсіздігі.</p>' +

      '<div class="sects">' +
        sect('#/world', 'globe', 'QADAM WORLD', 'Қауіпсіздік әлемі', 'Аймақты, науқанды және шарттарды таңдап, жұмыс күнін өтіңіз.') +
        sect('#/academy', 'academy', 'QADAM ACADEMY', 'Қауіпсіздік академиясы', 'Сценарийлер, тест, ЖҚҚ, қауіпті тап, сөздік, ойын.') +
        sect('#/control', 'clipboard', 'QADAM CONTROL', 'Қауіпсіздік бақылауы', 'Чек-парақтар, қауіп карточкалары және шаралар журналы.') +
        sect('#/profile', 'user', 'QADAM PROFILE', 'Менің бейінім', 'Талпыныстар тарихы, құзыреттер, жетістіктер, сертификат.') +
      '</div>' +

      '<div class="row between" style="margin:26px 0 12px"><h2 style="margin:0">Арнайы ойын науқандары</h2>' +
      '<a class="more" href="#/world">Барлық науқан ' + icon('arrow') + '</a></div>' +
      '<div class="camps camps-4">' + camps + '</div>' +
      '<p class="muted small" style="margin-top:8px">Науқандар мен суреттер — оқу концепті. Суреттер жасанды интеллектпен жасалған, нақты нысандарды бейнелемейді.</p>' +

      '<a class="card demo-strip" href="#/demo">' + icon('play') + '<div><b>Бейне-шолу</b><span>Платформаның мүмкіндіктерімен екі минутта танысыңыз</span></div>' +
      '<span class="btn sm">Бейне-шолуды көру</span></a>' +

      '<h2 class="section-title">' + icon('bulb') + ' Күннің кеңесі</h2>' +
      '<div class="card tip">' + icon('shield') + '<p>' + esc(tip) + '</p></div>' +

      '<h2 class="section-title">' + icon('phone') + ' Шұғыл қызмет нөмірлері</h2>' +
      '<div class="card"><div class="sos">' + SOS.map(function (x) {
        return '<div class="sos-item"><b>' + x.n + '</b><span>' + x.t + '</span></div>';
      }).join('') + '</div></div>';
  });

  /* ---------- QADAM ACADEMY ---------- */
  function academy(view) {
    var s = App.state;
    var scDone = App.scenariosDone();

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
      '<div class="w-head"><div><div class="kicker">QADAM ACADEMY</div><h1>Қауіпсіздік академиясы</h1>' +
      '<p>Оқу мен тексеру: сценарийлер, тест, көрнекі жаттығулар, сөздік және шағын ойын. Бөлім «Әлем» бөлімінен тәуелсіз жұмыс істейді.</p></div></div>' +

      '<div class="grid">' +
        tile('#/scenarios', 'route', 'Жағдаяттық тапсырмалар', 'Алты жұмыс жағдайы: биіктік, құдық, электр, оптика, өрт, алғашқы көмек.',
          '<span class="tag">' + scDone + ' / ' + DATA.scenarios.length + ' өтілді</span>') +
        tile('#/quiz', 'bulb', 'Тест', 'Жедел тест, тақырыптық тест және қателерді қайталау. Әр жауаптан кейін түсіндірме.',
          '<span class="tag">Ең жақсы нәтиже: ' + (s.quiz.best || 0) + ' / 10</span>') +
        tile('#/glossary', 'book', 'Сөздік', 'Еңбек қауіпсіздігінің қазақша терминдері — карточкалармен үйреніңіз.',
          '<span class="tag">' + s.learned.length + ' / ' + DATA.glossary.length + ' термин</span>') +
        tile('#/game', 'gamepad', 'Шағын ойын: Қауіпсіз алаң', 'Қосымша жаттығу: алаңдағы қауіпті дұрыс шарамен жойыңыз. Мұнда ғана уақыт шектеулі.',
          '<span class="tag">Рекорд: ' + (s.game.best || 0) + '</span>') +
        tile('#/kezek', 'gamepad', 'Ойын: Серверлік залдағы кезекшілік', 'Деректер орталығының залын аралап, ақауларды дұрыс құралмен жойыңыз. Ауысым — 2,5 минут.',
          '<span class="tag">Рекорд: ' + ((s.kezek && s.kezek.best) || 0) + '</span>') +
        tile('#/kezek3d', 'gamepad', 'Ойын: Серверлік зал · 3D', 'Сол ауысым үш өлшемде: залды кейіпкердің артынан аралап, ақауларды жойыңыз.',
          '<span class="tag">Рекорд: ' + ((s.kezek3d && s.kezek3d.best) || 0) + '</span>') +
      '</div>' +

      '<h2 class="section-title">' + icon('eye') + ' Қауіпті тап</h2>' +
      '<p class="muted">Суреттегі қауіпті жерлерді кеңессіз табыңыз, содан кейін түсіндірмесін оқыңыз.</p>' +
      '<div class="grid">' + hz + '</div>' +
      '<h2 class="section-title">' + icon('p_helmet') + ' ЖҚҚ таңда</h2>' +
      '<p class="muted">Жұмыс түріне қажетті қорғаныш құралдарын таңдаңыз. Артық зат та қате болып саналады.</p>' +
      '<div class="grid">' + pp + '</div>';
  }

  App.route('academy', academy);
  App.route('train', academy);
})();
