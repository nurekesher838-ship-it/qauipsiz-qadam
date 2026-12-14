/* AMAN QADAM — QADAM PROFILE: нәтижелер, құзыреттер, тарих, жетістіктер және оқу сертификаты */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;

  function sumBest(list, map) {
    return list.reduce(function (a, x) { return a + ((map[x.id] && map[x.id].best) || 0); }, 0);
  }

  function progRow(label, val, max, unit) {
    var pct = max ? Math.round(val / max * 100) : 0;
    return '<div class="prog-row"><span>' + label + '</span><span class="muted small">' + val + ' / ' + max + (unit || '') + '</span>' +
      '<div class="bar"><div class="bar-fill' + (pct >= 100 ? ' ok' : '') + '" style="width:' + Math.min(100, pct) + '%"></div></div></div>';
  }

  var REC = {
    risk: ['#/hazards/well', '«Қауіпті тап»'], ppe: ['#/ppe/well', '«ЖҚҚ таңда»'], decide: ['#/world', '«Әлем» миссиясы'],
    docs: ['#/world', '«Әлем» миссиясы'], team: ['#/world', '«Әлем» миссиясы'], general: ['#/quiz', 'Тест'],
    height: ['#/scenario/height', 'Сценарий'], well: ['#/scenario/well', 'Сценарий'], electric: ['#/scenario/electric', 'Сценарий'],
    fiber: ['#/scenario/fiber', 'Сценарий'], fire: ['#/scenario/fire', 'Сценарий'], aid: ['#/scenario/aid', 'Сценарий']
  };

  function profile(view) {
    var s = App.state;
    var rank = App.rank();
    var max = App.maxPoints();
    var nextText = rank.next
      ? 'Келесі деңгейге («' + rank.next.name + '») дейін ' + (rank.next.min - rank.points) + ' ұпай қалды'
      : 'Сіз ең жоғары деңгейге жеттіңіз';
    var span = rank.next ? (rank.points - rank.min) / (rank.next.min - rank.min) * 100 : 100;
    var ready = App.certReady();
    var scDone = App.scenariosDone();
    var missions = App.missionList();

    /* Қорытынды сандар — тек нақты нәтижелерден */
    var skills = App.skillMap();
    var known = App.SKILLS.filter(function (k) { return skills[k.id] !== null; });
    var avg = known.length ? Math.round(known.reduce(function (a, k) { return a + skills[k.id]; }, 0) / known.length) : null;
    var mPlays = missions.reduce(function (a, m) { return a + ((s.missions[m.id] && s.missions[m.id].plays) || 0); }, 0);

    var skillRows = App.SKILLS.map(function (k) {
      var v = skills[k.id];
      if (v === null) {
        return '<div class="prog-row nodata"><span>' + esc(k.name) + '</span><span class="muted small">дерек жоқ</span><div class="bar"></div></div>';
      }
      return '<div class="prog-row"><span>' + esc(k.name) + '</span><span class="muted small">' + v + '%</span>' +
        '<div class="bar"><div class="bar-fill ' + (v >= 70 ? 'ok' : (v >= 40 ? 'warn' : 'bad')) + '" style="width:' + v + '%"></div></div></div>';
    }).join('');

    var weak = known.filter(function (k) { return skills[k.id] < 70; }).sort(function (a, b) { return skills[a.id] - skills[b.id]; }).slice(0, 3);
    var none = App.SKILLS.filter(function (k) { return skills[k.id] === null; });
    var recs = '';
    if (weak.length) {
      recs += '<ul class="recs">' + weak.map(function (k) {
        return '<li>' + icon('academy') + '<span><b>' + esc(k.name) + '</b> — ' + skills[k.id] + '%. Қайталау: <a href="' + REC[k.id][0] + '">' + esc(REC[k.id][1]) + '</a></span></li>';
      }).join('') + '</ul>';
    }
    if (none.length) {
      recs += '<p class="muted" style="margin:' + (weak.length ? '10px' : '0') + ' 0 0">Әлі тексерілмеген тақырыптар: ' + none.map(function (k) {
        return '<a href="' + REC[k.id][0] + '">' + esc(k.name) + '</a>';
      }).join(', ') + '.</p>';
    }
    if (!recs) recs = '<p class="muted" style="margin:0">Барлық құзырет бойынша нәтиже 70%-дан жоғары. «Әлем» бөлімінде қиындықты арттырып көріңіз.</p>';
    if ((s.quizWrong || []).length) {
      recs += '<p style="margin:10px 0 0"><a class="btn sm" href="#/quiz/wrong">' + icon('refresh') + ' Тесттегі қателерді қайталау (' + s.quizWrong.length + ')</a></p>';
    }

    var hist = s.attempts.length ? '<table class="board"><thead><tr><th>Күні</th><th>Түрі</th><th>Атауы</th><th class="num">Нәтиже</th></tr></thead><tbody>' +
      s.attempts.slice(0, 15).map(function (a) {
        return '<tr><td>' + esc(a.d) + '</td><td>' + esc(a.k) + '</td><td>' + esc(a.t) + '</td><td class="num"><b>' + esc(a.r) + '</b></td></tr>';
      }).join('') + '</tbody></table>' + (s.attempts.length > 15 ? '<p class="muted small" style="margin:8px 0 0">Соңғы 15 талпыныс көрсетілген.</p>' : '')
      : '<p class="muted" style="margin:0">Әзірге талпыныс жоқ. Тарих алғашқы миссиядан немесе жаттығудан кейін пайда болады.</p>';

    var certBox = ready
      ? '<div class="card tile" style="border-color:var(--ok)"><div class="tile-ic">' + icon('cert') + '</div><div class="tile-body">' +
        '<h3>Оқу сертификаты дайын</h3><p>Барлық шарт орындалды. Атыңызды енгізіп, сертификатты басып шығарыңыз немесе PDF түрінде сақтаңыз.</p>' +
        '<a class="btn primary" href="#/certificate">Сертификатты ашу ' + icon('arrow') + '</a></div></div>'
      : '<div class="card tile"><div class="tile-ic">' + icon('cert') + '</div><div class="tile-body">' +
        '<h3>Оқу сертификатының шарттары</h3>' +
        '<p>' + (scDone === DATA.scenarios.length ? '✔' : '○') + ' Барлық жағдаяттық тапсырманы 70+ ұпаймен өту: <b>' + scDone + ' / ' + DATA.scenarios.length + '</b><br>' +
        ((s.quiz.best || 0) >= 8 ? '✔' : '○') + ' Жедел тесттен 8+ дұрыс жауап: <b>' + (s.quiz.best || 0) + ' / 10</b></p>' +
        '<a class="btn" href="' + (scDone === DATA.scenarios.length ? '#/quiz' : '#/scenarios') + '">Жалғастыру ' + icon('arrow') + '</a></div></div>';

    view.innerHTML =
      '<div class="w-head"><div><div class="kicker">QADAM PROFILE</div><h1>Менің нәтижелерім</h1>' +
      '<p>Оқу нәтижелері осы құрылғының жадында сақталады. Бұл — жұмысқа жарамдылық бағасы емес.</p></div></div>' +

      '<div class="kpis">' +
      '<div class="card kpi"><b>' + mPlays + '</b><span>миссия талпынысы</span></div>' +
      '<div class="card kpi"><b>' + (s.quiz.plays || 0) + '</b><span>тест тапсырылды</span></div>' +
      '<div class="card kpi"><b>' + (avg === null ? '—' : avg + '%') + '</b><span>' + (avg === null ? 'нәтиже: дерек жоқ' : 'орташа нәтиже') + '</span></div>' +
      '<div class="card kpi"><b>' + s.cards.length + '</b><span>қауіп карточкасы</span></div>' +
      '</div>' +

      '<div class="card rank-card" style="margin-top:14px"><div class="rank-ic">' + icon('trophy') + '</div>' +
      '<div class="rank-body"><div class="muted small">Сіздің деңгейіңіз</div><h2 style="margin:0 0 6px">' + esc(rank.name) + '</h2>' +
      '<div class="bar"><div class="bar-fill" style="width:' + Math.min(100, span) + '%"></div></div>' +
      '<div class="muted small" style="margin-top:6px"><b>' + rank.points + '</b> / ' + max + ' ұпай · ' + nextText + '</div></div></div>' +

      '<div class="two-col">' +
      '<div><h2 class="section-title">' + icon('target') + ' Құзыреттер</h2><div class="card">' + skillRows +
      '<p class="muted small" style="margin:12px 0 0">Пайыз нақты жауаптарыңыздан есептеледі. Тексерілмеген тақырып «дерек жоқ» деп көрсетіледі.</p></div></div>' +
      '<div><h2 class="section-title">' + icon('academy') + ' Ұсыныстар</h2><div class="card">' + recs + '</div>' +
      '<h2 class="section-title">' + icon('cert') + ' Оқу сертификаты</h2>' + certBox + '</div>' +
      '</div>' +

      '<h2 class="section-title">' + icon('list') + ' Талпыныстар тарихы</h2><div class="card scroll-x">' + hist + '</div>' +

      '<h2 class="section-title">' + icon('route') + ' Бөлімдер бойынша</h2>' +
      '<div class="card">' +
      progRow('«Әлем» миссиялары', sumBest(missions, s.missions), missions.length * 100, ' ұпай') +
      progRow('Жағдаяттық тапсырмалар', sumBest(DATA.scenarios, s.scenarios), DATA.scenarios.length * 100, ' ұпай') +
      progRow('Қауіпті тап', sumBest(DATA.hazards, s.hazards), DATA.hazards.length * 100, ' ұпай') +
      progRow('ЖҚҚ таңда', sumBest(DATA.ppe.tasks, s.ppe), DATA.ppe.tasks.length * 100, ' ұпай') +
      progRow('Жедел тест', s.quiz.best || 0, 10, ' дұрыс жауап') +
      progRow('Ойын: Қауіпсіз алаң', App.gamePoints(), 100, ' ұпай') +
      progRow('Сөздік', s.learned.length, DATA.glossary.length, ' термин') +
      '</div>' +

      '<h2 class="section-title">' + icon('star') + ' Жетістіктер <span class="muted small">' + s.badges.length + ' / ' + App.BADGES.length + '</span></h2>' +
      '<div class="badges">' + App.BADGES.map(function (b) {
        var got = s.badges.indexOf(b.id) !== -1;
        return '<div class="badge' + (got ? '' : ' locked') + '"><div class="b-ic">' + icon(b.icon) + '</div><b>' + esc(b.name) + '</b><span class="d">' + esc(b.desc) + '</span></div>';
      }).join('') + '</div>' +

      '<h2 class="section-title">' + icon('trophy') + ' Тест рейтингі (осы құрылғыда)</h2>' +
      '<div class="card scroll-x">' + App.quizBoardHtml() + '</div>' +

      '<h2 class="section-title">Профиль баптаулары</h2>' +
      '<div class="card stack">' +
      '<div><label class="label" for="nm">Атыңыз (сертификат пен рейтинг үшін)</label>' +
      '<div class="row"><input class="input" id="nm" maxlength="40" value="' + esc(s.name) + '" placeholder="Аты-жөніңіз" style="flex:1;min-width:200px">' +
      '<button class="btn" id="saveName" type="button">Сақтау</button></div>' +
      '<p class="muted small" style="margin:6px 0 0">Тіркелу қажет емес: дерек тек осы құрылғыда сақталады және ешқайда жіберілмейді.</p></div>' +
      '<div><div class="label">Прогресті көшіру</div><div class="row">' +
      '<button class="btn" id="exp" type="button">' + icon('download') + ' Файлға сақтау</button>' +
      '<label class="btn" for="impFile">' + icon('upload') + ' Файлдан қалпына келтіру</label>' +
      '<input type="file" id="impFile" accept="application/json,.json" hidden>' +
      '<span class="muted small" id="impHint"></span></div></div>' +
      '<div><button class="btn danger" id="reset" type="button">' + icon('refresh') + ' Барлық нәтижені өшіру</button>' +
      '<span class="muted small" id="resetHint" style="margin-left:10px"></span></div>' +
      '</div>';

    view.querySelector('#saveName').addEventListener('click', function () {
      s.name = view.querySelector('#nm').value.trim();
      App.save();
      App.toast('Атыңыз сақталды');
    });

    view.querySelector('#exp').addEventListener('click', function () {
      App.download('aman-qadam-progress.json', App.exportState());
      App.toast('Прогресс файлға сақталды');
    });

    var pending = null;
    view.querySelector('#impFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          JSON.parse(rd.result);
          pending = rd.result;
          view.querySelector('#impHint').innerHTML = 'Қазіргі нәтижелер файлдағымен алмастырылады. <button class="btn sm primary" id="impOk" type="button">Растау</button>';
          view.querySelector('#impOk').addEventListener('click', function () {
            try { App.importState(pending); App.toast('Прогресс қалпына келтірілді'); App.rerender(); }
            catch (err) { view.querySelector('#impHint').textContent = 'Бұл файл AMAN QADAM прогресі емес.'; }
          });
        } catch (err) { view.querySelector('#impHint').textContent = 'Файл оқылмады: бұл JSON емес.'; }
      };
      rd.readAsText(f);
    });

    var armed = false;
    view.querySelector('#reset').addEventListener('click', function () {
      if (!armed) {
        armed = true;
        view.querySelector('#resetHint').textContent = 'Барлық ұпай, тарих, карточка мен рейтинг өшеді. Растау үшін тағы бір рет басыңыз.';
        return;
      }
      App.reset();
      App.toast('Барлық нәтиже өшірілді');
      App.rerender();
    });
  }

  App.route('profile', profile);
  App.route('progress', profile);

  /* ---------- Оқу сертификаты ---------- */
  App.route('certificate', function (view) {
    if (!App.certReady()) { App.go('#/profile'); return; }
    var s = App.state;

    function serial() {
      var d = new Date();
      return 'AQ-' + d.getFullYear() + '-' + String(App.points()).padStart(4, '0');
    }

    function draw() {
      var name = s.name || '';
      view.innerHTML =
        '<div class="pagehead no-print"><a class="back" href="#/profile">' + icon('back') + ' Менің нәтижелерім</a><h1>Оқу сертификаты</h1></div>' +
        '<div class="card no-print" style="margin-bottom:16px"><label class="label" for="nm">Сертификатқа жазылатын аты-жөніңіз</label>' +
        '<div class="row"><input class="input" id="nm" maxlength="40" value="' + esc(name) + '" placeholder="Аты-жөніңіз" style="flex:1;min-width:200px">' +
        '<button class="btn" id="apply" type="button">Қолдану</button>' +
        '<button class="btn primary" id="print" type="button">' + icon('print') + ' Басып шығару / PDF</button></div></div>' +

        '<div class="cert">' +
        '<div class="cert-logo">' + window.ICONS.logo + '</div>' +
        '<div class="c-kicker">AMAN QADAM · қауіпсіз байланыс әлемі</div>' +
        '<h2>ОҚУ СЕРТИФИКАТЫ</h2>' +
        '<div>Осы сертификат</div>' +
        '<div class="c-name">' + (name ? esc(name) : '&nbsp;') + '</div>' +
        '<p class="c-text">AMAN QADAM оқу платформасының алты жағдаяттық тапсырмасын — биіктіктегі жұмыс, кабельдік құдық, электр қауіпсіздігі, талшықты-оптикалық желі, өрт қауіпсіздігі және алғашқы көмек — сәтті өтіп, қорытынды тесттен <b>' + (s.quiz.best || 0) + ' / 10</b> нәтиже көрсеткенін растайды.</p>' +
        '<div class="c-meta"><div><b>' + App.points() + '</b>жиналған ұпай</div><div><b>' + esc(App.rank().name) + '</b>деңгей</div>' +
        '<div><b>' + App.today() + '</b>берілген күні</div><div><b>' + serial() + '</b>нөмірі</div></div>' +
        '<div class="c-note">Мәртебесі: оқу сертификаты. Ол еңбек қауіпсіздігі бойынша ресми нұсқаманы, оқытуды, білім тексеруді және жұмысқа рұқсатты алмастырмайды.</div>' +
        '</div>';

      view.querySelector('#apply').addEventListener('click', function () {
        s.name = view.querySelector('#nm').value.trim();
        App.save();
        draw();
      });
      view.querySelector('#print').addEventListener('click', function () {
        s.name = view.querySelector('#nm').value.trim();
        App.save();
        draw();
        window.print();
      });
    }

    draw();
  });
})();
