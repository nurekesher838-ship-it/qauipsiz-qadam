/* AMAN QADAM — «Қауіпті тап»: суреттен қауіпті табу ойыны */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(name, attrs) {
    var el = document.createElementNS(SVG_NS, name);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  App.route('hazards', function (view, args) {
    var sc = DATA.hazards.filter(function (x) { return x.id === args[0]; })[0];
    if (!sc) { App.go('#/academy'); return; }

    var total = sc.spots.length;
    var found, misses, left, timer, over;

    function head() {
      return '<div class="pagehead"><a class="back" href="#/academy">' + icon('back') + ' Академия</a>' +
        '<h1>Қауіпті тап: ' + esc(sc.title) + '</h1></div>';
    }

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    App.onLeave(stop);

    function intro() {
      view.innerHTML = head() +
        '<div class="card" style="max-width:640px">' +
        '<div class="intro-art">' + icon(sc.icon) + '</div>' +
        '<p class="situation">' + esc(sc.sub) + '</p>' +
        '<ul class="muted">' +
        '<li>Суреттегі қауіпті жерді басыңыз — ол жасыл шеңбермен белгіленеді.</li>' +
        '<li>Уақыт: ' + sc.time + ' секунд.</li>' +
        '<li>Қауіп жоқ жерді басу — «қате басу»: әрқайсысы 5 ұпайды алып тастайды.</li>' +
        '</ul>' +
        '<button class="btn primary" id="go" type="button">Бастау ' + icon('arrow') + '</button>' +
        '</div>';
      view.querySelector('#go').addEventListener('click', play);
    }

    function hud() {
      return '<span class="tag ok">' + icon('check') + ' Табылды: ' + found.length + ' / ' + total + '</span>' +
        '<span class="tag ' + (left <= 15 ? 'bad' : '') + '">' + icon('clock') + ' ' + App.fmtTime(left) + '</span>' +
        '<span class="tag ' + (misses ? 'warn' : '') + '">' + icon('cross') + ' Қате басу: ' + misses + '</span>' +
        '<span class="spacer"></span>' +
        '<button class="btn sm" id="end" type="button">Аяқтау</button>';
    }

    function listHtml(final) {
      var rows = sc.spots.map(function (sp, i) {
        var n = found.indexOf(i);
        if (n !== -1) {
          return { order: n, html: '<li><span class="n">' + (n + 1) + '</span><div><b>' + esc(sp.t) + '</b><span class="why">' + esc(sp.why) + '</span></div></li>' };
        }
        if (final) {
          return { order: 100 + i, html: '<li class="missed"><span class="n">!</span><div><b>' + esc(sp.t) + '</b><span class="why">' + esc(sp.why) + '</span></div></li>' };
        }
        return { order: 100 + i, html: '<li class="todo"><span class="n">?</span><div>Әлі табылмаған қауіп</div></li>' };
      });
      rows.sort(function (a, b) { return a.order - b.order; });
      return rows.map(function (r) { return r.html; }).join('');
    }

    function mark(svg, i, n, missed) {
      var sp = sc.spots[i];
      svg.appendChild(svgEl('circle', { cx: sp.x, cy: sp.y, r: sp.r, 'class': 'ring' + (missed ? ' missed' : '') }));
      var t = svgEl('text', { x: sp.x, y: sp.y + 7, 'class': 'ring-n' + (missed ? ' missed' : '') });
      t.textContent = missed ? '!' : String(n);
      svg.appendChild(t);
    }

    function play() {
      found = []; misses = 0; left = sc.time; over = false;

      view.innerHTML = head() +
        '<div class="hud" id="hud" aria-live="polite"></div>' +
        '<div class="scene-wrap" id="scene">' + sc.svg + '</div>' +
        '<ul class="hz-list" id="list"></ul>';

      var svg = view.querySelector('#scene svg');
      sc.spots.forEach(function (sp, i) {
        svg.appendChild(svgEl('circle', { cx: sp.x, cy: sp.y, r: sp.r, 'class': 'hot', 'data-i': i }));
      });

      function refresh() {
        view.querySelector('#hud').innerHTML = hud();
        view.querySelector('#list').innerHTML = listHtml(false);
        view.querySelector('#end').addEventListener('click', finish);
      }

      svg.addEventListener('click', function (e) {
        if (over) return;
        var hit = e.target.getAttribute && e.target.getAttribute('data-i');
        if (hit !== null && hit !== undefined && e.target.classList.contains('hot')) {
          var i = +hit;
          if (found.indexOf(i) !== -1) return;
          found.push(i);
          mark(svg, i, found.length, false);
          refresh();
          if (found.length === total) setTimeout(finish, 600);
          return;
        }
        // қате басу: басылған жерге айқыш қоямыз
        var pt = svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        var ctm = svg.getScreenCTM();
        if (!ctm) return;
        var p = pt.matrixTransform(ctm.inverse());
        misses += 1;
        var x = svgEl('path', { d: 'M' + (p.x - 12) + ' ' + (p.y - 12) + 'l24 24M' + (p.x + 12) + ' ' + (p.y - 12) + 'l-24 24', 'class': 'miss' });
        svg.appendChild(x);
        setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 900);
        refresh();
      });

      timer = setInterval(function () {
        left -= 1;
        if (left <= 0) { left = 0; finish(); return; }
        var h = view.querySelector('#hud');
        if (h) { h.innerHTML = hud(); view.querySelector('#end').addEventListener('click', finish); }
      }, 1000);

      refresh();
    }

    function finish() {
      if (over) return;
      over = true;
      stop();
      var score = Math.max(0, Math.round(found.length / total * 100) - misses * 5);
      var isBest = App.record('hazards', sc.id, score);
      var svg = view.querySelector('#scene svg');
      sc.spots.forEach(function (sp, i) { if (found.indexOf(i) === -1) mark(svg, i, 0, true); });
      svg.style.cursor = 'default';

      var title = found.length === total
        ? (misses === 0 ? 'Қырағы көз! Барлық қауіп қатесіз табылды' : 'Барлық қауіп табылды')
        : 'Табылды: ' + found.length + ' / ' + total;

      view.querySelector('#hud').innerHTML = '';
      var box = document.createElement('div');
      box.className = 'card';
      box.style.marginBottom = '12px';
      box.innerHTML = '<div class="row between"><div><h2 style="margin:0">' + title + '</h2>' +
        '<p class="muted" style="margin:4px 0 0">Ұпай: <b>' + score + '</b> / 100' + (misses ? ' · қате басу: ' + misses : '') +
        (isBest && score > 0 ? ' · <span class="tag ok">' + icon('star') + ' жаңа рекорд</span>' : '') + '</p></div>' +
        '<div class="row"><button class="btn" id="again" type="button">' + icon('refresh') + ' Қайта</button>' +
        '<a class="btn primary" href="#/academy">Жаттығулар ' + icon('arrow') + '</a></div></div>';
      var scene = view.querySelector('#scene');
      scene.parentNode.insertBefore(box, scene);
      view.querySelector('#list').innerHTML = listHtml(true);
      box.querySelector('#again').addEventListener('click', play);
      window.scrollTo(0, 0);
    }

    intro();
  });
})();
