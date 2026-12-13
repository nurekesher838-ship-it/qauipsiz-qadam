/* Қауіпсіз қадам — жетістіктер, рейтинг және сертификат */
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

  /* ---------- Жетістіктер ---------- */
  App.route('progress', function (view) {
    var s = App.state;
    var rank = App.rank();
    var max = App.maxPoints();
    var nextText = rank.next
      ? 'Келесі деңгейге («' + rank.next.name + '») дейін ' + (rank.next.min - rank.points) + ' ұпай қалды'
      : 'Сіз ең жоғары деңгейге жеттіңіз';
    var span = rank.next ? (rank.points - rank.min) / (rank.next.min - rank.min) * 100 : 100;
    var ready = App.certReady();
    var scDone = App.scenariosDone();

    var certBox = ready
      ? '<div class="card tile" style="border-color:var(--ok)"><div class="tile-ic">' + icon('cert') + '</div><div class="tile-body">' +
        '<h3>Сертификат дайын</h3><p>Барлық шарт орындалды. Атыңызды енгізіп, сертификатты басып шығарыңыз немесе PDF түрінде сақтаңыз.</p>' +
        '<a class="btn primary" href="#/certificate">Сертификатты ашу ' + icon('arrow') + '</a></div></div>'
      : '<div class="card tile"><div class="tile-ic">' + icon('cert') + '</div><div class="tile-body">' +
        '<h3>Сертификат алу шарттары</h3>' +
        '<p>' + (scDone === DATA.scenarios.length ? '✔' : '○') + ' Барлық сценарийді 70+ ұпаймен өту: <b>' + scDone + ' / ' + DATA.scenarios.length + '</b><br>' +
        ((s.quiz.best || 0) >= 8 ? '✔' : '○') + ' Жедел тесттен 8+ дұрыс жауап: <b>' + (s.quiz.best || 0) + ' / 10</b></p>' +
        '<a class="btn" href="' + (scDone === DATA.scenarios.length ? '#/quiz' : '#/scenarios') + '">Жалғастыру ' + icon('arrow') + '</a></div></div>';

    view.innerHTML =
      '<div class="pagehead"><h1>Жетістіктер</h1><p>Нәтижеңіз осы құрылғының жадында сақталады.</p></div>' +

      '<div class="card rank-card"><div class="rank-ic">' + icon('trophy') + '</div>' +
      '<div class="rank-body"><div class="muted small">Сіздің деңгейіңіз</div><h2 style="margin:0 0 6px">' + esc(rank.name) + '</h2>' +
      '<div class="bar"><div class="bar-fill" style="width:' + Math.min(100, span) + '%"></div></div>' +
      '<div class="muted small" style="margin-top:6px"><b>' + rank.points + '</b> / ' + max + ' ұпай · ' + nextText + '</div></div></div>' +

      '<h2 class="section-title">' + icon('cert') + ' Сертификат</h2>' + certBox +

      '<h2 class="section-title">' + icon('target') + ' Бөлімдер бойынша</h2>' +
      '<div class="card">' +
      progRow('Сценарийлер', sumBest(DATA.scenarios, s.scenarios), DATA.scenarios.length * 100, ' ұпай') +
      progRow('Қауіпті тап', sumBest(DATA.hazards, s.hazards), DATA.hazards.length * 100, ' ұпай') +
      progRow('ЖҚҚ таңда', sumBest(DATA.ppe.tasks, s.ppe), DATA.ppe.tasks.length * 100, ' ұпай') +
      progRow('Жедел тест', s.quiz.best || 0, 10, ' дұрыс жауап') +
      progRow('Ойын: Қауіпсіз алаң', App.gamePoints(), 100, ' ұпай') +
      progRow('Сөздік', s.learned.length, DATA.glossary.length, ' термин') +
      '</div>' +

      '<h2 class="section-title">' + icon('star') + ' Белгілер <span class="muted small">' + s.badges.length + ' / ' + App.BADGES.length + '</span></h2>' +
      '<div class="badges">' + App.BADGES.map(function (b) {
        var got = s.badges.indexOf(b.id) !== -1;
        return '<div class="badge' + (got ? '' : ' locked') + '"><div class="b-ic">' + icon(b.icon) + '</div><b>' + esc(b.name) + '</b><span class="d">' + esc(b.desc) + '</span></div>';
      }).join('') + '</div>' +

      '<h2 class="section-title">' + icon('trophy') + ' Тест рейтингі (осы құрылғыда)</h2>' +
      '<div class="card">' + App.quizBoardHtml() + '</div>' +

      '<h2 class="section-title">Баптаулар</h2>' +
      '<div class="card stack">' +
      '<div><label class="label" for="nm">Атыңыз (сертификат пен рейтинг үшін)</label>' +
      '<div class="row"><input class="input" id="nm" maxlength="40" value="' + esc(s.name) + '" placeholder="Аты-жөніңіз" style="flex:1;min-width:200px">' +
      '<button class="btn" id="saveName" type="button">Сақтау</button></div></div>' +
      '<div><button class="btn danger" id="reset" type="button">' + icon('refresh') + ' Барлық нәтижені өшіру</button>' +
      '<span class="muted small" id="resetHint" style="margin-left:10px"></span></div>' +
      '</div>';

    view.querySelector('#saveName').addEventListener('click', function () {
      s.name = view.querySelector('#nm').value.trim();
      App.save();
      App.toast('Атыңыз сақталды');
    });

    var armed = false;
    view.querySelector('#reset').addEventListener('click', function () {
      if (!armed) {
        armed = true;
        view.querySelector('#resetHint').textContent = 'Барлық ұпай, белгі мен рейтинг өшеді. Растау үшін тағы бір рет басыңыз.';
        return;
      }
      App.reset();
      App.toast('Барлық нәтиже өшірілді');
      App.rerender();
    });
  });

  /* ---------- Сертификат ---------- */
  App.route('certificate', function (view) {
    if (!App.certReady()) { App.go('#/progress'); return; }
    var s = App.state;

    function serial() {
      var d = new Date();
      return 'QQ-' + d.getFullYear() + '-' + String(App.points()).padStart(4, '0');
    }

    function draw() {
      var name = s.name || '';
      view.innerHTML =
        '<div class="pagehead no-print"><a class="back" href="#/progress">' + icon('back') + ' Жетістіктер</a><h1>Сертификат</h1></div>' +
        '<div class="card no-print" style="margin-bottom:16px"><label class="label" for="nm">Сертификатқа жазылатын аты-жөніңіз</label>' +
        '<div class="row"><input class="input" id="nm" maxlength="40" value="' + esc(name) + '" placeholder="Аты-жөніңіз" style="flex:1;min-width:200px">' +
        '<button class="btn" id="apply" type="button">Қолдану</button>' +
        '<button class="btn primary" id="print" type="button">' + icon('print') + ' Басып шығару / PDF</button></div></div>' +

        '<div class="cert">' +
        '<div class="cert-logo">' + window.ICONS.logo + '</div>' +
        '<div class="c-kicker">«Қауіпсіз қадам» еңбек қауіпсіздігі тренажері</div>' +
        '<h2>СЕРТИФИКАТ</h2>' +
        '<div>Осы сертификат</div>' +
        '<div class="c-name">' + (name ? esc(name) : '&nbsp;') + '</div>' +
        '<p class="c-text">«Қауіпсіз қадам» тренажерінің барлық алты сценарийін — биіктіктегі жұмыс, кабельдік құдық, электр қауіпсіздігі, талшықты-оптикалық желі, өрт қауіпсіздігі және алғашқы көмек — сәтті өтіп, қорытынды тесттен <b>' + (s.quiz.best || 0) + ' / 10</b> нәтиже көрсеткенін растайды.</p>' +
        '<div class="c-meta"><div><b>' + App.points() + '</b>жиналған ұпай</div><div><b>' + esc(App.rank().name) + '</b>деңгей</div>' +
        '<div><b>' + App.today() + '</b>берілген күні</div><div><b>' + serial() + '</b>нөмірі</div></div>' +
        '<div class="c-note">Бұл — оқу тренажерінің сертификаты. Ол еңбек қауіпсіздігі бойынша ресми нұсқаманы, оқытуды және білім тексеруді алмастырмайды.</div>' +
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
