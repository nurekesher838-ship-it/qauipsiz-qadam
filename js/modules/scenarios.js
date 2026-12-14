/* AMAN QADAM — сценарийлер: тізім және өту қозғалтқышы */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  var LETTERS = ['А', 'Ә', 'Б', 'В'];

  function levelClass(v) { return v >= 70 ? 'ok' : (v >= 40 ? 'warn' : 'bad'); }

  /* ---------- Тізім ---------- */
  App.route('scenarios', function (view) {
    var st = App.state.scenarios;
    var cards = DATA.scenarios.map(function (sc) {
      var rec = st[sc.id];
      var tag = '<span class="tag">Әлі өтілмеген</span>';
      if (rec && rec.plays) {
        tag = rec.best >= 70
          ? '<span class="tag ok">' + icon('check') + ' Ең жақсы нәтиже: ' + rec.best + '</span>'
          : '<span class="tag warn">Ең жақсы нәтиже: ' + rec.best + ' · қайталаңыз</span>';
      }
      return '<a class="card sc-card" href="#/scenario/' + sc.id + '">' +
        '<div class="sc-top"><div class="tile-ic big">' + icon(sc.icon) + '</div><h3>' + esc(sc.title) + '</h3></div>' +
        '<p>' + esc(sc.sub) + '</p>' +
        '<div class="row between">' + tag + '<span class="muted small">' + sc.len + ' қадам</span></div>' +
        '</a>';
    }).join('');

    view.innerHTML =
      '<div class="pagehead"><a class="back" href="#/academy">' + icon('back') + ' Академия</a><h1>Жағдаяттық тапсырмалар</h1>' +
      '<p>Нақты жұмыс жағдайына түсіп, шешім қабылдаңыз. Әр таңдаудың салдары бар: қауіпсіздік деңгейін 70-тен төмен түсірмеңіз.</p></div>' +
      '<div class="grid">' + cards + '</div>';
  });

  /* ---------- Өту ---------- */
  App.route('scenario', function (view, args) {
    var sc = DATA.scenarios.filter(function (x) { return x.id === args[0]; })[0];
    if (!sc) { App.go('#/scenarios'); return; }

    var run = { stepId: sc.start, safety: 100, n: 1, log: [], fatal: false };

    function head() {
      return '<div class="pagehead"><a class="back" href="#/scenarios">' + icon('back') + ' Сценарийлер</a>' +
        '<h1>' + esc(sc.title) + '</h1></div>';
    }

    function meter() {
      return '<div class="meter"><span class="small muted">Қауіпсіздік деңгейі</span>' +
        '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + run.safety + '">' +
        '<div class="bar-fill ' + levelClass(run.safety) + '" style="width:' + run.safety + '%"></div></div>' +
        '<span class="meter-val">' + run.safety + '%</span></div>';
    }

    function intro() {
      view.innerHTML = '<div class="play">' + head() +
        '<div class="card">' +
        '<div class="intro-art">' + icon(sc.icon) + '</div>' +
        '<p class="situation">' + esc(sc.intro) + '</p>' +
        '<p class="muted">Алда ' + sc.len + ' қадам бар. Әр қадамда бір шешім таңдайсыз. Қате шешім қауіпсіздік деңгейін төмендетеді, ал өрескел қате жазатайым оқиғамен аяқталады.</p>' +
        '<button class="btn primary" id="go" type="button">Бастау ' + icon('arrow') + '</button>' +
        '</div></div>';
      view.querySelector('#go').addEventListener('click', step);
    }

    function step() {
      var s = sc.steps[run.stepId];
      var order = App.shuffle(s.choices.map(function (_, i) { return i; }));
      view.innerHTML = '<div class="play">' + head() + meter() +
        '<div class="card">' +
        '<div class="step-no">' + run.n + '-қадам</div>' +
        '<p class="situation">' + esc(s.text) + '</p>' +
        '<div class="choices">' + order.map(function (ci, k) {
          return '<button type="button" class="choice" data-i="' + ci + '"><span class="letter">' + LETTERS[k] + '</span><span>' + esc(s.choices[ci].t) + '</span></button>';
        }).join('') + '</div>' +
        '<div id="fb" aria-live="polite"></div>' +
        '</div></div>';

      var btns = Array.prototype.slice.call(view.querySelectorAll('.choice'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () { pick(s, +b.getAttribute('data-i'), btns); });
      });
      window.scrollTo(0, 0);
    }

    function pick(s, ci, btns) {
      var c = s.choices[ci];
      var right = s.choices.filter(function (x) { return x.ok; })[0];
      var before = run.safety;

      if (c.fatal) { run.safety = Math.max(0, run.safety - 60); run.fatal = true; }
      else if (!c.ok) { run.safety = Math.max(0, run.safety + (c.d || 0)); }

      run.log.push({ text: s.text, picked: c.t, ok: !!c.ok, fatal: !!c.fatal, right: right ? right.t : '', rule: s.rule, n: run.n });

      btns.forEach(function (b) {
        var i = +b.getAttribute('data-i');
        b.disabled = true;
        if (i === ci) b.className = 'choice picked ' + (c.ok ? 'ok' : 'bad');
        else if (s.choices[i].ok) b.className = 'choice reveal';
        else b.className = 'choice dim';
      });

      var last = c.fatal || c.next === 'end';
      var title = c.ok ? 'Дұрыс шешім' : (c.fatal ? 'Жазатайым оқиға' : 'Қауіпті шешім');
      var delta = run.safety - before;

      view.querySelector('.meter').outerHTML = meter();
      view.querySelector('#fb').innerHTML =
        '<div class="feedback ' + (c.ok ? 'ok' : 'bad') + '">' +
        '<h3>' + icon(c.ok ? 'check' : 'alert') + ' ' + title +
        (delta ? ' <span class="tag bad">' + delta + '%</span>' : '') + '</h3>' +
        '<p>' + esc(c.r) + '</p>' +
        '<div class="rule"><b>Ереже</b>' + esc(s.rule) + '</div>' +
        '<button class="btn primary" id="next" type="button" style="margin-top:14px">' +
        (last ? 'Нәтижені көру' : 'Жалғастыру') + ' ' + icon('arrow') + '</button>' +
        '</div>';

      var nextBtn = view.querySelector('#next');
      nextBtn.addEventListener('click', function () {
        if (last) { finish(); return; }
        run.stepId = c.next; run.n += 1; step();
      });
      nextBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      nextBtn.focus({ preventScroll: true });
    }

    function finish() {
      var score = run.safety;
      var passed = !run.fatal && score >= 70;
      var isBest = App.record('scenarios', sc.id, score);
      var mistakes = run.log.filter(function (l) { return !l.ok; });

      var verdict, vText, cls;
      if (run.fatal) { verdict = 'Жазатайым оқиға болды'; vText = 'Өмірде екінші мүмкіндік болмауы мүмкін. Тренажерде бар — қайта өтіп көріңіз.'; cls = 'bad'; }
      else if (score >= 90) { verdict = 'Тамаша!'; vText = 'Сіз жұмысты қауіпсіз орындадыңыз. Нағыз кәсіби маманның әрекеті.'; cls = 'ok'; }
      else if (score >= 70) { verdict = 'Жақсы нәтиже'; vText = 'Жұмыс аяқталды, бірақ бірнеше қауіпті шешім болды. Төмендегі талдауды қараңыз.'; cls = 'ok'; }
      else { verdict = 'Қайталау қажет'; vText = 'Қауіпті шешімдер тым көп. Ережелерді оқып шығып, қайта өтіңіз.'; cls = 'warn'; }

      var C = 2 * Math.PI * 52;
      var color = cls === 'ok' ? 'var(--ok)' : (cls === 'warn' ? '#f29d1d' : 'var(--bad)');
      var ring = '<div class="result-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" stroke-width="12"/>' +
        '<circle cx="60" cy="60" r="52" fill="none" stroke="' + color + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (C * score / 100).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>' +
        '<div class="val"><span class="result-score">' + score + '</span><small>100 ұпайдан</small></div></div>';

      var list = mistakes.length
        ? '<ul class="mistakes">' + mistakes.map(function (m) {
            return '<li><div class="q">' + m.n + '-қадам. ' + esc(m.text) + '</div>' +
              '<div class="a">' + icon('cross') + ' Сіздің таңдауыңыз: ' + esc(m.picked) + '</div>' +
              '<div class="a ok">' + icon('check') + ' Дұрысы: ' + esc(m.right) + '</div>' +
              '<div class="r">' + esc(m.rule) + '</div></li>';
          }).join('') + '</ul>'
        : '<p class="muted">Бірде-бір қате жоқ. Барлық шешім дұрыс қабылданды.</p>';

      var idx = DATA.scenarios.indexOf(sc);
      var nextSc = DATA.scenarios[idx + 1];

      view.innerHTML = '<div class="play">' + head() +
        '<div class="card center">' + ring +
        '<h2>' + verdict + '</h2><p class="muted">' + vText + '</p>' +
        (isBest && score > 0 ? '<p><span class="tag ok">' + icon('star') + ' Жаңа жеке рекорд</span></p>' : '') +
        '<div class="row" style="justify-content:center">' +
        '<button class="btn' + (passed ? '' : ' primary') + '" id="again" type="button">' + icon('refresh') + ' Қайта өту</button>' +
        (passed && nextSc ? '<a class="btn primary" href="#/scenario/' + nextSc.id + '">Келесі сценарий ' + icon('arrow') + '</a>' : '') +
        (passed && !nextSc ? '<a class="btn primary" href="#/academy">Жаттығуларға өту ' + icon('arrow') + '</a>' : '') +
        '</div></div>' +
        '<h2 class="section-title">Қателерді талдау</h2><div class="card">' + list + '</div>' +
        '</div>';

      view.querySelector('#again').addEventListener('click', function () {
        run = { stepId: sc.start, safety: 100, n: 1, log: [], fatal: false };
        step();
      });
      window.scrollTo(0, 0);
    }

    intro();
  });
})();
