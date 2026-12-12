/* Қауіпсіз қадам — жедел тест: 10 кездейсоқ сұрақ, 5 минут, рейтинг */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  var COUNT = 10, LIMIT = 300;
  var LETTERS = ['А', 'Ә', 'Б', 'В'];

  function boardHtml() {
    var b = App.state.board;
    if (!b.length) return '<p class="muted">Рейтинг әзірге бос. Бірінші болыңыз!</p>';
    return '<table class="board"><thead><tr><th>#</th><th>Аты</th><th class="num">Нәтиже</th><th class="num">Уақыт</th><th class="num">Күні</th></tr></thead><tbody>' +
      b.map(function (r, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td class="num"><b>' + r.score + '</b> / ' + COUNT +
          '</td><td class="num">' + App.fmtTime(r.time) + '</td><td class="num">' + esc(r.date) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  App.quizBoardHtml = boardHtml;

  App.route('quiz', function (view) {
    var qs, idx, right, left, timer, log, startedAt;

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    App.onLeave(stop);

    function head() {
      return '<div class="pagehead"><a class="back" href="#/train">' + icon('back') + ' Жаттығу</a><h1>Жедел тест</h1></div>';
    }

    function intro() {
      view.innerHTML = '<div class="play">' + head() +
        '<div class="card">' +
        '<p class="situation">' + COUNT + ' сұрақ, ' + (LIMIT / 60) + ' минут. Сұрақтар ' + DATA.quiz.length + ' сұрақтық қордан кездейсоқ іріктеледі, сондықтан әр жолы жаңа жинақ шығады.</p>' +
        '<ul class="muted"><li>Әр сұрақтың бір ғана дұрыс жауабы бар.</li><li>Жауап бергеннен кейін түсіндірме көрсетіледі.</li>' +
        '<li>Сертификат алу үшін кемінде 8 дұрыс жауап қажет.</li></ul>' +
        '<div class="row"><button class="btn primary" id="go" type="button">Тестті бастау ' + icon('arrow') + '</button>' +
        '<span class="tag">Ең жақсы нәтиже: ' + (App.state.quiz.best || 0) + ' / ' + COUNT + '</span></div>' +
        '</div>' +
        '<h2 class="section-title">' + icon('trophy') + ' Рейтинг (осы құрылғыда)</h2><div class="card">' + boardHtml() + '</div>' +
        '</div>';
      view.querySelector('#go').addEventListener('click', begin);
    }

    function begin() {
      qs = App.shuffle(DATA.quiz).slice(0, COUNT);
      idx = 0; right = 0; left = LIMIT; log = []; startedAt = Date.now();
      stop();
      timer = setInterval(function () {
        left -= 1;
        var t = view.querySelector('#timer');
        if (t) { t.innerHTML = icon('clock') + ' ' + App.fmtTime(left); t.className = 'tag' + (left <= 30 ? ' bad' : ''); }
        if (left <= 0) finish(true);
      }, 1000);
      ask();
    }

    function ask() {
      var q = qs[idx];
      var order = App.shuffle([0, 1, 2, 3]);
      view.innerHTML = '<div class="play">' + head() +
        '<div class="q-head"><span class="tag">' + (idx + 1) + ' / ' + COUNT + '</span>' +
        '<div class="bar"><div class="bar-fill" style="width:' + (idx / COUNT * 100) + '%"></div></div>' +
        '<span class="tag' + (left <= 30 ? ' bad' : '') + '" id="timer">' + icon('clock') + ' ' + App.fmtTime(left) + '</span></div>' +
        '<div class="card">' +
        '<div class="step-no">' + esc(DATA.quizTopics[q.t]) + '</div>' +
        '<p class="q-text">' + esc(q.q) + '</p>' +
        '<div class="choices">' + order.map(function (ai, k) {
          return '<button type="button" class="choice" data-i="' + ai + '"><span class="letter">' + LETTERS[k] + '</span><span>' + esc(q.a[ai]) + '</span></button>';
        }).join('') + '</div><div id="fb" aria-live="polite"></div></div></div>';

      var btns = Array.prototype.slice.call(view.querySelectorAll('.choice'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var ai = +b.getAttribute('data-i');
          var ok = ai === 0;
          if (ok) right += 1;
          log.push({ q: q, picked: ai, ok: ok });
          btns.forEach(function (x) {
            var i = +x.getAttribute('data-i');
            x.disabled = true;
            if (x === b) x.className = 'choice picked ' + (ok ? 'ok' : 'bad');
            else if (i === 0) x.className = 'choice reveal';
            else x.className = 'choice dim';
          });
          var last = idx === COUNT - 1;
          view.querySelector('#fb').innerHTML = '<div class="feedback ' + (ok ? 'ok' : 'bad') + '">' +
            '<h3>' + icon(ok ? 'check' : 'cross') + ' ' + (ok ? 'Дұрыс' : 'Қате') + '</h3><p>' + esc(q.e) + '</p>' +
            '<button class="btn primary" id="next" type="button">' + (last ? 'Нәтижені көру' : 'Келесі сұрақ') + ' ' + icon('arrow') + '</button></div>';
          var nb = view.querySelector('#next');
          nb.addEventListener('click', function () { if (last) finish(false); else { idx += 1; ask(); } });
          nb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          nb.focus({ preventScroll: true });
        });
      });
      window.scrollTo(0, 0);
    }

    function finish(timeout) {
      stop();
      var spent = Math.min(LIMIT, Math.round((Date.now() - startedAt) / 1000));
      var s = App.state;
      s.quiz.plays = (s.quiz.plays || 0) + 1;
      var isBest = right > (s.quiz.best || 0);
      if (isBest) s.quiz.best = right;
      App.save();

      var wrong = log.filter(function (l) { return !l.ok; });
      var verdict = right >= 9 ? 'Тамаша нәтиже!' : (right >= 8 ? 'Жақсы! Сертификат шарты орындалды' : (right >= 5 ? 'Жаман емес, бірақ қайталау керек' : 'Тақырыптарды қайта оқып шығыңыз'));
      var C = 2 * Math.PI * 52;
      var color = right >= 8 ? 'var(--ok)' : (right >= 5 ? '#f29d1d' : 'var(--bad)');

      view.innerHTML = '<div class="play">' + head() +
        '<div class="card center">' +
        '<div class="result-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" stroke-width="12"/>' +
        '<circle cx="60" cy="60" r="52" fill="none" stroke="' + color + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (C * right / COUNT).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>' +
        '<div class="val"><span class="result-score">' + right + '</span><small>' + COUNT + ' сұрақтан</small></div></div>' +
        '<h2>' + verdict + '</h2>' +
        '<p class="muted">' + (timeout ? 'Уақыт бітті. ' : '') + 'Жұмсалған уақыт: ' + App.fmtTime(spent) +
        (isBest ? ' · <span class="tag ok">' + icon('star') + ' жаңа рекорд</span>' : '') + '</p>' +
        '<div class="row" style="justify-content:center;max-width:460px;margin:0 auto">' +
        '<input class="input" id="nm" maxlength="30" placeholder="Атыңыз (рейтинг үшін)" value="' + esc(s.name) + '" style="flex:1;min-width:180px" aria-label="Атыңыз">' +
        '<button class="btn primary" id="saveBoard" type="button">Рейтингке жазу</button></div>' +
        '<div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="again" type="button">' + icon('refresh') + ' Қайта тапсыру</button>' +
        '<a class="btn" href="#/progress">Жетістіктер ' + icon('arrow') + '</a></div>' +
        '</div>' +
        '<h2 class="section-title">Қате жауаптарды талдау</h2><div class="card">' +
        (wrong.length ? '<ul class="mistakes">' + wrong.map(function (w) {
          return '<li><div class="q">' + esc(w.q.q) + '</div>' +
            '<div class="a">' + icon('cross') + ' ' + esc(w.q.a[w.picked]) + '</div>' +
            '<div class="a ok">' + icon('check') + ' ' + esc(w.q.a[0]) + '</div>' +
            '<div class="r">' + esc(w.q.e) + '</div></li>';
        }).join('') + '</ul>' : '<p class="muted">Қате жоқ' + (log.length < COUNT ? ', бірақ барлық сұраққа жауап беріп үлгермедіңіз.' : '. Барлық жауап дұрыс!') + '</p>') +
        '</div>' +
        '<h2 class="section-title">' + icon('trophy') + ' Рейтинг (осы құрылғыда)</h2><div class="card" id="board">' + boardHtml() + '</div>' +
        '</div>';

      view.querySelector('#again').addEventListener('click', begin);
      var saveBtn = view.querySelector('#saveBoard');
      saveBtn.addEventListener('click', function () {
        var name = view.querySelector('#nm').value.trim();
        if (!name) { view.querySelector('#nm').focus(); App.toast('Алдымен атыңызды жазыңыз'); return; }
        s.name = name;
        s.board.push({ name: name, score: right, time: spent, date: App.today() });
        s.board.sort(function (a, b) { return b.score - a.score || a.time - b.time; });
        s.board = s.board.slice(0, 10);
        App.save();
        view.querySelector('#board').innerHTML = boardHtml();
        saveBtn.disabled = true;
        saveBtn.textContent = 'Жазылды';
      });
      window.scrollTo(0, 0);
    }

    intro();
  });
})();
