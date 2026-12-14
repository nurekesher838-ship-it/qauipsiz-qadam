/* AMAN QADAM — сөздік: карточкалар және тізім */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;

  App.route('glossary', function (view) {
    var mode = 'cards', cat = 'all', query = '';
    var deck = [], pos = 0, flipped = false;

    function isLearned(kk) { return App.state.learned.indexOf(kk) !== -1; }

    function pool() {
      return DATA.glossary.filter(function (g) { return cat === 'all' || g.c === cat; });
    }

    function buildDeck() {
      var p = pool();
      var todo = p.filter(function (g) { return !isLearned(g.kk); });
      deck = App.shuffle(todo.length ? todo : p);
      pos = 0; flipped = false;
    }

    function chips() {
      var cats = [['all', 'Барлығы']].concat(Object.keys(DATA.glossaryCats).map(function (k) { return [k, DATA.glossaryCats[k]]; }));
      return '<div class="chips" role="group" aria-label="Тақырып">' + cats.map(function (c) {
        return '<button type="button" class="chip' + (cat === c[0] ? ' on' : '') + '" data-cat="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div>';
    }

    function cardsHtml() {
      var p = pool();
      var learnedHere = p.filter(function (g) { return isLearned(g.kk); }).length;
      if (!deck.length) return '<p class="muted">Бұл тақырыпта термин жоқ.</p>';
      var g = deck[pos];
      var allDone = learnedHere === p.length;
      return '<p class="muted center" style="margin-top:14px">Үйренілді: <b>' + learnedHere + ' / ' + p.length + '</b>' +
        (allDone ? ' · осы тақырып толық меңгерілді, қайталап жатырсыз' : '') + '</p>' +
        '<div class="flash' + (flipped ? ' flipped' : '') + '" id="flash">' +
        '<button type="button" class="flash-inner" id="flip" aria-label="Карточканы аудару">' +
        '<span class="flash-face flash-front"><span class="term">' + esc(g.kk) + '</span><span class="hint">Аудармасын көру үшін басыңыз</span></span>' +
        '<span class="flash-face flash-back"><span class="ru">' + esc(g.ru) + '</span><span class="def">' + esc(g.d) + '</span>' +
        (isLearned(g.kk) ? '<span class="tag ok" style="margin-top:12px">' + icon('check') + ' үйренілген</span>' : '') + '</span>' +
        '</button></div>' +
        '<div class="flash-ctrl"><button type="button" class="btn" id="later">Әлі білмеймін</button>' +
        '<button type="button" class="btn primary" id="know">' + icon('check') + ' Білемін</button></div>' +
        '<p class="muted small center" style="margin-top:10px">' + (pos + 1) + ' / ' + deck.length + '</p>';
    }

    function listHtml() {
      var q = query.trim().toLowerCase();
      var items = pool().filter(function (g) {
        return !q || g.kk.toLowerCase().indexOf(q) !== -1 || g.ru.toLowerCase().indexOf(q) !== -1;
      });
      if (!items.length) return '<p class="muted" style="margin-top:14px">Ештеңе табылмады.</p>';
      return '<div class="gl-list">' + items.map(function (g) {
        return '<div class="gl-item"><span class="kk">' + esc(g.kk) + (isLearned(g.kk) ? ' <span class="got">' + icon('check') + '</span>' : '') + '</span>' +
          '<span class="ru">' + esc(g.ru) + '</span><span class="def">' + esc(g.d) + '</span></div>';
      }).join('') + '</div>';
    }

    function drawBody() {
      var body = view.querySelector('#body');
      body.innerHTML = mode === 'cards' ? cardsHtml() : listHtml();
      if (mode !== 'cards' || !deck.length) return;

      body.querySelector('#flip').addEventListener('click', function () {
        flipped = !flipped;
        body.querySelector('#flash').classList.toggle('flipped', flipped);
      });
      body.querySelector('#know').addEventListener('click', function () {
        var g = deck[pos];
        if (!isLearned(g.kk)) { App.state.learned.push(g.kk); App.save(); }
        next();
      });
      body.querySelector('#later').addEventListener('click', next);
    }

    function next() {
      pos += 1; flipped = false;
      if (pos >= deck.length) { buildDeck(); }
      drawBody();
    }

    function draw() {
      view.innerHTML =
        '<div class="pagehead"><a class="back" href="#/academy">' + icon('back') + ' Академия</a><h1>Сөздік</h1><p>Еңбек қауіпсіздігінің ' + DATA.glossary.length + ' термині қазақ тілінде. Карточканы аударып, орысша баламасы мен түсіндірмесін көріңіз.</p></div>' +
        '<div class="row between" style="margin-bottom:12px">' +
        '<div class="chips" role="group" aria-label="Көрініс">' +
        '<button type="button" class="chip' + (mode === 'cards' ? ' on' : '') + '" data-mode="cards">' + 'Карточкалар</button>' +
        '<button type="button" class="chip' + (mode === 'list' ? ' on' : '') + '" data-mode="list">Тізім</button></div>' +
        '</div>' + chips() +
        (mode === 'list' ? '<div class="search" style="margin-top:12px">' + icon('search') + '<input class="input" id="q" type="search" placeholder="Терминді іздеу (қазақша немесе орысша)" aria-label="Терминді іздеу" value="' + esc(query) + '"></div>' : '') +
        '<div id="body"></div>';

      Array.prototype.forEach.call(view.querySelectorAll('[data-mode]'), function (b) {
        b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); if (mode === 'cards') buildDeck(); draw(); });
      });
      Array.prototype.forEach.call(view.querySelectorAll('[data-cat]'), function (b) {
        b.addEventListener('click', function () { cat = b.getAttribute('data-cat'); buildDeck(); draw(); });
      });
      var q = view.querySelector('#q');
      if (q) q.addEventListener('input', function () { query = q.value; drawBody(); });
      drawBody();
    }

    buildDeck();
    draw();
  });
})();
