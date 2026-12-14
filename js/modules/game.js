/* AMAN QADAM — «Қауіпсіз алаң» ойыны.
   Ойыншы — ауысым шебері: алаңда пайда болған қауіпті уақыт біткенше дұрыс құралмен жояды. */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  var RING = 289; // шеңбердің ұзындығы (r = 46)

  /* Деңгейге қарай қиындық */
  function ttlFor(level) { return Math.max(4.5, 10 - (level - 1)); }            // қауіпті жоюға берілетін уақыт, с
  function spawnFor(level) { return Math.max(1.3, 3.4 - (level - 1) * 0.4); }  // жаңа қауіптің жиілігі, с
  function maxActive(level) { return Math.min(4, 1 + level); }                   // бір мезгілдегі қауіп саны

  App.gamePoints = function () { return Math.min(100, Math.floor((App.state.game.best || 0) / 40)); };

  App.route('game', function (view) {
    var G = DATA.game;
    var toolById = {};
    G.tools.forEach(function (t) { toolById[t.id] = t; });

    var mode = 'intro';   // intro | play | pause | ending | over
    var timer = 0, last = 0, st = null;

    /* Цикл таймермен жүреді: requestAnimationFrame фондық қойындыда баяулап қалады */
    function stopLoop() { if (timer) { clearInterval(timer); timer = 0; } }
    function startLoop() { stopLoop(); last = performance.now(); timer = setInterval(loop, 33); }

    function onKey(e) {
      if (mode !== 'play' && mode !== 'pause') return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') { togglePause(); return; }
      if (mode !== 'play') return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= G.tools.length) { e.preventDefault(); pickTool(G.tools[n - 1].id); }
    }
    function onVis() { if (document.hidden && mode === 'play') togglePause(); }

    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    App.onLeave(function () {
      stopLoop();
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
    });

    function head() {
      return '<div class="pagehead"><a class="back" href="#/academy">' + icon('back') + ' Академия</a><h1>Ойын: Қауіпсіз алаң</h1></div>';
    }

    /* ---------- Кіріспе ---------- */
    function intro() {
      mode = 'intro';
      stopLoop();
      var best = App.state.game.best || 0;
      view.innerHTML = head() +
        '<div class="card" style="max-width:760px">' +
        '<div class="intro-art">' + icon('gamepad') + '</div>' +
        '<p class="situation">Сіз — ауысым шеберісіз. Алаңның алты нүктесінде бригада жұмыс істеп жатыр, ал қауіпті жағдай кез келген сәтте туындайды. Уақыт біткенше оны <b>дұрыс шарамен</b> жойыңыз — әйтпесе жазатайым оқиға болады.</p>' +
        '<ul class="muted">' +
        '<li>Қауіп белгісін басыңыз, сосын құралды таңдаңыз (керісінше ретпен де болады).</li>' +
        '<li>Шеңбер — қалған уақыт. Ол таусылса, бір «өмір» жоғалады; барлығы — үшеу.</li>' +
        '<li>Қате құрал уақытты қысқартады және комбоны үзеді.</li>' +
        '<li>Қатарынан дұрыс шешім — комбо: ұпай көбейеді.</li>' +
        '<li>Әр деңгейде қауіп жиілейді және жаңа түрлері қосылады. Кейде ең дұрыс шара — жұмысты тоқтату.</li>' +
        '</ul>' +
        '<div class="g-legend">' + G.tools.map(function (t) {
          return '<span class="g-leg">' + icon(t.icon) + esc(t.name) + '</span>';
        }).join('') + '</div>' +
        '<div class="row" style="margin-top:16px"><button class="btn primary" id="go" type="button">Ойынды бастау ' + icon('arrow') + '</button>' +
        '<span class="tag">Рекорд: ' + best + '</span></div>' +
        '</div>';
      view.querySelector('#go').addEventListener('click', play);
    }

    /* ---------- Ойын экраны ---------- */
    function play() {
      st = {
        score: 0, lives: 3, combo: 0, bestCombo: 0, level: 1,
        fixed: 0, wrong: 0, missed: 0,
        active: {},        // нүкте id -> қауіп
        lastAt: {},        // нүктеде соңғы шыққан қауіп
        selTool: null, selHaz: null,
        spawnIn: 0.9,
        review: [], reviewIds: {}
      };

      view.innerHTML = head() +
        '<div class="g-hud">' +
        '<span class="g-hearts" id="gHearts" aria-label="Қалған өмір"></span>' +
        '<span class="tag" id="gLevel"></span><span class="tag" id="gCombo"></span>' +
        '<span class="spacer"></span>' +
        '<span class="g-score"><b id="gScore">0</b> ұпай</span>' +
        '<button class="btn sm" id="gPause" type="button" aria-label="Үзіліс">' + icon('pause') + '</button>' +
        '</div>' +
        '<div class="g-stage" id="gStage">' + G.svg +
        '<div class="g-layer" id="gLayer"></div>' +
        '<div class="g-overlay" id="gOverlay" hidden><h2>Үзіліс</h2><button class="btn accent" id="gResume" type="button">Жалғастыру</button>' +
        '<button class="btn sm" id="gQuit" type="button">Ойынды аяқтау</button></div>' +
        '</div>' +
        '<div class="g-tip" id="gTip" aria-live="polite"></div>' +
        '<div class="g-tools" id="gTools" role="group" aria-label="Құралдар">' + G.tools.map(function (t, i) {
          return '<button type="button" class="g-tool" data-tool="' + t.id + '" aria-pressed="false"><kbd>' + (i + 1) + '</kbd>' +
            icon(t.icon) + '<span>' + esc(t.name) + '</span></button>';
        }).join('') + '</div>';

      Array.prototype.forEach.call(view.querySelectorAll('.g-tool'), function (b) {
        b.addEventListener('click', function () { if (mode === 'play') pickTool(b.getAttribute('data-tool')); });
      });
      view.querySelector('#gPause').addEventListener('click', togglePause);
      view.querySelector('#gResume').addEventListener('click', togglePause);
      view.querySelector('#gQuit').addEventListener('click', finish);

      tip('', 'Қауіп пайда болғанда оны басып, сәйкес құралды таңдаңыз.');
      hud();
      mode = 'play';
      startLoop();
    }

    function hud() {
      var h = '';
      for (var i = 0; i < 3; i++) h += '<span class="ic' + (i < st.lives ? '' : ' lost') + '">' + window.ICONS.heart + '</span>';
      view.querySelector('#gHearts').innerHTML = h;
      view.querySelector('#gLevel').textContent = st.level + '-деңгей';
      var mult = multFor(st.combo);
      var c = view.querySelector('#gCombo');
      c.textContent = 'Комбо ×' + mult;
      c.className = 'tag' + (mult > 1 ? ' ok' : '');
      view.querySelector('#gScore').textContent = st.score;
    }

    function multFor(combo) { return 1 + Math.min(4, Math.floor(combo / 3)) * 0.5; }

    function tip(kind, html) {
      var el = view.querySelector('#gTip');
      if (!el) return;
      el.className = 'g-tip ' + (kind || '');
      el.innerHTML = (kind === 'ok' ? icon('check') : (kind === 'bad' ? icon('alert') : icon('bulb'))) + '<span>' + html + '</span>';
    }

    function togglePause() {
      if (mode === 'play') {
        mode = 'pause';
        view.querySelector('#gOverlay').hidden = false;
      } else if (mode === 'pause') {
        mode = 'play';
        view.querySelector('#gOverlay').hidden = true;
        last = performance.now();
      }
    }

    /* ---------- Ойын циклі ---------- */
    function loop() {
      var now = performance.now();
      var dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      if (mode === 'play') update(dt);
    }

    function update(dt) {
      st.spawnIn -= dt;
      if (st.spawnIn <= 0) {
        var live = Object.keys(st.active).filter(function (k) { return !st.active[k].done; }).length;
        if (live < maxActive(st.level) && spawn()) st.spawnIn = spawnFor(st.level) * (0.8 + Math.random() * 0.4);
        else st.spawnIn = 0.3;
      }
      Object.keys(st.active).forEach(function (k) {
        var h = st.active[k];
        if (h.done || mode !== 'play') return;
        h.left -= dt;
        var f = Math.max(0, h.left / h.ttl);
        h.fg.style.strokeDashoffset = (RING * (1 - f)).toFixed(1);
        h.fg.style.stroke = f > 0.5 ? '#17865f' : (f > 0.25 ? '#f29d1d' : '#c9283a');
        if (h.left <= 0) incident(h);
      });
    }

    function spawn() {
      var options = [];
      G.stations.forEach(function (s) {
        if (st.active[s.id]) return;
        var list = G.hazards.filter(function (h) { return h.st === s.id && h.lvl <= st.level; });
        if (!list.length) return;
        var fresh = list.filter(function (h) { return h.id !== st.lastAt[s.id]; });
        options.push({ s: s, list: fresh.length ? fresh : list });
      });
      if (!options.length) return false;
      var o = options[Math.floor(Math.random() * options.length)];
      var def = o.list[Math.floor(Math.random() * o.list.length)];
      st.lastAt[o.s.id] = def.id;

      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'g-haz la-' + o.s.la + ' al-' + o.s.al;
      el.style.left = o.s.x + '%';
      el.style.top = o.s.y + '%';
      el.setAttribute('aria-label', o.s.name + ': ' + def.label);
      el.innerHTML = '<svg class="g-ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="46"/><circle class="fg" cx="50" cy="50" r="46"/></svg>' +
        '<span class="g-haz-ic">' + (window.ICONS[def.ic] || '') + '</span>' +
        '<span class="g-haz-l">' + esc(def.label) + '</span>';
      var h = { def: def, s: o.s, el: el, fg: el.querySelector('.fg'), ttl: ttlFor(st.level), left: ttlFor(st.level), done: false };
      el.addEventListener('click', function () { if (mode === 'play') pickHaz(h); });
      view.querySelector('#gLayer').appendChild(el);
      st.active[o.s.id] = h;
      return true;
    }

    /* ---------- Таңдау ---------- */
    function clearSel() {
      st.selTool = null;
      if (st.selHaz) st.selHaz.el.classList.remove('sel');
      st.selHaz = null;
      Array.prototype.forEach.call(view.querySelectorAll('.g-tool'), function (b) {
        b.classList.remove('on'); b.setAttribute('aria-pressed', 'false');
      });
    }

    function pickTool(id) {
      if (st.selHaz && !st.selHaz.done) { apply(st.selHaz, id); return; }
      var same = st.selTool === id;
      clearSel();
      if (same) return;
      st.selTool = id;
      var b = view.querySelector('.g-tool[data-tool="' + id + '"]');
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
    }

    function pickHaz(h) {
      if (h.done) return;
      if (st.selTool) { apply(h, st.selTool); return; }
      var same = st.selHaz === h;
      clearSel();
      if (same) return;
      st.selHaz = h;
      h.el.classList.add('sel');
      tip('', '<b>' + esc(h.s.name) + ':</b> ' + esc(h.def.label) + '. Енді құралды таңдаңыз.');
    }

    function remember(def) {
      if (st.reviewIds[def.id]) return;
      st.reviewIds[def.id] = true;
      st.review.push(def);
    }

    function retire(h, cls, delay) {
      h.done = true;
      h.el.classList.remove('sel');
      h.el.classList.add(cls);
      h.el.disabled = true;
      setTimeout(function () {
        if (h.el.parentNode) h.el.parentNode.removeChild(h.el);
        if (st && st.active[h.s.id] === h) delete st.active[h.s.id];
      }, delay);
    }

    function apply(h, toolId) {
      var tool = toolById[toolId];
      clearSel();
      if (toolId === h.def.tool) {
        var f = Math.max(0, h.left / h.ttl);
        var pts = Math.round((100 + 50 * f) * multFor(st.combo));
        st.score += pts;
        st.combo += 1;
        st.bestCombo = Math.max(st.bestCombo, st.combo);
        st.fixed += 1;
        h.el.querySelector('.g-haz-ic').innerHTML = window.ICONS.check;
        h.el.querySelector('.g-haz-l').textContent = '+' + pts;
        retire(h, 'ok', 650);
        tip('ok', '<b>' + esc(tool.name) + '.</b> ' + esc(h.def.rule));
        if (st.fixed % 6 === 0) {
          st.level += 1;
          var fresh = G.hazards.some(function (x) { return x.lvl === st.level; });
          App.toast(icon('star') + '<div><b>' + st.level + '-деңгей</b><br>' + (fresh ? 'Қауіптің жаңа түрлері қосылды' : 'Қауіп жиілей түсті') + '</div>', 'gold');
        }
      } else {
        st.combo = 0;
        st.wrong += 1;
        h.left = Math.max(0.8, h.left - 2);
        remember(h.def);
        h.el.classList.remove('shake');
        void h.el.offsetWidth;
        h.el.classList.add('shake');
        tip('bad', '«' + esc(tool.name) + '» бұл қауіпті жоймайды: <b>' + esc(h.def.label) + '</b>. Басқа шараны таңдаңыз — уақыт өтіп жатыр!');
      }
      hud();
    }

    function incident(h) {
      st.lives -= 1;
      st.combo = 0;
      st.missed += 1;
      remember(h.def);
      if (st.selHaz === h) clearSel();
      h.el.querySelector('.g-haz-ic').innerHTML = window.ICONS.cross;
      retire(h, 'fail', 900);
      tip('bad', '<b>Жазатайым оқиға: ' + esc(h.def.label) + '.</b> Керегі — ' + esc(toolById[h.def.tool].name) + '. ' + esc(h.def.rule));
      hud();
      if (st.lives <= 0) {
        mode = 'ending';
        setTimeout(finish, 1100);
      }
    }

    /* ---------- Қорытынды ---------- */
    function finish() {
      if (mode === 'over' || !st) return;
      mode = 'over';
      stopLoop();
      var s = App.state;
      var before = App.gamePoints();
      s.game.plays = (s.game.plays || 0) + 1;
      var isBest = st.score > (s.game.best || 0);
      if (isBest) s.game.best = st.score;
      App.save();
      var gained = App.gamePoints() - before;

      var tries = st.fixed + st.wrong + st.missed;
      var acc = tries ? Math.round(st.fixed / tries * 100) : 0;
      var verdict = st.lives > 0 ? 'Ойын тоқтатылды'
        : (st.score >= 3000 ? 'Алаң сенімді қолда!' : (st.score >= 1200 ? 'Жақсы ауысым' : 'Ауысым аяқталды'));

      var review = st.review.length
        ? '<ul class="mistakes">' + st.review.map(function (d) {
            return '<li><div class="q">' + esc(d.label) + '</div>' +
              '<div class="a ok">' + icon('check') + ' Дұрыс шара: ' + esc(toolById[d.tool].name) + '</div>' +
              '<div class="r">' + esc(d.rule) + '</div></li>';
          }).join('') + '</ul>'
        : '<p class="muted">Бірде-бір қате жоқ: барлық қауіп дұрыс шарамен жойылды.</p>';

      view.innerHTML = head() +
        '<div class="play">' +
        '<div class="card center">' +
        '<div class="result-score">' + st.score + '</div><p class="muted">ұпай</p>' +
        '<h2>' + verdict + '</h2>' +
        '<p>' + (isBest && st.score > 0 ? '<span class="tag ok">' + icon('star') + ' Жаңа рекорд</span> ' : '<span class="tag">Рекорд: ' + (s.game.best || 0) + '</span> ') +
        (gained > 0 ? '<span class="tag ok">Тренажер ұпайына +' + gained + '</span>' : '') + '</p>' +
        '<div class="g-stats">' +
        '<div><b>' + st.fixed + '</b><span>жойылған қауіп</span></div>' +
        '<div><b>' + st.wrong + '</b><span>қате құрал</span></div>' +
        '<div><b>' + st.missed + '</b><span>жазатайым оқиға</span></div>' +
        '<div><b>' + acc + '%</b><span>дәлдік</span></div>' +
        '<div><b>' + st.bestCombo + '</b><span>ең ұзын комбо</span></div>' +
        '<div><b>' + st.level + '</b><span>жеткен деңгей</span></div>' +
        '</div>' +
        '<div class="row" style="justify-content:center;margin-top:16px">' +
        '<button class="btn primary" id="again" type="button">' + icon('refresh') + ' Қайта ойнау</button>' +
        '<a class="btn" href="#/profile">Менің нәтижелерім ' + icon('arrow') + '</a></div>' +
        '</div>' +
        '<h2 class="section-title">Қайталау қажет ережелер</h2><div class="card">' + review + '</div>' +
        '</div>';
      view.querySelector('#again').addEventListener('click', play);
      window.scrollTo(0, 0);
    }

    intro();
  });
})();
