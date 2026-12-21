/* AMAN QADAM — «Серверлік залдағы кезекшілік»: бүйірден көрінетін шағын ойын (Canvas 2D, кітапханасыз).
   Ойыншы залды аралап, сөреден құрал алады да, ақауларды уақыт біткенше жояды. Қолда бір ғана құрал болады.
   Қауіпсіздік механикада: сумен сөндіру, құлыпсыз электр шкафы, ашық плита, төгілген су. */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;

  /* ---------- Зал өлшемдері (әлем координаталары, пиксель) ---------- */
  var W = 960, H = 540, WORLD = 2400;
  var FLOOR = 460, MEZZ = 250, MEZZ_X0 = 1290, MEZZ_X1 = 2370;
  var SPEED = 240, CLIMB = 160;
  var LADDERS = [1335, 2320];
  var PANEL_X = 120;
  var HOOK_X0 = 965, HOOK_DX = 48;
  var RACKS = [], UPS = [], CRAC = [];
  var i;
  for (i = 0; i < 9; i++) RACKS.push({ x: 328 + i * 64, name: 'A' + (i + 1) });
  for (i = 0; i < 8; i++) RACKS.push({ x: 1428 + i * 64, name: 'B' + (i + 1), under: true });
  for (i = 0; i < 3; i++) UPS.push({ x: 2000 + i * 105, name: 'ҮҚК-' + (i + 1) });
  for (i = 0; i < 3; i++) CRAC.push({ x: 1520 + i * 300, name: 'К-' + (i + 1) });
  /* Плита ашылатын және су ағатын еден аралықтары */
  var HOLE_ZONES = [[240, 880], [1420, 1880]];
  var LEAK_ZONE = [1430, 2240];

  /* Бірінші минуттағы ақаулардың реті: әр түрі бір-бірден танысу үшін */
  var SCRIPT = [[1.5, 'fiber'], [9, 'smoke'], [19, 'leak'], [30, 'power'], [44, 'heat'], [57, 'tile']];
  var WEIGHTS = { smoke: 3, fiber: 3, power: 1.5, heat: 2, leak: 1.3, tile: 1.5 };

  App.route('kezek', function (view) {
    var D = DATA.kezek;
    var TOOLS = D.tools, F = D.faults, M = D.msg;
    var toolName = {};
    TOOLS.forEach(function (t) { toolName[t.id] = t.name; });

    var mode = 'intro';   // intro | play | pause | over
    var raf = 0, last = 0, S = null, P = null, cam = 0;
    var keys = { l: false, r: false, u: false, d: false, act: false };
    var actPressed = false;
    var sound = true, actx = null;
    var particles = [];

    /* ---------- Бет ---------- */
    view.innerHTML =
      '<div class="pagehead"><a class="back" href="#/academy">' + icon('back') + ' Академия</a><h1>Ойын: Серверлік залдағы кезекшілік</h1></div>' +
      '<div class="kz-bar">' +
      '<button class="btn sm" id="kzPause" type="button">Үзіліс</button>' +
      '<button class="btn sm" id="kzSound" type="button">Дыбыс: қосулы</button>' +
      '<button class="btn sm" id="kzFull" type="button">Толық экран</button>' +
      '</div>' +
      '<div class="kz-stage" id="kzStage">' +
      '<canvas id="kzCanvas" width="960" height="540" aria-label="Ойын алаңы: серверлік зал"></canvas>' +
      '<div class="kz-over" id="kzOver"></div>' +
      '<div class="kz-touch" id="kzTouch">' +
      '<div class="kz-pad"><button type="button" class="kz-pz" id="kzPause2" aria-label="Үзіліс">II</button><button type="button" data-k="l" aria-label="Солға">◀</button><button type="button" data-k="r" aria-label="Оңға">▶</button></div>' +
      '<div class="kz-pad"><button type="button" data-k="u" aria-label="Жоғары">▲</button><button type="button" data-k="d" aria-label="Төмен">▼</button>' +
      '<button type="button" data-k="act" class="kz-act">Әрекет</button></div>' +
      '</div>' +
      '</div>';

    var stage = view.querySelector('#kzStage');
    var canvas = view.querySelector('#kzCanvas');
    var over = view.querySelector('#kzOver');
    var ctx = canvas.getContext('2d');
    var dpr = 1;

    function fit() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
    }
    fit();

    /* ---------- Басқару ---------- */
    var CODES = {
      ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
      KeyE: 'act', Space: 'act', Enter: 'act'
    };
    function onKeyDown(e) {
      if (mode === 'play' || mode === 'pause') {
        if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
      }
      if (mode !== 'play') return;
      var k = CODES[e.code];
      if (k) {
        e.preventDefault();
        if (k === 'act' && !keys.act && !e.repeat) actPressed = true;
        keys[k] = true;
        return;
      }
      var m = /^Digit([1-6])$/.exec(e.code);
      if (m && P && P.lvl === 0 && atToolWall()) { e.preventDefault(); takeTool(+m[1] - 1); }
    }
    function onKeyUp(e) { var k = CODES[e.code]; if (k) keys[k] = false; }
    function onVis() { if (document.hidden && mode === 'play') togglePause(); }
    function onBlur() { keys.l = keys.r = keys.u = keys.d = keys.act = false; }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', fit);
    document.addEventListener('visibilitychange', onVis);
    App.onLeave(function () {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', fit);
      document.removeEventListener('visibilitychange', onVis);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
      if (actx) { try { actx.close(); } catch (e) { /* жабылған */ } }
    });

    Array.prototype.forEach.call(view.querySelectorAll('#kzTouch button[data-k]'), function (b) {
      var k = b.getAttribute('data-k');
      function down(e) {
        e.preventDefault();
        if (mode !== 'play') return;
        if (k === 'act' && !keys.act) actPressed = true;
        keys[k] = true;
        b.classList.add('on');
      }
      function up(e) { e.preventDefault(); keys[k] = false; b.classList.remove('on'); }
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });

    view.querySelector('#kzPause').addEventListener('click', togglePause);
    view.querySelector('#kzPause2').addEventListener('click', togglePause);
    view.querySelector('#kzSound').addEventListener('click', function () {
      sound = !sound;
      this.textContent = 'Дыбыс: ' + (sound ? 'қосулы' : 'өшірулі');
    });
    /* Толық экран. iPhone элементті толық экранға шығармайды, сондықтан бетті жабатын қабат та қосылады */
    var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    function isFull() { return !!document.fullscreenElement || stage.classList.contains('kz-fs'); }
    function enterFull() {
      stage.classList.add('kz-fs');
      if (stage.requestFullscreen) {
        stage.requestFullscreen().then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
        }).catch(function () {});
      }
    }
    function exitFull() {
      stage.classList.remove('kz-fs');
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    }
    function onFsChange() { if (!document.fullscreenElement && !touch) stage.classList.remove('kz-fs'); }
    document.addEventListener('fullscreenchange', onFsChange);
    App.onLeave(function () { document.removeEventListener('fullscreenchange', onFsChange); });
    view.querySelector('#kzFull').addEventListener('click', function () { if (isFull()) exitFull(); else enterFull(); });

    /* ---------- Дыбыс (WebAudio, файлсыз) ---------- */
    function beep(freq, dur, type, vol, delay) {
      if (!sound || !actx) return;
      var t0 = actx.currentTime + (delay || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
    var sfx = {
      alarm: function () { beep(880, 0.12, 'square', 0.05); beep(660, 0.16, 'square', 0.05, 0.14); },
      take: function () { beep(520, 0.06, 'triangle', 0.08); },
      good: function () { beep(660, 0.1, 'triangle', 0.09); beep(880, 0.1, 'triangle', 0.09, 0.09); beep(1175, 0.16, 'triangle', 0.09, 0.18); },
      bad: function () { beep(140, 0.35, 'sawtooth', 0.08); },
      wrong: function () { beep(300, 0.12, 'square', 0.06); beep(240, 0.16, 'square', 0.06, 0.12); },
      lock: function () { beep(330, 0.08, 'square', 0.07); beep(220, 0.12, 'square', 0.07, 0.08); }
    };

    /* ---------- Кіріспе / үзіліс / нәтиже ---------- */
    function showOver(html) { over.innerHTML = html; over.hidden = false; }
    function hideOver() { over.hidden = true; over.innerHTML = ''; }

    function intro() {
      mode = 'intro';
      var best = (App.state.kezek && App.state.kezek.best) || 0;
      showOver(
        '<div class="kz-card">' +
        '<h2>Серверлік залдағы кезекшілік</h2>' +
        '<p>Сіз — деректер орталығының кезекші инженерісіз. Ауысым екі жарым минутқа созылады, ал залда бірінен соң бірі ақау шығады. Сөреден дұрыс құралды алып, ақауға жетіп, оны уақыт біткенше жойыңыз.</p>' +
        '<ul>' +
        '<li><b>Жүру:</b> ← → немесе A, D. <b>Саты:</b> ↑ ↓ немесе W, S.</li>' +
        '<li><b>Әрекет:</b> E немесе бос орын — құралды алу, щиттегі қоректі ажырату. Ақауды жою үшін батырманы басып ұстап тұрыңыз.</li>' +
        '<li>Қолда бір ғана құрал болады. Қате құрал ақауға берілген уақытты азайтады.</li>' +
        '<li>Қауіпсіздік ережесін бұзсаңыз, ұпай азаяды.</li>' +
        '</ul>' +
        '<div class="row"><button class="btn accent" id="kzGo" type="button">Ауысымды бастау</button>' +
        '<span class="tag">Рекорд: ' + best + '</span></div>' +
        '</div>');
      over.querySelector('#kzGo').addEventListener('click', start);
      drawStill();
    }

    function togglePause() {
      if (mode === 'play') {
        mode = 'pause';
        onBlur();
        showOver('<div class="kz-card small"><h2>Үзіліс</h2><div class="row">' +
          '<button class="btn accent" id="kzRes" type="button">Жалғастыру</button>' +
          '<button class="btn" id="kzRestart" type="button">Қайта бастау</button>' +
          '<button class="btn" id="kzQuit" type="button">Ауысымды аяқтау</button>' +
          (isFull() ? '<button class="btn" id="kzExitFs" type="button">Толық экраннан шығу</button>' : '') + '</div></div>');
        if (isFull()) over.querySelector('#kzExitFs').addEventListener('click', exitFull);
        over.querySelector('#kzRes').addEventListener('click', togglePause);
        over.querySelector('#kzRestart').addEventListener('click', start);
        over.querySelector('#kzQuit').addEventListener('click', function () { finish(false); });
      } else if (mode === 'pause') {
        hideOver();
        mode = 'play';
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    function start() {
      if (touch && !isFull()) enterFull();
      if (!actx) {
        try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
      }
      if (actx && actx.state === 'suspended') actx.resume();
      RACKS.concat(UPS, CRAC).forEach(function (s) { s.busy = null; });
      S = {
        time: D.shift, elapsed: 0, score: 0, accidents: 0, violations: 0, fixed: 0,
        faults: [], scriptI: 0, spawnT: 0, msg: null, rules: [], hinted: {}, told: {}, flash: 0, uid: 0
      };
      P = { x: 700, y: FLOOR, lvl: 0, mode: 'walk', face: 1, tool: null, anim: 0, t: 0, fixing: null };
      particles = [];
      onBlur();
      actPressed = false;
      hideOver();
      say(M.start, 'info');
      mode = 'play';
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function finish(stopped) {
      mode = 'over';
      cancelAnimationFrame(raf);
      onBlur();
      var s = App.state;
      if (!s.kezek) s.kezek = { best: 0, plays: 0 };
      s.kezek.plays = (s.kezek.plays || 0) + 1;
      var isBest = S.score > (s.kezek.best || 0);
      if (isBest) s.kezek.best = S.score;
      App.logAttempt('kezek', 'Серверлік залдағы кезекшілік', S.score + ' ұпай', Math.min(100, Math.round(S.score / 20)));
      App.save();

      var verdict;
      if (!S.violations && !S.accidents) verdict = 'Үлгілі кезекші: бір де бір авария мен бұзушылық жоқ.';
      else if (!S.violations) verdict = 'Қауіпсіздік ережесі бұзылған жоқ. Енді жылдамырақ!';
      else verdict = 'Есіңізде болсын: асығыстық қауіпсіздіктен маңызды емес.';

      showOver(
        '<div class="kz-card">' +
        '<h2>' + (stopped ? 'Ауысым тоқтатылды: авария тым көп' : 'Ауысым аяқталды') + '</h2>' +
        '<p>' + (isBest && S.score > 0 ? '<span class="tag ok">Жаңа рекорд</span> ' : '<span class="tag">Рекорд: ' + (s.kezek.best || 0) + '</span> ') + esc(verdict) + '</p>' +
        '<div class="kz-stats">' +
        '<div><b>' + S.score + '</b><span>ұпай</span></div>' +
        '<div><b>' + S.fixed + '</b><span>ақау жойылды</span></div>' +
        '<div><b>' + S.accidents + '</b><span>авария</span></div>' +
        '<div><b>' + S.violations + '</b><span>бұзушылық</span></div>' +
        '</div>' +
        (S.rules.length ? '<h3>Ауысымның ережелері</h3><ul>' + S.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="row"><button class="btn accent" id="kzAgain" type="button">Қайта ойнау</button>' +
        '<a class="btn" href="#/academy" id="kzBack">Академияға</a></div>' +
        '</div>');
      over.querySelector('#kzAgain').addEventListener('click', start);
      over.querySelector('#kzBack').addEventListener('click', exitFull);
    }

    /* ---------- Ойын логикасы ---------- */
    function say(text, kind) { S.msg = { text: text, kind: kind || 'info', t: 3.6 }; }
    function learn(rule) { if (S.rules.indexOf(rule) === -1) S.rules.push(rule); }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function activeCount() { return S.faults.filter(function (f) { return f.state !== 'repaired'; }).length; }
    function hasType(t) { return S.faults.some(function (f) { return f.type === t; }); }

    function freeX(zone, w) {
      for (var tries = 0; tries < 40; tries++) {
        var x = Math.round(rand(zone[0] + w / 2, zone[1] - w / 2));
        if (Math.abs(x - P.x) < 220 && P.lvl === 0) continue;
        if (LADDERS.some(function (lx) { return Math.abs(lx - x) < w / 2 + 40; })) continue;
        if (S.faults.some(function (f) { return (f.type === 'tile' || f.type === 'leak') && Math.abs(f.x - x) < (f.w + w) / 2 + 30; })) continue;
        return x;
      }
      return null;
    }

    function spawn(type) {
      var def = F[type], f = { id: ++S.uid, type: type, lvl: 0, prog: 0, state: 'active', w: 0 };
      var spot = null;
      if (type === 'smoke' || type === 'fiber') {
        var free = RACKS.filter(function (r) { return !r.busy; });
        if (!free.length) return false;
        spot = pick(free); f.x = spot.x; f.top = 300;
      } else if (type === 'power') {
        if (hasType('power')) return false;
        spot = pick(UPS); f.x = spot.x; f.top = 300;
      } else if (type === 'heat') {
        var fc = CRAC.filter(function (c) { return !c.busy; });
        if (!fc.length) return false;
        spot = pick(fc); f.x = spot.x; f.top = MEZZ - 105; f.lvl = 1;
      } else if (type === 'leak') {
        if (hasType('leak')) return false;
        f.w = 104; f.x = freeX(LEAK_ZONE, f.w); f.top = FLOOR - 60;
        if (f.x === null) return false;
      } else if (type === 'tile') {
        if (S.faults.filter(function (g) { return g.type === 'tile'; }).length >= 2) return false;
        f.w = 58; f.x = freeX(pick(HOLE_ZONES), f.w); f.top = FLOOR - 60;
        if (f.x === null) return false;
      }
      if (spot) { spot.busy = f; f.spot = spot; }
      var scale = 1 - 0.25 * Math.min(1, S.elapsed / D.shift);
      f.ttl = f.t = def.ttl * scale;
      S.faults.push(f);
      sfx.alarm();
      say(def.label + (f.spot ? ' (' + f.spot.name + ')' : ''), 'warn');
      return true;
    }

    function removeFault(f) {
      S.faults.splice(S.faults.indexOf(f), 1);
      if (f.spot) f.spot.busy = null;
      if (P.fixing === f) P.fixing = null;
    }

    function spawnLogic(dt) {
      if (S.scriptI < SCRIPT.length) {
        if (S.elapsed >= SCRIPT[S.scriptI][0]) { spawn(SCRIPT[S.scriptI][1]); S.scriptI++; S.spawnT = 5; }
        return;
      }
      S.spawnT -= dt;
      var prog = Math.min(1, S.elapsed / D.shift);
      var maxA = prog < 0.6 ? 3 : 4;
      if (S.spawnT <= 0) {
        S.spawnT = 8 - 3.5 * prog;
        if (activeCount() >= maxA) { S.spawnT = 1.5; return; }
        for (var tries = 0; tries < 6; tries++) {
          var total = 0, k;
          for (k in WEIGHTS) total += WEIGHTS[k];
          var r = Math.random() * total;
          for (k in WEIGHTS) { r -= WEIGHTS[k]; if (r <= 0) break; }
          if (spawn(k)) break;
        }
      }
    }

    function violation(text) {
      S.violations++;
      S.score = Math.max(0, S.score - 100);
      S.flash = 0.35;
      say(text, 'bad');
      sfx.bad();
    }

    function atToolWall() { return P.x > HOOK_X0 - 26 && P.x < HOOK_X0 + HOOK_DX * 5 + 26; }

    function takeTool(idx) {
      var t = TOOLS[idx];
      if (!t) return;
      P.tool = P.tool === t.id ? null : t.id;
      sfx.take();
      say(P.tool ? M.take.replace('{tool}', t.name) : 'Құрал сөреге қойылды.', 'info');
    }

    /* Ойыншының жанындағы ең жақын нысан */
    function target() {
      if (P.mode !== 'walk') return null;
      var best = null, bd = 1e9;
      function cand(o, d) { if (d < bd) { bd = d; best = o; } }
      if (P.lvl === 0) {
        if (atToolWall()) {
          var hi = Math.max(0, Math.min(5, Math.round((P.x - HOOK_X0) / HOOK_DX)));
          cand({ kind: 'hook', i: hi }, Math.abs(P.x - (HOOK_X0 + hi * HOOK_DX)));
        }
        if (Math.abs(P.x - PANEL_X) < 70) cand({ kind: 'panel' }, Math.abs(P.x - PANEL_X));
      }
      S.faults.forEach(function (f) {
        if (f.lvl !== P.lvl || f.state === 'repaired') return;
        var d = Math.abs(P.x - f.x);
        var reach = f.w ? f.w / 2 + 44 : 48;
        if (d < reach) cand({ kind: 'fault', f: f }, f.w ? Math.max(0, d - f.w / 2) : d);
      });
      return best;
    }

    function act(tg, dt) {
      if (!tg) return;
      if (tg.kind === 'hook') { if (actPressed) takeTool(tg.i); return; }
      if (tg.kind === 'panel') {
        if (!actPressed) return;
        var pw = S.faults.filter(function (f) { return f.type === 'power'; })[0];
        if (pw && pw.state === 'repaired') {
          S.score += 50;
          removeFault(pw);
          sfx.good();
          say(M.restored, 'good');
          learn('Құлыпты оны орнатқан адам ғана алады.');
        } else if (pw && pw.state === 'active') {
          pw.state = 'locked';
          sfx.lock();
          say(M.locked, 'good');
        } else if (pw && pw.state === 'locked') {
          say(M.locked, 'info');
        } else {
          say(M.lockNothing, 'info');
        }
        return;
      }
      var f = tg.f, def = F[f.type];
      if (actPressed) {
        if (f.type === 'power' && f.state === 'active') { violation(M.noLock); learn(def.rule); P.mode = 'stun'; P.t = 1.1; spark(f.x, 330, 30); return; }
        if (f.type === 'smoke' && P.tool === 'water') { violation(M.water); learn(def.rule); S.hinted.smoke = true; P.mode = 'stun'; P.t = 1; return; }
        if (def.tool && !P.tool) { say(M.noTool, 'warn'); sfx.wrong(); return; }
        if (def.tool && P.tool !== def.tool) {
          f.t = Math.max(0.5, f.t - 3);
          S.hinted[f.type] = true;
          say(M.wrongTool.replace('{tool}', toolName[def.tool]), 'warn');
          sfx.wrong();
          return;
        }
        P.fixing = f;
      }
      if (P.fixing === f && keys.act) {
        f.prog += dt;
        if (f.prog >= def.hold) complete(f);
      }
    }

    function complete(f) {
      var def = F[f.type];
      S.fixed++;
      S.score += 100 + Math.round(50 * Math.max(0, f.t) / f.ttl);
      learn(def.rule);
      sfx.good();
      P.fixing = null;
      if (f.type === 'power') {
        f.state = 'repaired';
        f.prog = 0;
        say(M.repaired, 'good');
      } else {
        removeFault(f);
        say(def.rule, 'good');
      }
    }

    function spark(x, y, n) {
      for (var k = 0; k < n; k++) particles.push({ x: x, y: y, vx: rand(-160, 160), vy: rand(-220, 20), life: rand(0.3, 0.7), c: Math.random() < 0.5 ? '#ffd34d' : '#fff6c2', g: 500, r: rand(1.5, 3) });
    }

    function update(dt) {
      S.elapsed += dt;
      S.time -= dt;
      if (S.flash > 0) S.flash -= dt;
      if (S.msg) { S.msg.t -= dt; if (S.msg.t <= 0) S.msg = null; }
      if (S.time <= 0) { S.time = 0; finish(false); return; }

      spawnLogic(dt);

      /* Ақаулардың уақыты */
      S.faults.slice().forEach(function (f) {
        if (f.state === 'repaired') return;
        f.t -= dt;
        if (f.t <= 0) {
          S.accidents++;
          S.score = Math.max(0, S.score - 50);
          say(F[f.type].miss, 'bad');
          sfx.bad();
          removeFault(f);
        }
      });
      if (S.accidents >= D.maxAccidents) { finish(true); return; }

      /* Ойыншы */
      P.t -= dt;
      var dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
      var tg = target();
      var fixingNow = P.fixing && tg && tg.kind === 'fault' && tg.f === P.fixing && keys.act;
      if (P.fixing && !fixingNow) P.fixing = null;

      if (P.mode === 'walk') {
        if (keys.u || keys.d) {
          var lad = LADDERS.filter(function (lx) { return Math.abs(lx - P.x) < 24; })[0];
          if (lad !== undefined && ((keys.u && P.lvl === 0) || (keys.d && P.lvl === 1))) {
            P.mode = 'climb'; P.x = lad;
            if (!S.told.ladder) { S.told.ladder = true; say(M.ladder, 'info'); learn(M.ladder); }
          }
        }
      }
      if (P.mode === 'walk') {
        if (dir && !fixingNow) {
          P.face = dir;
          var nx = P.x + dir * SPEED * dt;
          if (P.lvl === 0) nx = Math.max(40, Math.min(WORLD - 40, nx));
          else nx = Math.max(MEZZ_X0 + 20, Math.min(MEZZ_X1 - 20, nx));
          P.x = nx;
          P.anim += dt * 11;
          if (P.lvl === 0) {
            S.faults.forEach(function (f) {
              if (P.mode !== 'walk') return;
              if (f.type === 'tile' && f.known && Math.abs(P.x - f.x) < f.w / 2 + 14) {
                /* Бір рет құлаған плитаның алдында тоқтаймыз: енді оны жабу керек */
                P.x = f.x + (P.x < f.x ? -1 : 1) * (f.w / 2 + 14);
                if (!S.msg || S.msg.kind !== 'warn') say('Ары өту үшін плитаны орнына қойыңыз (E).', 'warn');
              } else if (f.type === 'tile' && Math.abs(P.x - f.x) < f.w / 2 - 6) {
                f.known = true;
                P.mode = 'fall'; P.t = 0.25; P.x = f.x; P.fallDir = dir; P.hole = f;
                violation(M.fall);
                learn(F.tile.rule);
              } else if (f.type === 'leak' && Math.abs(P.x - f.x) < f.w / 2 - 4) {
                P.mode = 'slip'; P.slideTo = f.x + dir * (f.w / 2 + 26); P.slideDir = dir;
                say(M.slip, 'warn'); sfx.wrong();
              }
            });
          }
        } else {
          P.anim = 0;
        }
        if (P.mode === 'walk') act(tg, dt);
      } else if (P.mode === 'climb') {
        var v = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
        P.y += v * CLIMB * dt;
        if (v) P.anim += dt * 9;
        if (P.y <= MEZZ) { P.y = MEZZ; P.lvl = 1; P.mode = 'walk'; }
        else if (P.y >= FLOOR) { P.y = FLOOR; P.lvl = 0; P.mode = 'walk'; }
      } else if (P.mode === 'fall') {
        P.y = FLOOR + 50 * Math.min(1, 1 - P.t / 0.25);
        if (P.t <= 0) { P.mode = 'pit'; P.t = 1.6; }
      } else if (P.mode === 'pit') {
        if (P.t <= 0) {
          P.mode = 'walk'; P.y = FLOOR;
          P.x = P.hole.x - P.fallDir * (P.hole.w / 2 + 18);
        }
      } else if (P.mode === 'slip') {
        P.x += P.slideDir * 300 * dt;
        if ((P.slideDir > 0 && P.x >= P.slideTo) || (P.slideDir < 0 && P.x <= P.slideTo)) {
          P.x = P.slideTo; P.mode = 'stun'; P.t = 0.8;
        }
      } else if (P.mode === 'stun') {
        if (P.t <= 0) P.mode = 'walk';
      }
      actPressed = false;

      /* Бөлшектер: түтін, ұшқын, тамшы */
      S.faults.forEach(function (f) {
        if (f.type === 'smoke' && Math.random() < dt * 22) {
          particles.push({ x: f.x + rand(-14, 14), y: 302, vx: rand(-12, 12), vy: rand(-55, -30), life: rand(1.2, 2), max: 2, c: 'smoke', r: rand(6, 11), g: 0 });
        }
        if (f.type === 'power' && f.state === 'active' && Math.random() < dt * 3) spark(f.x + rand(-20, 20), rand(330, 400), 8);
        if (f.type === 'leak' && f.x > MEZZ_X0 && Math.random() < dt * 4) {
          particles.push({ x: f.x + rand(-10, 10), y: MEZZ + 16, vx: 0, vy: 60, life: 1.2, c: '#7cc4ff', r: 2.2, g: 600, stopY: FLOOR });
        }
      });
      for (var k = particles.length - 1; k >= 0; k--) {
        var p = particles[k];
        p.life -= dt;
        p.vy += (p.g || 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.c === 'smoke') p.r += dt * 9;
        if (p.life <= 0 || (p.stopY && p.y >= p.stopY)) particles.splice(k, 1);
      }

      cam = Math.max(0, Math.min(WORLD - W, P.x - W / 2));
    }

    function frame(now) {
      if (mode !== 'play') return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      if (mode === 'play' || mode === 'over') draw();
      if (mode === 'play') raf = requestAnimationFrame(frame);
    }

    /* ---------- Сурет салу ---------- */
    var T = 0;   // анимация уақыты
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function font(sz, wt) { ctx.font = (wt || 600) + ' ' + sz + 'px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; }

    function wrap(text, maxW) {
      var words = text.split(' '), lines = [], cur = '';
      words.forEach(function (w) {
        var t = cur ? cur + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
      });
      if (cur) lines.push(cur);
      return lines;
    }

    function drawRoom() {
      /* Артқы қабырға */
      var g = ctx.createLinearGradient(0, 0, 0, FLOOR);
      g.addColorStop(0, '#152238'); g.addColorStop(1, '#1d2d45');
      ctx.fillStyle = g;
      ctx.fillRect(cam, 0, W, FLOOR);
      ctx.strokeStyle = 'rgba(255,255,255,.04)';
      ctx.lineWidth = 2;
      var off = Math.floor(cam * 0.6 / 160) * 160;
      for (var x = off - 160; x < cam * 0.6 + W + 160; x += 160) {
        var sx = x + cam * 0.4;
        ctx.strokeRect(sx + 6, 60, 148, FLOOR - 70);
      }
      /* Төбе мен шамдар */
      ctx.fillStyle = '#0c1524';
      ctx.fillRect(cam, 0, W, 38);
      for (x = 100; x < WORLD; x += 220) {
        if (x < cam - 120 || x > cam + W + 120) continue;
        var lg = ctx.createRadialGradient(x, 40, 4, x, 40, 120);
        lg.addColorStop(0, 'rgba(210,235,255,.22)'); lg.addColorStop(1, 'rgba(210,235,255,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(x - 120, 38, 240, 120);
        ctx.fillStyle = '#e8f6ff';
        ctx.fillRect(x - 44, 36, 88, 5);
      }
      /* Кабель науасы (сары — оптика) */
      ctx.fillStyle = '#2b3a52';
      ctx.fillRect(230, 66, 1060, 4);
      ctx.fillStyle = '#e8b923';
      ctx.fillRect(230, 70, 1060, 8);
      ctx.fillStyle = '#b88f12';
      for (x = 240; x < 1290; x += 40) ctx.fillRect(x, 70, 3, 8);
      ctx.strokeStyle = '#2b3a52'; ctx.lineWidth = 2;
      for (x = 300; x < 1290; x += 200) { ctx.beginPath(); ctx.moveTo(x, 38); ctx.lineTo(x, 66); ctx.stroke(); }
      /* Есік */
      ctx.fillStyle = '#26364f';
      ctx.fillRect(10, 300, 40, 160);
      ctx.fillStyle = '#3ec27a';
      ctx.fillRect(14, 282, 32, 12);
      font(9, 700); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.fillText('ШЫҒУ', 30, 291);
    }

    function drawMezz() {
      /* Тіреулер */
      ctx.fillStyle = '#34445c';
      [MEZZ_X0 + 6, 1940, MEZZ_X1 - 10].forEach(function (x) { ctx.fillRect(x - 5, MEZZ + 14, 10, FLOOR - MEZZ - 14); });
      /* Кондиционерлер */
      CRAC.forEach(function (c) {
        var bad = c.busy && c.busy.type === 'heat';
        var x0 = c.x - 65, y0 = MEZZ - 105;
        ctx.fillStyle = '#c3ccd8'; rr(x0, y0, 130, 105, 6); ctx.fill();
        ctx.fillStyle = '#a9b4c3'; ctx.fillRect(x0 + 8, y0 + 34, 114, 62);
        ctx.strokeStyle = '#8693a5'; ctx.lineWidth = 2;
        for (var y = y0 + 40; y < y0 + 94; y += 7) { ctx.beginPath(); ctx.moveTo(x0 + 10, y); ctx.lineTo(x0 + 120, y); ctx.stroke(); }
        ctx.fillStyle = '#142033'; rr(x0 + 10, y0 + 8, 50, 18, 3); ctx.fill();
        var blink = bad && Math.floor(T * 4) % 2;
        ctx.fillStyle = bad ? (blink ? '#ff4d5e' : '#7a1f29') : '#47d18c';
        font(10, 800); ctx.textAlign = 'left';
        ctx.fillText(bad ? 'ҚАТЕ' : '18°C', x0 + 15, y0 + 21);
        font(10, 700); ctx.fillStyle = '#425066'; ctx.fillText(c.name, x0 + 92, y0 + 21);
      });
      /* Палуба мен қоршау */
      ctx.fillStyle = '#3d4d64';
      ctx.fillRect(MEZZ_X0, MEZZ, MEZZ_X1 - MEZZ_X0, 14);
      ctx.fillStyle = '#5a6c86';
      ctx.fillRect(MEZZ_X0, MEZZ, MEZZ_X1 - MEZZ_X0, 3);
      ctx.strokeStyle = '#f2b233'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(MEZZ_X0, MEZZ - 46); ctx.lineTo(MEZZ_X1, MEZZ - 46);
      ctx.moveTo(MEZZ_X0, MEZZ - 24); ctx.lineTo(MEZZ_X1, MEZZ - 24);
      ctx.stroke();
      ctx.lineWidth = 3;
      for (var x = MEZZ_X0; x <= MEZZ_X1; x += 60) {
        if (LADDERS.some(function (l) { return Math.abs(l - x) < 30; })) continue;
        ctx.beginPath(); ctx.moveTo(x, MEZZ - 46); ctx.lineTo(x, MEZZ); ctx.stroke();
      }
      /* Палубаның шеттері */
      ctx.beginPath(); ctx.moveTo(MEZZ_X0, MEZZ - 46); ctx.lineTo(MEZZ_X0, MEZZ); ctx.moveTo(MEZZ_X1, MEZZ - 46); ctx.lineTo(MEZZ_X1, MEZZ); ctx.stroke();
    }

    function drawRack(r) {
      var x0 = r.x - 28, y0 = 300, f = r.busy;
      ctx.fillStyle = '#111823'; ctx.fillRect(x0, y0, 56, 160);
      ctx.fillStyle = '#1e2836'; ctx.fillRect(x0 + 4, y0 + 6, 48, 150);
      for (var k = 0; k < 11; k++) {
        var y = y0 + 10 + k * 13;
        ctx.fillStyle = '#273345'; ctx.fillRect(x0 + 7, y, 42, 10);
        var on = Math.sin(T * (3 + (k * 7 + r.x) % 5) + k + r.x) > -0.2;
        ctx.fillStyle = on ? '#3ef08a' : '#1a5a3a';
        ctx.fillRect(x0 + 10, y + 4, 3, 3);
        ctx.fillStyle = (k + r.x / 64) % 3 < 1 ? '#3fa8ff' : '#2a3a50';
        ctx.fillRect(x0 + 16, y + 4, 3, 3);
      }
      if (f && f.type === 'fiber') {
        var bl = Math.floor(T * 5) % 2;
        ctx.fillStyle = bl ? '#ff3b4e' : '#6b1a22';
        ctx.fillRect(x0 + 10, y0 + 49, 8, 5);
        ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0 + 30, y0 + 52); ctx.quadraticCurveTo(x0 + 44, y0 + 80, x0 + 36, y0 + 96); ctx.stroke();
      }
      if (f && f.type === 'smoke') {
        ctx.fillStyle = 'rgba(255,120,40,' + (0.25 + 0.2 * Math.sin(T * 12)) + ')';
        ctx.fillRect(x0 + 4, y0 + 20, 48, 30);
      }
      /* Кондиционер тоқтаса — астындағы стойкалар қызады */
      if (r.under && S && S.faults.some(function (g) { return g.type === 'heat' && Math.abs(g.x - r.x) < 200; })) {
        ctx.fillStyle = 'rgba(255,60,40,' + (0.12 + 0.08 * Math.sin(T * 4)) + ')';
        ctx.fillRect(x0, y0, 56, 160);
      }
      font(9, 700); ctx.fillStyle = '#6f819b'; ctx.textAlign = 'center';
      ctx.fillText(r.name, r.x, y0 - 4);
    }

    function drawUPS(u) {
      var x0 = u.x - 45, y0 = 300, f = u.busy;
      ctx.fillStyle = '#2b3442'; ctx.fillRect(x0, y0, 90, 160);
      ctx.fillStyle = '#353f4f'; ctx.fillRect(x0 + 4, y0 + 4, 41, 152); ctx.fillRect(x0 + 47, y0 + 4, 39, 152);
      ctx.fillStyle = '#0f1724'; ctx.fillRect(x0 + 12, y0 + 18, 26, 16);
      var bad = f && f.state !== 'repaired';
      ctx.fillStyle = bad ? (f.state === 'locked' ? '#8d99a6' : '#ff9a2e') : '#47d18c';
      ctx.fillRect(x0 + 15, y0 + 22, 20 * (bad ? 0.4 : 1), 3);
      ctx.fillRect(x0 + 15, y0 + 28, 14, 3);
      /* Найзағай белгісі */
      ctx.fillStyle = '#f2c230';
      ctx.beginPath(); ctx.moveTo(x0 + 66, y0 + 20); ctx.lineTo(x0 + 78, y0 + 40); ctx.lineTo(x0 + 54, y0 + 40); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111'; font(11, 900); ctx.textAlign = 'center'; ctx.fillText('!', x0 + 66, y0 + 38);
      if (f && f.state === 'locked') {
        ctx.fillStyle = '#ffe14d'; ctx.fillRect(x0 + 52, y0 + 60, 30, 18);
        ctx.fillStyle = '#c62828'; font(7, 800); ctx.fillText('ҚОСПА', x0 + 67, y0 + 72);
      }
      font(9, 700); ctx.fillStyle = '#6f819b'; ctx.fillText(u.name, u.x, y0 - 4);
    }

    function drawPanel() {
      var x0 = PANEL_X - 50, y0 = 285;
      ctx.fillStyle = '#9aa6b4'; rr(x0, y0, 100, 175, 4); ctx.fill();
      ctx.fillStyle = '#b3bdc9'; ctx.fillRect(x0 + 6, y0 + 6, 88, 163);
      ctx.fillStyle = '#f2c230';
      ctx.beginPath(); ctx.moveTo(PANEL_X, y0 + 14); ctx.lineTo(PANEL_X + 14, y0 + 38); ctx.lineTo(PANEL_X - 14, y0 + 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111'; font(14, 900); ctx.textAlign = 'center'; ctx.fillText('!', PANEL_X, y0 + 35);
      font(10, 800); ctx.fillStyle = '#26364f'; ctx.fillText('ЭЛЕКТР ЩИТІ', PANEL_X, y0 + 56);
      var pw = S && S.faults.filter(function (f) { return f.type === 'power'; })[0];
      var off = pw && pw.state !== 'active';
      ctx.fillStyle = '#2b3442'; ctx.fillRect(PANEL_X - 30, y0 + 66, 60, 70);
      ctx.fillStyle = off ? '#c62828' : '#2e9d5b';
      ctx.fillRect(PANEL_X - 8, off ? y0 + 104 : y0 + 74, 16, 24);
      font(8, 800); ctx.fillStyle = '#e8eef6';
      ctx.fillText(off ? 'ӨШІК' : 'ҚОСУЛЫ', PANEL_X, y0 + 146);
      if (off) {
        ctx.strokeStyle = '#c62828'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(PANEL_X + 20, y0 + 104, 6, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#c62828'; ctx.fillRect(PANEL_X + 12, y0 + 104, 16, 12);
        ctx.fillStyle = '#ffe14d'; ctx.fillRect(PANEL_X - 34, y0 + 150, 68, 16);
        ctx.fillStyle = '#c62828'; font(8, 900); ctx.fillText('ҚОСПАҢЫЗ!', PANEL_X, y0 + 162);
      }
    }

    function drawToolWall() {
      var x0 = HOOK_X0 - 34, x1 = HOOK_X0 + HOOK_DX * 5 + 34;
      ctx.fillStyle = '#2c3b52'; rr(x0, 318, x1 - x0, 130, 6); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      for (var y = 330; y < 440; y += 12) for (var x = x0 + 8; x < x1 - 4; x += 12) ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = '#ffc21a'; rr(x0 + 40, 300, x1 - x0 - 80, 20, 4); ctx.fill();
      font(11, 900); ctx.fillStyle = '#2b2100'; ctx.textAlign = 'center';
      ctx.fillText('ҚҰРАЛДАР СӨРЕСІ', (x0 + x1) / 2, 314);
      TOOLS.forEach(function (t, k) {
        var hx = HOOK_X0 + k * HOOK_DX;
        ctx.fillStyle = '#8d99a6'; ctx.fillRect(hx - 2, 340, 4, 8);
        if (P && P.tool === t.id) {
          ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5;
          ctx.strokeRect(hx - 15, 350, 30, 50); ctx.setLineDash([]);
        } else {
          drawTool(t.id, hx, 378, 1);
        }
        font(10, 800); ctx.fillStyle = '#c9d5e6'; ctx.fillText(String(k + 1), hx, 438);
      });
    }

    function drawTool(id, x, y, s) {
      ctx.save();
      ctx.translate(x, y); ctx.scale(s, s);
      if (id === 'co2' || id === 'water') {
        ctx.fillStyle = '#d62f2f'; rr(-8, -18, 16, 38, 6); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(-4, -24, 8, 7);
        if (id === 'co2') {
          ctx.fillStyle = '#222'; ctx.beginPath(); ctx.moveTo(4, -22); ctx.lineTo(16, -6); ctx.lineTo(10, -4); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fff'; font(7, 900); ctx.textAlign = 'center'; ctx.fillText('CO₂', 0, 4);
        } else {
          ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -20); ctx.quadraticCurveTo(16, -12, 12, 4); ctx.stroke();
          ctx.fillStyle = '#2f7de1'; ctx.fillRect(-8, -4, 16, 8);
          ctx.fillStyle = '#fff'; font(6, 900); ctx.textAlign = 'center'; ctx.fillText('СУ', 0, 2);
        }
      } else if (id === 'gloves') {
        ctx.fillStyle = '#f2c230';
        rr(-9, -10, 14, 22, 4); ctx.fill();
        ctx.fillRect(-9, -18, 3, 10); ctx.fillRect(-5, -20, 3, 12); ctx.fillRect(-1, -19, 3, 11); ctx.fillRect(3, -16, 3, 9);
        ctx.save(); ctx.translate(6, -2); ctx.rotate(0.6); ctx.fillRect(0, -2, 8, 4); ctx.restore();
        ctx.fillStyle = '#c62828'; ctx.fillRect(-9, 10, 14, 4);
      } else if (id === 'patch') {
        ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 0, 11, 14, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#2f7de1'; ctx.fillRect(-14, 10, 8, 10); ctx.fillRect(6, 10, 8, 10);
      } else if (id === 'filter') {
        ctx.fillStyle = '#d9dee6'; ctx.fillRect(-12, -16, 24, 34);
        ctx.strokeStyle = '#8693a5'; ctx.lineWidth = 1.5;
        for (var k = -12; k <= 12; k += 6) { ctx.beginPath(); ctx.moveTo(k, -16); ctx.lineTo(k, 18); ctx.stroke(); }
        ctx.strokeStyle = '#5f6b7c'; ctx.lineWidth = 2; ctx.strokeRect(-12, -16, 24, 34);
      } else if (id === 'mop') {
        ctx.fillStyle = '#2f7de1'; rr(-10, -6, 20, 22, 5); ctx.fill();
        ctx.fillStyle = '#1b4f99'; ctx.fillRect(-10, -9, 20, 5);
        ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(6, -8); ctx.quadraticCurveTo(14, -24, 2, -22); ctx.stroke();
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-6, 18, 3, 0, 7); ctx.arc(6, 18, 3, 0, 7); ctx.fill();
      }
      ctx.restore();
    }

    function drawFloor() {
      ctx.fillStyle = '#5b6a7e';
      ctx.fillRect(cam, FLOOR, W, H - FLOOR);
      ctx.fillStyle = '#93a3b6';
      ctx.fillRect(cam, FLOOR, W, 4);
      ctx.fillStyle = '#4a586b';
      for (var x = Math.floor(cam / 60) * 60; x < cam + W + 60; x += 60) ctx.fillRect(x, FLOOR + 4, 2, 22);
      ctx.fillStyle = '#3c4859';
      ctx.fillRect(cam, FLOOR + 26, W, H - FLOOR - 26);
      /* Еден астындағы кабельдер мен тіреулер */
      ctx.fillStyle = '#2f3a4a';
      for (x = Math.floor(cam / 60) * 60 + 28; x < cam + W + 60; x += 60) ctx.fillRect(x, FLOOR + 26, 4, 60);
    }

    function drawHoleAndLeak(f) {
      if (f.type === 'tile') {
        var x0 = f.x - f.w / 2;
        var g = ctx.createLinearGradient(0, FLOOR, 0, FLOOR + 70);
        g.addColorStop(0, '#05080d'); g.addColorStop(1, '#141c28');
        ctx.fillStyle = g; ctx.fillRect(x0, FLOOR, f.w, 70);
        ctx.strokeStyle = '#2a3546'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0 + 8, FLOOR + 40); ctx.lineTo(x0 + f.w - 8, FLOOR + 52); ctx.stroke();
        /* Алынған плита қабырғаға сүйеулі тұр */
        ctx.save(); ctx.translate(x0 + f.w + 12, FLOOR); ctx.rotate(-0.25);
        ctx.fillStyle = '#93a3b6'; ctx.fillRect(0, -54, 7, 54); ctx.restore();
      } else if (f.type === 'leak') {
        var grow = Math.min(1, 0.4 + 0.6 * (1 - f.t / f.ttl) + 0.3);
        ctx.fillStyle = 'rgba(90,170,255,.55)';
        ctx.beginPath(); ctx.ellipse(f.x, FLOOR + 3, f.w / 2 * grow, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(220,240,255,.6)';
        ctx.fillRect(f.x - f.w / 4 * grow, FLOOR + 1, f.w / 5, 2);
      }
    }

    function drawLadder(x) {
      ctx.strokeStyle = '#f2b233'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 14, MEZZ - 44); ctx.lineTo(x - 14, FLOOR);
      ctx.moveTo(x + 14, MEZZ - 44); ctx.lineTo(x + 14, FLOOR);
      ctx.stroke();
      ctx.lineWidth = 3;
      for (var y = MEZZ + 4; y < FLOOR; y += 22) { ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.stroke(); }
    }

    function drawPlayer() {
      var x = P.x, y = P.y;
      ctx.save();
      ctx.translate(x, y);
      var lying = P.mode === 'stun' && P.t > 0.25;
      if (P.mode === 'slip') ctx.rotate(-P.slideDir * 0.9);
      else if (lying) { ctx.translate(0, -8); ctx.rotate(-P.face * 1.35); }
      var climbing = P.mode === 'climb';
      ctx.scale(climbing ? 1 : P.face, 1);
      var sw = Math.sin(P.anim) * 0.5;
      /* Аяқтар */
      ctx.fillStyle = '#1d2a3f';
      ctx.save(); ctx.translate(-4, -32); ctx.rotate(climbing ? 0 : sw); ctx.fillRect(-4, 0, 8, 30); ctx.fillStyle = '#111'; ctx.fillRect(-4, 27, 11, 5); ctx.restore();
      ctx.fillStyle = '#22314a';
      ctx.save(); ctx.translate(4, -32); ctx.rotate(climbing ? 0 : -sw); ctx.fillRect(-4, 0, 8, 30); ctx.fillStyle = '#111'; ctx.fillRect(-4, 27, 11, 5); ctx.restore();
      if (climbing) {
        var cy = Math.sin(P.anim) * 4;
        ctx.fillStyle = '#111'; ctx.fillRect(-8, -4 + cy, 8, 4); ctx.fillRect(0, -4 - cy, 8, 4);
      }
      /* Дене */
      ctx.fillStyle = '#005BAA'; rr(-12, -62, 24, 33, 6); ctx.fill();
      ctx.fillStyle = '#d7e9fb'; ctx.fillRect(-12, -46, 24, 3);
      if (!climbing) { ctx.fillStyle = '#fff'; ctx.fillRect(4, -58, 6, 8); ctx.fillStyle = '#005BAA'; ctx.fillRect(5, -56, 4, 2); }
      /* Бас */
      ctx.fillStyle = '#e2b48c'; ctx.beginPath(); ctx.arc(0, -71, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1d16'; ctx.beginPath(); ctx.arc(climbing ? 0 : -1, climbing ? -72 : -74, 9, Math.PI, climbing ? 3 * Math.PI : 2 * Math.PI); ctx.fill();
      if (climbing) {
        ctx.fillStyle = '#005BAA';
        ctx.fillRect(-14, -78 + Math.sin(P.anim) * 5, 5, 20); ctx.fillRect(9, -78 - Math.sin(P.anim) * 5, 5, 20);
      } else {
        /* Қол мен құрал */
        ctx.fillStyle = '#004a8c';
        ctx.save(); ctx.translate(2, -58); ctx.rotate(P.tool ? -0.9 : sw * 0.8); ctx.fillRect(-3, 0, 6, 24); ctx.restore();
        if (P.tool) drawTool(P.tool, 22, -38, 0.85);
      }
      ctx.restore();
    }

    function faultIcon(type, x, y, s) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      if (type === 'smoke') {
        ctx.fillStyle = '#ff7a1a';
        ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(10, 0, 7, 7); ctx.quadraticCurveTo(0, 13, -7, 7); ctx.quadraticCurveTo(-10, 0, 0, -11); ctx.fill();
        ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(0, 4, 4, 0, 7); ctx.fill();
      } else if (type === 'power') {
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath(); ctx.moveTo(3, -12); ctx.lineTo(-7, 2); ctx.lineTo(-1, 2); ctx.lineTo(-4, 12); ctx.lineTo(7, -3); ctx.lineTo(1, -3); ctx.closePath(); ctx.fill();
      } else if (type === 'fiber') {
        ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(-3, -1); ctx.moveTo(3, 1); ctx.lineTo(11, -6); ctx.stroke();
        ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(4, 8); ctx.stroke();
      } else if (type === 'heat') {
        ctx.fillStyle = '#e8eef6'; rr(-3, -12, 6, 18, 3); ctx.fill();
        ctx.fillStyle = '#ff4d5e'; ctx.beginPath(); ctx.arc(0, 7, 5, 0, 7); ctx.fill(); ctx.fillRect(-1.5, -6, 3, 12);
      } else if (type === 'leak') {
        ctx.fillStyle = '#5ab0ff';
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(9, 2, 6, 7); ctx.arc(0, 5, 7, 0.3, Math.PI - 0.3); ctx.quadraticCurveTo(-9, 2, 0, -12); ctx.fill();
      } else if (type === 'tile') {
        ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]);
        ctx.strokeRect(-9, -9, 18, 18); ctx.setLineDash([]);
        ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(5, -2); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
      } else if (type === 'lock') {
        ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -3, 6, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#ffd34d'; ctx.fillRect(-8, -3, 16, 12);
      }
      ctx.restore();
    }

    function drawBubble(f) {
      var bx = f.x, by = f.top - 28;
      if (f.state === 'repaired') { bx = PANEL_X; by = 255; }
      var frac = f.state === 'repaired' ? 1 : Math.max(0, f.t / f.ttl);
      var urgent = frac < 0.3;
      var pulse = 1 + (urgent ? 0.08 * Math.sin(T * 14) : 0.04 * Math.sin(T * 5));
      ctx.save(); ctx.translate(bx, by); ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(10,16,28,.85)'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.stroke();
      ctx.strokeStyle = f.state === 'repaired' ? '#47d18c' : urgent ? '#ff4d5e' : frac < 0.6 ? '#ffb020' : '#47d18c';
      ctx.beginPath(); ctx.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
      faultIcon(f.state === 'repaired' ? 'lock' : f.type, 0, 0, 1);
      ctx.restore();
      var sub = null;
      if (f.state === 'repaired') sub = 'Құлыпты алыңыз';
      else if (f.type === 'power' && f.state === 'active' && S.hinted.power) sub = 'Алдымен — щит';
      else if (f.state === 'locked') sub = 'Қорек ажыратылған';
      if (S.hinted[f.type] && F[f.type].tool && f.state !== 'repaired') sub = toolName[F[f.type].tool];
      if (sub) {
        font(11, 700); ctx.textAlign = 'center';
        var tw = ctx.measureText(sub).width + 12;
        ctx.fillStyle = 'rgba(10,16,28,.85)'; rr(bx - tw / 2, by + 24, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#ffe9a8'; ctx.fillText(sub, bx, by + 37);
      }
    }

    function drawParticles() {
      particles.forEach(function (p) {
        if (p.c === 'smoke') {
          ctx.fillStyle = 'rgba(150,155,165,' + Math.max(0, 0.45 * p.life / p.max) + ')';
        } else ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      });
    }

    function drawPrompt(tg) {
      if (!tg) return;
      var text = null, prog = 0;
      if (tg.kind === 'hook') {
        var t = TOOLS[tg.i];
        text = 'E — ' + (P.tool === t.id ? 'орнына қою: ' : 'алу: ') + t.name;
      } else if (tg.kind === 'panel') {
        var pw = S.faults.filter(function (f) { return f.type === 'power'; })[0];
        text = pw && pw.state === 'repaired' ? 'E — құлыпты алып, қоректі қосу' : pw && pw.state === 'active' ? 'E — қоректі ажыратып, құлып ілу' : 'Электр щиті';
      } else {
        var f = tg.f;
        text = (P.fixing === f ? 'Ұстап тұрыңыз…' : 'E (ұстап тұру) — жою: ') + (P.fixing === f ? '' : F[f.type].label);
        prog = P.fixing === f ? f.prog / F[f.type].hold : 0;
      }
      font(13, 700); ctx.textAlign = 'center';
      var w = Math.min(520, ctx.measureText(text).width + 20);
      var px = Math.max(cam + w / 2 + 6, Math.min(cam + W - w / 2 - 6, P.x)), py = P.y - 112;
      ctx.fillStyle = 'rgba(10,16,28,.88)'; rr(px - w / 2, py - 18, w, 26, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(text, px, py);
      if (prog > 0) {
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(px - w / 2 + 8, py + 4, w - 16, 3);
        ctx.fillStyle = '#47d18c'; ctx.fillRect(px - w / 2 + 8, py + 4, (w - 16) * Math.min(1, prog), 3);
      }
    }

    function drawArrows() {
      S.faults.forEach(function (f) {
        var fx = f.state === 'repaired' ? PANEL_X : f.x;
        var left = fx < cam + 10, right = fx > cam + W - 10;
        if (!left && !right) return;
        var y = f.state === 'repaired' ? 300 : f.lvl === 1 ? 190 : 380;
        var x = left ? 26 : W - 26;
        var frac = f.state === 'repaired' ? 1 : f.t / f.ttl;
        ctx.fillStyle = frac < 0.3 ? 'rgba(255,77,94,.9)' : 'rgba(10,16,28,.85)';
        ctx.beginPath();
        if (left) { ctx.moveTo(4, y); ctx.lineTo(20, y - 18); ctx.lineTo(48, y - 18); ctx.lineTo(48, y + 18); ctx.lineTo(20, y + 18); }
        else { ctx.moveTo(W - 4, y); ctx.lineTo(W - 20, y - 18); ctx.lineTo(W - 48, y - 18); ctx.lineTo(W - 48, y + 18); ctx.lineTo(W - 20, y + 18); }
        ctx.closePath(); ctx.fill();
        faultIcon(f.state === 'repaired' ? 'lock' : f.type, left ? 32 : W - 32, y, 0.85);
      });
    }

    function drawHUD() {
      ctx.fillStyle = 'rgba(6,10,18,.78)';
      ctx.fillRect(0, 0, W, 36);
      font(14, 700); ctx.textAlign = 'left';
      var low = S.time < 20;
      ctx.fillStyle = low ? '#ff6b78' : '#fff';
      ctx.fillText('Ауысым ' + App.fmtTime(S.time), 12, 23);
      ctx.fillStyle = '#ffe14d'; ctx.fillText('Ұпай ' + S.score, 132, 23);
      ctx.fillStyle = S.accidents ? '#ff6b78' : '#c9d5e6'; ctx.fillText('Авария ' + S.accidents + '/' + D.maxAccidents, 238, 23);
      ctx.fillStyle = S.violations ? '#ff6b78' : '#c9d5e6'; ctx.fillText('Бұзушылық ' + S.violations, 352, 23);
      /* Шағын карта */
      var mx = 490, mw = 240, sc = mw / WORLD;
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(mx, 6, mw, 24);
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      ctx.fillRect(mx, 26, mw, 2);
      ctx.fillRect(mx + MEZZ_X0 * sc, 15, (MEZZ_X1 - MEZZ_X0) * sc, 2);
      ctx.fillStyle = '#ffc21a'; ctx.fillRect(mx + (HOOK_X0 - 30) * sc, 22, (HOOK_DX * 5 + 60) * sc, 3);
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.strokeRect(mx + cam * sc, 7, W * sc, 22);
      S.faults.forEach(function (f) {
        var fx = f.state === 'repaired' ? PANEL_X : f.x;
        var frac = f.state === 'repaired' ? 1 : f.t / f.ttl;
        ctx.fillStyle = f.state === 'repaired' ? '#47d18c' : frac < 0.3 ? '#ff4d5e' : '#ffb020';
        ctx.beginPath(); ctx.arc(mx + fx * sc, f.lvl === 1 ? 12 : 22, 3.5, 0, 7); ctx.fill();
      });
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + P.x * sc, P.lvl === 1 || P.mode === 'climb' ? 11 : 22, 3, 0, 7); ctx.fill();
      /* Қолдағы құрал */
      ctx.textAlign = 'right'; font(13, 700);
      ctx.fillStyle = '#c9d5e6';
      ctx.fillText(P.tool ? 'Қолда: ' + toolName[P.tool] : 'Қол бос', W - 12, 23);
    }

    function drawMsg() {
      if (!S.msg) return;
      font(15, 700); ctx.textAlign = 'center';
      var lines = wrap(S.msg.text, 640);
      var h = lines.length * 20 + 14, w = 0;
      lines.forEach(function (l) { w = Math.max(w, ctx.measureText(l).width); });
      w += 30;
      var a = Math.min(1, S.msg.t / 0.3);
      ctx.globalAlpha = a;
      var col = { info: 'rgba(10,16,28,.88)', warn: 'rgba(120,70,0,.92)', bad: 'rgba(150,20,35,.94)', good: 'rgba(14,96,62,.94)' }[S.msg.kind];
      ctx.fillStyle = col; rr(W / 2 - w / 2, 46, w, h, 10); ctx.fill();
      ctx.fillStyle = '#fff';
      lines.forEach(function (l, k) { ctx.fillText(l, W / 2, 66 + k * 20); });
      ctx.globalAlpha = 1;
    }

    function draw() {
      T = performance.now() / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      ctx.translate(-cam, 0);
      drawRoom();
      drawMezz();
      RACKS.forEach(function (r) { if (r.x > cam - 60 && r.x < cam + W + 60) drawRack(r); });
      UPS.forEach(drawUPS);
      drawPanel();
      drawToolWall();
      drawFloor();
      if (S) S.faults.forEach(drawHoleAndLeak);
      LADDERS.forEach(drawLadder);
      if (S) {
        drawPlayer();
        drawParticles();
        S.faults.forEach(drawBubble);
        if (mode === 'play') drawPrompt(target());
      }
      ctx.restore();
      if (S) {
        drawArrows();
        drawHUD();
        drawMsg();
        if (S.flash > 0) { ctx.fillStyle = 'rgba(255,40,60,' + (S.flash * 0.8) + ')'; ctx.fillRect(0, 0, W, H); }
      }
    }

    function drawStill() {
      cam = 560;
      T = 0;
      var keep = S; S = null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save(); ctx.translate(-cam, 0);
      drawRoom(); drawMezz();
      RACKS.forEach(drawRack); UPS.forEach(drawUPS); drawPanel(); drawToolWall(); drawFloor(); LADDERS.forEach(drawLadder);
      ctx.restore();
      S = keep;
    }

    /* Тексеру үшін: ойын күйін сырттан оқуға болады (өзгертпейді) */
    canvas._kz = function () { return { mode: mode, S: S, P: P, cam: cam }; };

    intro();
  });
})();
