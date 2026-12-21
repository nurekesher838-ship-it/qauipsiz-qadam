/* AMAN QADAM — «Серверлік залдағы кезекшілік», 3D нұсқасы (Three.js, тек осы бетте жүктеледі).
   Ережелер мен мәтіндер 2D нұсқамен ортақ: DATA.kezek. Камера кейіпкердің артында жүреді.
   Өлшем бірлігі — метр. Зал: x ∈ [-12, 12], z ∈ [-7, 7], биіктігі 3,6 м. */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;

  var threeP = null;
  function loadThree() {
    if (!threeP) threeP = import(new URL('vendor/three/three.module.js', document.baseURI).href);
    return threeP;
  }

  /* ---------- Зал жоспары ---------- */
  var RX = 12, RZ = 7, RH = 3.6, PR = 0.3;
  var ROWS = [{ z: -3.4, n: 'A' }, { z: 0, n: 'B' }, { z: 3.4, n: 'C' }];
  var RACK_W = 0.6, RACK_D = 1.1, RACK_H = 2.0, ROW_X0 = -5.5, ROW_N = 12;
  var ROW_X1 = ROW_X0 + RACK_W * ROW_N;
  var HOOK_Z0 = -1.5, HOOK_DZ = 0.65, HOOK_X = -11.72;
  /* Сөреге қарағанда сол жақ — +z: 1-құрал сол жақта тұруы үшін реті кері */
  function hookZ(k) { return HOOK_Z0 + (5 - k) * HOOK_DZ; }
  var PANEL = { x: -11.85, z: -5, box: [-12, -11.7, -5.45, -4.55] };
  var CRAC_Z = 6.55, AISLE_C = 5.0;
  var HOLE_AISLES = [-5.45, -1.7, 1.7];

  var SCRIPT = [[1.5, 'fiber'], [9, 'smoke'], [19, 'leak'], [30, 'power'], [44, 'heat'], [57, 'tile']];
  var WEIGHTS = { smoke: 3, fiber: 3, power: 1.5, heat: 2, leak: 1.3, tile: 1.5 };

  function boxDist(b, x, z) {
    var dx = Math.max(b[0] - x, 0, x - b[1]), dz = Math.max(b[2] - z, 0, z - b[3]);
    return Math.sqrt(dx * dx + dz * dz);
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* Ақау белгішесі (2D нұсқадағыдай) */
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function faultIcon(c, type, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (type === 'smoke') {
      c.fillStyle = '#ff7a1a';
      c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(10, 0, 7, 7); c.quadraticCurveTo(0, 13, -7, 7); c.quadraticCurveTo(-10, 0, 0, -11); c.fill();
      c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(0, 4, 4, 0, 7); c.fill();
    } else if (type === 'power') {
      c.fillStyle = '#ffd34d';
      c.beginPath(); c.moveTo(3, -12); c.lineTo(-7, 2); c.lineTo(-1, 2); c.lineTo(-4, 12); c.lineTo(7, -3); c.lineTo(1, -3); c.closePath(); c.fill();
    } else if (type === 'fiber') {
      c.strokeStyle = '#f2c230'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-11, 6); c.lineTo(-3, -1); c.moveTo(3, 1); c.lineTo(11, -6); c.stroke();
      c.strokeStyle = '#ff4d5e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-4, -8); c.lineTo(4, 8); c.stroke();
    } else if (type === 'heat') {
      c.fillStyle = '#e8eef6'; rr(c, -3, -12, 6, 18, 3); c.fill();
      c.fillStyle = '#ff4d5e'; c.beginPath(); c.arc(0, 7, 5, 0, 7); c.fill(); c.fillRect(-1.5, -6, 3, 12);
    } else if (type === 'leak') {
      c.fillStyle = '#5ab0ff';
      c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(9, 2, 6, 7); c.arc(0, 5, 7, 0.3, Math.PI - 0.3); c.quadraticCurveTo(-9, 2, 0, -12); c.fill();
    } else if (type === 'tile') {
      c.strokeStyle = '#ffd34d'; c.lineWidth = 2.5; c.setLineDash([4, 3]); c.strokeRect(-9, -9, 18, 18); c.setLineDash([]);
      c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(-5, -2); c.lineTo(5, -2); c.lineTo(0, 6); c.closePath(); c.fill();
    } else if (type === 'lock') {
      c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(0, -3, 6, Math.PI, 0); c.stroke();
      c.fillStyle = '#ffd34d'; c.fillRect(-8, -3, 16, 12);
    }
    c.restore();
  }

  App.route('kezek3d', function (view) {
    var D = DATA.kezek, TOOLS = D.tools, F = D.faults, M = D.msg;
    var toolName = {};
    TOOLS.forEach(function (t) { toolName[t.id] = t.name; });

    var alive = true, mode = 'loading';
    var THREE = null, renderer = null, scene = null, camera = null, W3 = null;
    var raf = 0, last = 0, S = null, P = null;
    var keys = { f: false, b: false, l: false, r: false, act: false };
    var joy = { x: 0, y: 0 };
    var actPressed = false, sound = true, actx = null;

    /* ---------- Бет ---------- */
    view.innerHTML =
      '<div class="pagehead"><a class="back" href="#/academy">' + icon('back') + ' Академия</a><h1>Ойын: Серверлік залдағы кезекшілік · 3D</h1></div>' +
      '<div class="kz-bar">' +
      '<button class="btn sm" id="kzPause" type="button">Үзіліс</button>' +
      '<button class="btn sm" id="kzSound" type="button">Дыбыс: қосулы</button>' +
      '<button class="btn sm" id="kzFull" type="button">Толық экран</button>' +
      '<a class="btn sm" href="#/kezek">2D нұсқасы</a>' +
      '</div>' +
      '<div class="kz-stage k3" id="kzStage">' +
      '<div class="k3-view" id="k3View">' +
      '<canvas class="k3-gl" id="k3Canvas" aria-label="Ойын алаңы: серверлік зал, 3D"></canvas>' +
      '<div class="k3-hud" id="k3Hud"></div>' +
      '<canvas class="k3-map" id="k3Map" width="220" height="128" aria-hidden="true"></canvas>' +
      '<div class="k3-msg" id="k3Msg" hidden></div>' +
      '<div class="k3-prompt" id="k3Prompt" hidden><span></span><i><b></b></i></div>' +
      '<div class="k3-ind" id="k3Ind"></div>' +
      '</div>' +
      '<div class="kz-over" id="kzOver"></div>' +
      '<div class="kz-touch k3-touch" id="kzTouch">' +
      '<div class="kz-pad"><button type="button" class="kz-pz" id="kzPause2" aria-label="Үзіліс">II</button>' +
      '<div class="k3-joy" id="k3Joy" aria-label="Жүру"><div class="k3-knob" id="k3Knob"></div></div></div>' +
      '<div class="kz-pad"><button type="button" data-k="act" class="kz-act">Әрекет</button></div>' +
      '</div>' +
      '</div>';

    var stage = view.querySelector('#kzStage'), over = view.querySelector('#kzOver');
    var viewEl = view.querySelector('#k3View'), glCanvas = view.querySelector('#k3Canvas');
    var hudEl = view.querySelector('#k3Hud'), msgEl = view.querySelector('#k3Msg');
    var promptEl = view.querySelector('#k3Prompt'), indEl = view.querySelector('#k3Ind');
    var mapC = view.querySelector('#k3Map'), mctx = mapC.getContext('2d');

    function showOver(html) { over.innerHTML = html; over.hidden = false; }
    function hideOver() { over.hidden = true; over.innerHTML = ''; }
    showOver('<div class="kz-card small"><h2>Жүктелуде…</h2><p>3D зал дайындалып жатыр.</p></div>');

    /* ---------- Басқару ---------- */
    var CODES = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', KeyE: 'act', Space: 'act', Enter: 'act' };
    function onKeyDown(e) {
      if ((mode === 'play' || mode === 'pause') && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); togglePause(); return; }
      if (mode !== 'play') return;
      var k = CODES[e.code];
      if (k) {
        e.preventDefault();
        if (k === 'act' && !keys.act && !e.repeat) actPressed = true;
        keys[k] = true; return;
      }
      var m = /^Digit([1-6])$/.exec(e.code);
      if (m && P && P.x < -10.6) { e.preventDefault(); takeTool(+m[1] - 1); }
    }
    function onKeyUp(e) { var k = CODES[e.code]; if (k) keys[k] = false; }
    function clearInput() { keys.f = keys.b = keys.l = keys.r = keys.act = false; joy.x = joy.y = 0; knob.style.transform = ''; }
    function onVis() { if (document.hidden && mode === 'play') togglePause(); }

    var joyEl = view.querySelector('#k3Joy'), knob = view.querySelector('#k3Knob'), joyId = null, joyC = null;
    joyEl.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      joyId = e.pointerId;
      var r = joyEl.getBoundingClientRect();
      joyC = [r.left + r.width / 2, r.top + r.height / 2];
      try { joyEl.setPointerCapture(e.pointerId); } catch (er) { /* міндетті емес */ }
      joyMove(e);
    });
    function joyMove(e) {
      if (e.pointerId !== joyId || !joyC) return;
      var dx = e.clientX - joyC[0], dy = e.clientY - joyC[1], R = 46, l = Math.sqrt(dx * dx + dy * dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      joy.x = dx / R; joy.y = dy / R;
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
    function joyUp(e) { if (e.pointerId !== joyId) return; joyId = null; joy.x = joy.y = 0; knob.style.transform = ''; }
    joyEl.addEventListener('pointermove', joyMove);
    joyEl.addEventListener('pointerup', joyUp);
    joyEl.addEventListener('pointercancel', joyUp);

    var actBtn = view.querySelector('#kzTouch [data-k=act]');
    actBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); if (mode !== 'play') return; if (!keys.act) actPressed = true; keys.act = true; actBtn.classList.add('on'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { actBtn.addEventListener(ev, function (e) { e.preventDefault(); keys.act = false; actBtn.classList.remove('on'); }); });
    actBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInput);
    document.addEventListener('visibilitychange', onVis);

    view.querySelector('#kzPause').addEventListener('click', togglePause);
    view.querySelector('#kzPause2').addEventListener('click', togglePause);
    view.querySelector('#kzSound').addEventListener('click', function () { sound = !sound; this.textContent = 'Дыбыс: ' + (sound ? 'қосулы' : 'өшірулі'); });

    var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    function isFull() { return !!document.fullscreenElement || stage.classList.contains('kz-fs'); }
    function enterFull() {
      stage.classList.add('kz-fs');
      if (stage.requestFullscreen) {
        stage.requestFullscreen().then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
        }).catch(function () {});
      }
      setTimeout(resize, 60);
    }
    function exitFull() {
      stage.classList.remove('kz-fs');
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
      setTimeout(resize, 60);
    }
    function onFsChange() { if (!document.fullscreenElement && !touch) stage.classList.remove('kz-fs'); setTimeout(resize, 60); }
    document.addEventListener('fullscreenchange', onFsChange);
    view.querySelector('#kzFull').addEventListener('click', function () { if (isFull()) exitFull(); else enterFull(); });

    var ro = window.ResizeObserver ? new ResizeObserver(function () { resize(); }) : null;
    if (ro) ro.observe(viewEl); else window.addEventListener('resize', resize);

    App.onLeave(function () {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInput);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (ro) ro.disconnect();
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
      if (actx) { try { actx.close(); } catch (e) { /* жабылған */ } }
      if (renderer) {
        scene.traverse(function (o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); });
        });
        renderer.dispose();
        if (renderer.forceContextLoss) renderer.forceContextLoss();
      }
    });

    /* ---------- Дыбыс ---------- */
    function beep(freq, dur, type, vol, delay) {
      if (!sound || !actx) return;
      var t0 = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    var sfx = {
      alarm: function () { beep(880, 0.12, 'square', 0.05); beep(660, 0.16, 'square', 0.05, 0.14); },
      take: function () { beep(520, 0.06, 'triangle', 0.08); },
      good: function () { beep(660, 0.1, 'triangle', 0.09); beep(880, 0.1, 'triangle', 0.09, 0.09); beep(1175, 0.16, 'triangle', 0.09, 0.18); },
      bad: function () { beep(140, 0.35, 'sawtooth', 0.08); },
      wrong: function () { beep(300, 0.12, 'square', 0.06); beep(240, 0.16, 'square', 0.06, 0.12); },
      lock: function () { beep(330, 0.08, 'square', 0.07); beep(220, 0.12, 'square', 0.07, 0.08); }
    };

    /* ---------- 3D сахна ---------- */
    function canvasTex(w, h, draw) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    }
    function lam(color, extra) {
      var o = { color: color };
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      return new THREE.MeshLambertMaterial(o);
    }
    function box(w, h, d, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x || 0, y || 0, z || 0);
      (parent || scene).add(m);
      return m;
    }
    function label(text, opts) {
      opts = opts || {};
      var tex = canvasTex(opts.w || 256, opts.h || 64, function (c, w, h) {
        c.fillStyle = opts.bg || '#ffc21a'; rr(c, 0, 0, w, h, 10); c.fill();
        c.fillStyle = opts.fg || '#2b2100';
        c.font = '800 ' + (opts.size || 30) + 'px system-ui, Arial, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(text, w / 2, h / 2 + 1);
      });
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    }

    function makeTool(id) {
      var g = new THREE.Group();
      if (id === 'co2' || id === 'water') {
        var red = lam(0xd62f2f);
        var body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 14), red); body.position.y = 0; g.add(body);
        box(0.06, 0.06, 0.06, lam(0x222222), 0, 0.24, 0, g);
        if (id === 'co2') {
          var horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 10), lam(0x222222));
          horn.position.set(0, 0.2, 0.1); horn.rotation.x = 1.9; g.add(horn);
          box(0.12, 0.08, 0.005, label('CO₂', { bg: '#ffffff', fg: '#c62828', w: 128, h: 80, size: 54 }), 0, 0.02, 0.076, g);
        } else {
          var band = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.09, 14), lam(0x2f7de1)); g.add(band);
          box(0.1, 0.06, 0.005, label('СУ', { bg: '#2f7de1', fg: '#ffffff', w: 128, h: 80, size: 56 }), 0, 0, 0.08, g);
        }
      } else if (id === 'gloves') {
        var y = lam(0xf2c230);
        box(0.14, 0.2, 0.05, y, 0, 0, 0, g);
        for (var f = 0; f < 4; f++) box(0.028, 0.09, 0.04, y, -0.05 + f * 0.034, 0.14, 0, g);
        var th = box(0.03, 0.08, 0.04, y, 0.09, 0.03, 0, g); th.rotation.z = -0.6;
        box(0.15, 0.04, 0.055, lam(0xc62828), 0, -0.11, 0, g);
      } else if (id === 'patch') {
        var tor = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.013, 8, 24), lam(0xf2c230)); g.add(tor);
        box(0.03, 0.06, 0.03, lam(0x2f7de1), -0.06, -0.13, 0, g); box(0.03, 0.06, 0.03, lam(0x2f7de1), 0.06, -0.13, 0, g);
      } else if (id === 'filter') {
        box(0.32, 0.26, 0.04, lam(0xd9dee6), 0, 0, 0, g);
        for (var k = -2; k <= 2; k++) box(0.012, 0.26, 0.045, lam(0x8693a5), k * 0.06, 0, 0, g);
      } else if (id === 'mop') {
        var can = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 14), lam(0x2f7de1)); g.add(can);
        box(0.21, 0.04, 0.21, lam(0x1b4f99), 0, 0.13, 0, g);
        var hose = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 16, Math.PI * 1.3), lam(0x222222));
        hose.position.set(0.06, 0.2, 0); g.add(hose);
      }
      return g;
    }

    function makeWorker() {
      var root = new THREE.Group(), body = new THREE.Group();
      root.add(body);
      var blue = lam(0x005BAA), dark = lam(0x1d2a3f), skin = lam(0xe2b48c), hair = lam(0x2a1d16), shoe = lam(0x111111);
      function leg(x) {
        var p = new THREE.Group(); p.position.set(x, 0.86, 0); body.add(p);
        box(0.17, 0.82, 0.19, dark, 0, -0.41, 0, p);
        box(0.18, 0.08, 0.28, shoe, 0, -0.82, 0.04, p);
        return p;
      }
      function arm(x) {
        var p = new THREE.Group(); p.position.set(x, 1.42, 0); body.add(p);
        box(0.12, 0.56, 0.13, blue, 0, -0.28, 0, p);
        box(0.1, 0.1, 0.1, skin, 0, -0.6, 0, p);
        return p;
      }
      var lL = leg(0.11), lR = leg(-0.11);
      box(0.48, 0.62, 0.28, blue, 0, 1.15, 0, body);
      box(0.485, 0.05, 0.285, lam(0xd7e9fb), 0, 1.2, 0, body);
      box(0.08, 0.1, 0.01, lam(0xffffff), -0.12, 1.33, 0.145, body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), skin); head.position.y = 1.62; body.add(head);
      var hr = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), hair); hr.position.y = 1.64; hr.rotation.x = -0.25; body.add(hr);
      var aL = arm(0.31), aR = arm(-0.31);
      var hand = new THREE.Group(); hand.position.set(0, -0.62, 0.04); aR.add(hand);
      return { root: root, body: body, lL: lL, lR: lR, aL: aL, aR: aR, hand: hand, tool: null, toolId: null };
    }

    function buildWorld() {
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0c1524);
      scene.fog = new THREE.Fog(0x0c1524, 16, 34);
      camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 80);
      scene.add(new THREE.HemisphereLight(0xe6f0ff, 0x2a3446, 1.35));
      var dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(-4, 10, 3); scene.add(dl);

      W3 = { racks: [], ups: [], crac: [], hooks: [], colliders: [], blinkA: null, blinkB: null, rackMats: [] };

      /* Еден: 0,6 м плиталар */
      var floorTex = canvasTex(128, 128, function (c, w) {
        c.fillStyle = '#7a8899'; c.fillRect(0, 0, w, w);
        c.fillStyle = '#8c9aab'; c.fillRect(3, 3, w - 6, w - 6);
        c.fillStyle = 'rgba(0,0,0,.08)'; for (var i = 16; i < w; i += 16) for (var j = 16; j < w; j += 16) c.fillRect(i, j, 3, 3);
      });
      floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
      floorTex.repeat.set(2 * RX / 0.6, 2 * RZ / 0.6);
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX, 2 * RZ), lam(0xffffff, { map: floorTex }));
      floor.rotation.x = -Math.PI / 2; scene.add(floor);

      /* Қабырғалар мен төбе */
      var wallM = lam(0x2a3b55), ceilM = lam(0x1a2536);
      box(2 * RX, RH, 0.2, wallM, 0, RH / 2, -RZ - 0.1); box(2 * RX, RH, 0.2, wallM, 0, RH / 2, RZ + 0.1);
      box(0.2, RH, 2 * RZ, wallM, -RX - 0.1, RH / 2, 0); box(0.2, RH, 2 * RZ, wallM, RX + 0.1, RH / 2, 0);
      box(2 * RX, 0.1, 2 * RZ, ceilM, 0, RH + 0.05, 0);
      var lightM = new THREE.MeshBasicMaterial({ color: 0xe8f6ff });
      for (var lx = -9; lx <= 9; lx += 4.5) for (var lz = -5; lz <= 5; lz += 5) box(1.6, 0.04, 0.4, lightM, lx, RH - 0.02, lz);
      /* Қабырғадағы жолақ */
      var stripe = lam(0x005BAA);
      box(2 * RX, 0.12, 0.02, stripe, 0, 1.0, -RZ + 0.01); box(2 * RX, 0.12, 0.02, stripe, 0, 1.0, RZ - 0.01);
      box(0.02, 0.12, 2 * RZ, stripe, RX - 0.01, 1.0, 0);
      /* Есік */
      box(1.0, 2.1, 0.06, lam(0x3a4e6c), -10, 1.05, -RZ + 0.03);
      box(0.5, 0.18, 0.02, label('ШЫҒУ', { bg: '#2e9d5b', fg: '#fff', w: 256, h: 92, size: 52 }), -10, 2.35, -RZ + 0.06);

      /* Стойкаларға LED суреті: екі кадр — жыпылықтау үшін */
      function rackFace(seed) {
        return canvasTex(64, 128, function (c) {
          c.fillStyle = '#111823'; c.fillRect(0, 0, 64, 128);
          for (var k = 0; k < 13; k++) {
            var y = 6 + k * 9;
            c.fillStyle = '#263244'; c.fillRect(5, y, 54, 7);
            var r1 = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453; r1 -= Math.floor(r1);
            c.fillStyle = r1 > 0.35 ? '#3ef08a' : '#1a4a32'; c.fillRect(9, y + 2, 3, 3);
            c.fillStyle = r1 > 0.6 ? '#3fa8ff' : '#26405a'; c.fillRect(15, y + 2, 3, 3);
            c.fillStyle = '#1b2533'; c.fillRect(24, y + 1, 30, 5);
          }
        });
      }
      W3.blinkA = rackFace(1); W3.blinkB = rackFace(2);
      var sideM = lam(0x161e2a);
      W3.faceMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: W3.blinkA, emissive: 0xffffff, emissiveMap: W3.blinkA, emissiveIntensity: 0.35 });
      var trayM = lam(0xe8b923);
      ROWS.forEach(function (row) {
        for (var i = 0; i < ROW_N; i++) {
          var x = ROW_X0 + RACK_W / 2 + i * RACK_W;
          var m = box(RACK_W - 0.02, RACK_H, RACK_D, [sideM, sideM, sideM, sideM, W3.faceMat, W3.faceMat], x, RACK_H / 2, row.z);
          W3.racks.push({ x: x, z: row.z, name: row.n + (i + 1), box: [x - RACK_W / 2, x + RACK_W / 2, row.z - RACK_D / 2, row.z + RACK_D / 2], mesh: m });
        }
        W3.colliders.push([ROW_X0, ROW_X1, row.z - RACK_D / 2, row.z + RACK_D / 2]);
        box(ROW_X1 - ROW_X0, 0.06, 0.4, trayM, (ROW_X0 + ROW_X1) / 2, 3.38, row.z);
        box(0.04, RH - 3.38, 0.04, lam(0x34445c), ROW_X0 + 0.3, (RH + 3.38) / 2, row.z);
        box(0.04, RH - 3.38, 0.04, lam(0x34445c), ROW_X1 - 0.3, (RH + 3.38) / 2, row.z);
        box(0.6, 0.16, 0.02, label('ҚАТАР ' + row.n, { bg: '#0f1724', fg: '#9fb3cc', w: 256, h: 68, size: 34 }), ROW_X0 - 0.01, 2.2, row.z);
      });

      /* ҮҚК шкафтары (шығыс қабырға) */
      var upsFace = function (n) {
        return canvasTex(128, 256, function (c) {
          c.fillStyle = '#2b3442'; c.fillRect(0, 0, 128, 256);
          c.fillStyle = '#353f4f'; c.fillRect(6, 6, 56, 244); c.fillRect(66, 6, 56, 244);
          c.fillStyle = '#0f1724'; c.fillRect(14, 24, 40, 22);
          c.fillStyle = '#47d18c'; c.fillRect(18, 30, 30, 4); c.fillRect(18, 38, 20, 4);
          c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(94, 22); c.lineTo(112, 52); c.lineTo(76, 52); c.closePath(); c.fill();
          c.fillStyle = '#111'; c.font = '900 22px Arial'; c.textAlign = 'center'; c.fillText('!', 94, 49);
          c.fillStyle = '#9fb3cc'; c.font = '800 18px system-ui, Arial'; c.fillText('ҮҚК-' + n, 64, 84);
        });
      };
      for (var i = 0; i < 3; i++) {
        var uz = -3.6 + i * 1.3, ux = RX - 0.42;
        var fm = lam(0xffffff, { map: upsFace(i + 1) });
        var um = box(0.8, 1.9, 1.1, [lam(0x2b3442), fm, lam(0x2b3442), lam(0x2b3442), lam(0x2b3442), lam(0x2b3442)], ux, 0.95, uz);
        var tag = box(0.01, 0.2, 0.36, label('ҚОСПАҢЫЗ!', { bg: '#ffe14d', fg: '#c62828', w: 256, h: 140, size: 40 }), ux - 0.41, 1.2, uz);
        tag.rotation.y = 0; tag.visible = false;
        tag.material = [lam(0xffe14d), tag.material, lam(0xffe14d), lam(0xffe14d), lam(0xffe14d), lam(0xffe14d)];
        W3.ups.push({ x: ux, z: uz, name: 'ҮҚК-' + (i + 1), box: [ux - 0.4, ux + 0.4, uz - 0.55, uz + 0.55], mesh: um, tag: tag });
        W3.colliders.push([ux - 0.4, ux + 0.4, uz - 0.55, uz + 0.55]);
      }

      /* Кондиционерлер (оңтүстік қабырға) */
      var cracFace = canvasTex(128, 128, function (c) {
        c.fillStyle = '#c3ccd8'; c.fillRect(0, 0, 128, 128);
        c.fillStyle = '#a9b4c3'; c.fillRect(8, 40, 112, 80);
        c.strokeStyle = '#8693a5'; c.lineWidth = 3;
        for (var y = 46; y < 118; y += 8) { c.beginPath(); c.moveTo(10, y); c.lineTo(118, y); c.stroke(); }
      });
      W3.dispOk = label('18°C', { bg: '#142033', fg: '#47d18c', w: 128, h: 56, size: 30 });
      W3.dispBad = label('ҚАТЕ', { bg: '#142033', fg: '#ff4d5e', w: 128, h: 56, size: 30 });
      W3.dispOff = label('ҚАТЕ', { bg: '#142033', fg: '#6b1a22', w: 128, h: 56, size: 30 });
      [-6, -0.5, 5].forEach(function (cx, k) {
        var cm = lam(0xffffff, { map: cracFace });
        box(1.8, 2.0, 0.9, [lam(0xc3ccd8), lam(0xc3ccd8), lam(0xc3ccd8), lam(0xc3ccd8), lam(0xc3ccd8), cm], cx, 1.0, CRAC_Z);
        var disp = box(0.5, 0.22, 0.01, W3.dispOk, cx - 0.4, 1.75, CRAC_Z - 0.455);
        disp.material = W3.dispOk;
        box(0.5, 0.18, 0.01, label('К-' + (k + 1), { bg: '#c3ccd8', fg: '#425066', w: 128, h: 46, size: 30 }), cx + 0.5, 1.75, CRAC_Z - 0.455);
        /* Қызу белгісі: С қатарының үстіндегі қызыл аймақ */
        var hz = new THREE.Mesh(new THREE.BoxGeometry(3.2, RACK_H + 0.05, RACK_D + 0.06), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.18, depthWrite: false }));
        hz.position.set(Math.max(ROW_X0 + 1.6, Math.min(ROW_X1 - 1.6, cx)), RACK_H / 2, ROWS[2].z); hz.visible = false; scene.add(hz);
        W3.crac.push({ x: cx, z: CRAC_Z, name: 'К-' + (k + 1), box: [cx - 0.9, cx + 0.9, CRAC_Z - 0.45, CRAC_Z + 0.45], disp: disp, heat: hz });
        W3.colliders.push([cx - 0.9, cx + 0.9, CRAC_Z - 0.45, CRAC_Z + 0.45]);
      });

      /* Электр щиті */
      var panelFace = canvasTex(128, 256, function (c) {
        c.fillStyle = '#b3bdc9'; c.fillRect(0, 0, 128, 256);
        c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(64, 14); c.lineTo(86, 50); c.lineTo(42, 50); c.closePath(); c.fill();
        c.fillStyle = '#111'; c.font = '900 26px Arial'; c.textAlign = 'center'; c.fillText('!', 64, 47);
        c.fillStyle = '#26364f'; c.font = '800 15px system-ui, Arial'; c.fillText('ЭЛЕКТР ЩИТІ', 64, 76);
        c.fillStyle = '#2b3442'; c.fillRect(24, 92, 80, 110);
      });
      box(0.3, 1.8, 0.9, [lam(0xffffff, { map: panelFace }), lam(0x9aa6b4), lam(0x9aa6b4), lam(0x9aa6b4), lam(0x9aa6b4), lam(0x9aa6b4)], PANEL.x, 1.1, PANEL.z);
      W3.handle = box(0.06, 0.24, 0.12, lam(0x2e9d5b), PANEL.x + 0.17, 1.15, PANEL.z);
      W3.lock = box(0.08, 0.14, 0.12, lam(0xc62828), PANEL.x + 0.2, 0.92, PANEL.z + 0.14);
      W3.lockTag = box(0.01, 0.16, 0.5, label('ҚОСПАҢЫЗ!', { bg: '#ffe14d', fg: '#c62828', w: 256, h: 82, size: 40 }), PANEL.x + 0.16, 0.6, PANEL.z);
      W3.lockTag.material = [W3.lockTag.material, lam(0xffe14d), lam(0xffe14d), lam(0xffe14d), lam(0xffe14d), lam(0xffe14d)];
      W3.lock.visible = W3.lockTag.visible = false;
      W3.colliders.push(PANEL.box);

      /* Құралдар сөресі (батыс қабырға) */
      var z0 = HOOK_Z0 - 0.45, z1 = HOOK_Z0 + HOOK_DZ * 5 + 0.45;
      var boardTex = canvasTex(512, 160, function (c, w, h) {
        c.fillStyle = '#2c3b52'; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(0,0,0,.25)'; for (var yy = 8; yy < h; yy += 14) for (var xx = 8; xx < w; xx += 14) c.fillRect(xx, yy, 3, 3);
        c.fillStyle = '#c9d5e6'; c.font = '800 24px system-ui, Arial'; c.textAlign = 'center';
        for (var k = 0; k < 6; k++) c.fillText(String(k + 1), (z1 - hookZ(k)) / (z1 - z0) * w, h - 12);
      });
      var board = box(0.04, 1.1, z1 - z0, [lam(0xffffff, { map: boardTex }), lam(0x2c3b52), lam(0x2c3b52), lam(0x2c3b52), lam(0x2c3b52), lam(0x2c3b52)], -RX + 0.02, 1.35, (z0 + z1) / 2);
      board.geometry.groups.forEach(function () {});
      box(0.02, 0.2, 1.8, label('ҚҰРАЛДАР СӨРЕСІ', { w: 512, h: 64, size: 34 }), -RX + 0.05, 2.05, (z0 + z1) / 2).material =
        [label('ҚҰРАЛДАР СӨРЕСІ', { w: 512, h: 64, size: 34 }), lam(0xffc21a), lam(0xffc21a), lam(0xffc21a), lam(0xffc21a), lam(0xffc21a)];
      TOOLS.forEach(function (t, k) {
        var tm = makeTool(t.id);
        tm.position.set(HOOK_X + 0.08, 1.4, hookZ(k));
        tm.rotation.y = Math.PI / 2;
        scene.add(tm);
        W3.hooks.push({ z: hookZ(k), mesh: tm });
      });
      /* Сөренің бетінен өзгеше: плита мен есікті қате бояп алмау үшін текстура бағытын тексереміз */

      /* Кейіпкер */
      W3.worker = makeWorker();
      scene.add(W3.worker.root);

      /* Бөлшектерге арналған жұмсақ дақ */
      W3.puff = canvasTex(64, 64, function (c) {
        var g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      });
      W3.parts = [];
      W3.holeMat = new THREE.MeshBasicMaterial({ color: 0x05080d });
      W3.tileMat = lam(0x8c9aab);
      W3.puddleMat = new THREE.MeshBasicMaterial({ color: 0x5aaaff, transparent: true, opacity: 0.55, depthWrite: false });
      W3.ledMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e });
      W3.glowMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.5, depthWrite: false });
    }

    function initRenderer() {
      renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: !touch, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2));
      buildWorld();
      resize();
    }

    function resize() {
      if (!renderer) return;
      var w = viewEl.clientWidth, h = viewEl.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (mode !== 'play') render();
    }

    /* ---------- Кіріспе / үзіліс / нәтиже ---------- */
    function intro() {
      mode = 'intro';
      var best = (App.state.kezek3d && App.state.kezek3d.best) || 0;
      showOver(
        '<div class="kz-card">' +
        '<h2>Серверлік залдағы кезекшілік · 3D</h2>' +
        '<p>Сіз — деректер орталығының кезекші инженерісіз. Ауысым екі жарым минутқа созылады, ал залда бірінен соң бірі ақау шығады. Сөреден дұрыс құралды алып, ақауға жетіп, оны уақыт біткенше жойыңыз.</p>' +
        '<ul>' +
        '<li><b>Жүру:</b> W, S немесе ↑ ↓ — алға және артқа; A, D немесе ← → — бұрылу. Телефонда — сол жақтағы джойстик.</li>' +
        '<li><b>Әрекет:</b> E немесе бос орын — құралды алу, щиттегі қоректі ажырату. Ақауды жою үшін батырманы басып ұстап тұрыңыз.</li>' +
        '<li>Құралдар сөресі — батыс қабырғада, электр щиті — есіктің жанында. Жоғарғы оң бұрышта — зал картасы.</li>' +
        '<li>Қолда бір ғана құрал болады. Қауіпсіздік ережесін бұзсаңыз, ұпай азаяды.</li>' +
        '</ul>' +
        '<div class="row"><button class="btn accent" id="kzGo" type="button">Ауысымды бастау</button>' +
        '<span class="tag">Рекорд: ' + best + '</span></div>' +
        '</div>');
      over.querySelector('#kzGo').addEventListener('click', start);
      placeIdle();
      render();
    }

    function placeIdle() {
      var w = W3.worker;
      w.root.position.set(-9, 0, 0); w.root.rotation.y = Math.PI / 2;
      camera.position.set(-12 + 0.5, 2.9, 2.5);
      camera.lookAt(-4, 1.0, -0.5);
    }

    function togglePause() {
      if (mode === 'play') {
        mode = 'pause'; clearInput();
        showOver('<div class="kz-card small"><h2>Үзіліс</h2><div class="row">' +
          '<button class="btn accent" id="kzRes" type="button">Жалғастыру</button>' +
          '<button class="btn" id="kzRestart" type="button">Қайта бастау</button>' +
          '<button class="btn" id="kzQuit" type="button">Ауысымды аяқтау</button>' +
          (isFull() ? '<button class="btn" id="kzExitFs" type="button">Толық экраннан шығу</button>' : '') + '</div></div>');
        over.querySelector('#kzRes').addEventListener('click', togglePause);
        over.querySelector('#kzRestart').addEventListener('click', start);
        over.querySelector('#kzQuit').addEventListener('click', function () { finish(false); });
        if (isFull()) over.querySelector('#kzExitFs').addEventListener('click', exitFull);
      } else if (mode === 'pause') {
        hideOver(); mode = 'play'; last = performance.now(); raf = requestAnimationFrame(frame);
      }
    }

    function clearFaultVisuals() {
      if (!S) return;
      S.faults.slice().forEach(function (f) { removeFault(f); });
      W3.parts.forEach(function (p) { scene.remove(p.s); p.s.material.dispose(); });
      W3.parts = [];
    }

    function start() {
      if (touch && !isFull()) enterFull();
      if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
      if (actx && actx.state === 'suspended') actx.resume();
      clearFaultVisuals();
      W3.racks.concat(W3.ups, W3.crac).forEach(function (s) { s.busy = null; });
      S = { time: D.shift, elapsed: 0, score: 0, accidents: 0, violations: 0, fixed: 0, faults: [], scriptI: 0, spawnT: 0, msg: null, msgT: 0, rules: [], hinted: {}, uid: 0, flash: 0 };
      P = { x: -9, z: 0, y: 0, a: 0, mode: 'walk', t: 0, tool: null, anim: 0, fixing: null, safeX: -9, safeZ: 0, sv: 0 };
      setHeld(null);
      clearInput(); actPressed = false;
      hideOver();
      say(M.start, 'info');
      mode = 'play';
      camera.position.set(P.x - 4, 3, P.z);
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function finish(stopped) {
      mode = 'over';
      cancelAnimationFrame(raf);
      clearInput();
      promptEl.hidden = true;
      var s = App.state;
      if (!s.kezek3d) s.kezek3d = { best: 0, plays: 0 };
      s.kezek3d.plays = (s.kezek3d.plays || 0) + 1;
      var isBest = S.score > (s.kezek3d.best || 0);
      if (isBest) s.kezek3d.best = S.score;
      App.logAttempt('kezek', 'Серверлік залдағы кезекшілік · 3D', S.score + ' ұпай', Math.min(100, Math.round(S.score / 20)));
      App.save();
      var verdict = !S.violations && !S.accidents ? 'Үлгілі кезекші: бір де бір авария мен бұзушылық жоқ.' :
        !S.violations ? 'Қауіпсіздік ережесі бұзылған жоқ. Енді жылдамырақ!' : 'Есіңізде болсын: асығыстық қауіпсіздіктен маңызды емес.';
      showOver(
        '<div class="kz-card">' +
        '<h2>' + (stopped ? 'Ауысым тоқтатылды: авария тым көп' : 'Ауысым аяқталды') + '</h2>' +
        '<p>' + (isBest && S.score > 0 ? '<span class="tag ok">Жаңа рекорд</span> ' : '<span class="tag">Рекорд: ' + (s.kezek3d.best || 0) + '</span> ') + esc(verdict) + '</p>' +
        '<div class="kz-stats">' +
        '<div><b>' + S.score + '</b><span>ұпай</span></div><div><b>' + S.fixed + '</b><span>ақау жойылды</span></div>' +
        '<div><b>' + S.accidents + '</b><span>авария</span></div><div><b>' + S.violations + '</b><span>бұзушылық</span></div>' +
        '</div>' +
        (S.rules.length ? '<h3>Ауысымның ережелері</h3><ul>' + S.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="row"><button class="btn accent" id="kzAgain" type="button">Қайта ойнау</button>' +
        '<a class="btn" href="#/academy" id="kzBack">Академияға</a></div></div>');
      over.querySelector('#kzAgain').addEventListener('click', start);
      over.querySelector('#kzBack').addEventListener('click', exitFull);
      render();
    }

    /* ---------- Ойын логикасы ---------- */
    function say(text, kind) { S.msg = { text: text, kind: kind || 'info' }; S.msgT = 3.6; msgEl.textContent = text; msgEl.className = 'k3-msg ' + (kind || 'info'); msgEl.hidden = false; }
    function learn(rule) { if (S.rules.indexOf(rule) === -1) S.rules.push(rule); }
    function activeCount() { return S.faults.filter(function (f) { return f.state !== 'repaired'; }).length; }
    function hasType(t) { return S.faults.some(function (f) { return f.type === t; }); }

    function freeSpot(x, z, r) {
      if (Math.hypot(x - P.x, z - P.z) < 3) return false;
      return !S.faults.some(function (f) { return (f.type === 'tile' || f.type === 'leak') && Math.hypot(f.x - x, f.z - z) < r + (f.r || 0.4) + 0.6; });
    }

    function spawn(type) {
      var def = F[type], f = { id: ++S.uid, type: type, prog: 0, state: 'active', vis: [] };
      var spot = null, k;
      if (type === 'smoke' || type === 'fiber') {
        var free = W3.racks.filter(function (r) { return !r.busy; });
        if (!free.length) return false;
        spot = pick(free); f.x = spot.x; f.z = spot.z; f.my = 2.55;
      } else if (type === 'power') {
        if (hasType('power')) return false;
        spot = pick(W3.ups); f.x = spot.x; f.z = spot.z; f.my = 2.4;
      } else if (type === 'heat') {
        var fc = W3.crac.filter(function (c) { return !c.busy; });
        if (!fc.length) return false;
        spot = pick(fc); f.x = spot.x; f.z = spot.z - 0.3; f.my = 2.5;
      } else if (type === 'leak') {
        if (hasType('leak')) return false;
        for (k = 0; k < 20; k++) { var c = pick(W3.crac), x = c.x + rand(-1, 1); if (freeSpot(x, AISLE_C, 0.8)) { f.x = x; f.z = AISLE_C; break; } }
        if (f.x === undefined) return false;
        f.r = 0.8; f.my = 1.3;
      } else if (type === 'tile') {
        if (S.faults.filter(function (g) { return g.type === 'tile'; }).length >= 2) return false;
        for (k = 0; k < 30; k++) {
          var hx = ROW_X0 + 0.3 + 0.6 * Math.floor(rand(0, ROW_N)), hz = pick(HOLE_AISLES);
          if (freeSpot(hx, hz, 0.4)) { f.x = hx; f.z = hz; break; }
        }
        if (f.x === undefined) return false;
        f.box = [f.x - 0.3, f.x + 0.3, f.z - 0.3, f.z + 0.3]; f.my = 1.2;
      }
      if (spot) { spot.busy = f; f.spot = spot; }
      f.ttl = f.t = def.ttl * (1 - 0.25 * Math.min(1, S.elapsed / D.shift));
      addVisuals(f);
      S.faults.push(f);
      sfx.alarm();
      say(def.label + (f.spot ? ' (' + f.spot.name + ')' : ''), 'warn');
      return true;
    }

    function addVisuals(f) {
      var m;
      if (f.type === 'fiber') {
        [1, -1].forEach(function (s) {
          m = box(0.12, 0.06, 0.01, W3.ledMat, f.x - 0.15, 1.6, f.z + s * (RACK_D / 2 + 0.006));
          f.vis.push(m); f.blink = (f.blink || []).concat(m);
        });
      } else if (f.type === 'smoke') {
        [1, -1].forEach(function (s) { m = box(0.5, 0.35, 0.01, W3.glowMat, f.x, 1.7, f.z + s * (RACK_D / 2 + 0.007)); f.vis.push(m); });
      } else if (f.type === 'leak') {
        m = new THREE.Mesh(new THREE.CircleGeometry(1, 32), W3.puddleMat);
        m.rotation.x = -Math.PI / 2; m.position.set(f.x, 0.006, f.z); m.scale.setScalar(0.4); scene.add(m); f.vis.push(m); f.puddle = m;
      } else if (f.type === 'tile') {
        m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), W3.holeMat);
        m.rotation.x = -Math.PI / 2; m.position.set(f.x, 0.004, f.z); scene.add(m); f.vis.push(m);
        m = box(0.6, 0.6, 0.04, W3.tileMat, f.x + 0.45, 0.29, f.z); m.rotation.z = 0.2; m.rotation.y = Math.PI / 2; f.vis.push(m);
      } else if (f.type === 'heat') {
        f.spot.disp.material = W3.dispBad; f.spot.heat.visible = true;
      }
      /* Белгіше: сақина + сурет, қабырға арқылы да көрінеді */
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 200;
      var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      sp.scale.set(0.9, 0.7, 1); sp.renderOrder = 10;
      sp.position.set(f.x, f.my, f.z); scene.add(sp);
      f.sprite = sp; f.cv = cv; f.tex = tex;
    }

    function removeFault(f) {
      var i = S.faults.indexOf(f);
      if (i !== -1) S.faults.splice(i, 1);
      if (f.spot) f.spot.busy = null;
      if (P && P.fixing === f) P.fixing = null;
      f.vis.forEach(function (m) { scene.remove(m); if (m.geometry) m.geometry.dispose(); });
      if (f.sprite) { scene.remove(f.sprite); f.tex.dispose(); f.sprite.material.dispose(); }
      if (f.type === 'heat') { f.spot.disp.material = W3.dispOk; f.spot.heat.visible = false; }
      if (f.type === 'power') f.spot.tag.visible = false;
      var ind = indEl.querySelector('[data-f="' + f.id + '"]');
      if (ind) ind.parentNode.removeChild(ind);
    }

    function spawnLogic(dt) {
      if (S.scriptI < SCRIPT.length) {
        if (S.elapsed >= SCRIPT[S.scriptI][0]) { spawn(SCRIPT[S.scriptI][1]); S.scriptI++; S.spawnT = 5; }
        return;
      }
      S.spawnT -= dt;
      var prog = Math.min(1, S.elapsed / D.shift);
      if (S.spawnT <= 0) {
        S.spawnT = 8 - 3.5 * prog;
        if (activeCount() >= (prog < 0.6 ? 3 : 4)) { S.spawnT = 1.5; return; }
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
      S.violations++; S.score = Math.max(0, S.score - 100); S.flash = 0.35;
      say(text, 'bad'); sfx.bad();
    }

    function setHeld(id) {
      var w = W3.worker;
      if (w.tool) { w.hand.remove(w.tool); w.tool = null; }
      w.toolId = id;
      if (id) {
        w.tool = makeTool(id);
        w.tool.rotation.x = 1.0; w.tool.position.set(0, -0.08, 0.1);
        w.hand.add(w.tool);
      }
      W3.hooks.forEach(function (h, k) { h.mesh.visible = TOOLS[k].id !== id; });
    }

    function takeTool(idx) {
      var t = TOOLS[idx];
      if (!t) return;
      P.tool = P.tool === t.id ? null : t.id;
      setHeld(P.tool);
      sfx.take();
      say(P.tool ? M.take.replace('{tool}', t.name) : 'Құрал сөреге қойылды.', 'info');
    }

    function target() {
      if (P.mode !== 'walk') return null;
      var best = null, bd = 1e9;
      function cand(o, d) { if (d < bd) { bd = d; best = o; } }
      if (P.x < -10.6) {
        var hi = 5 - Math.max(0, Math.min(5, Math.round((P.z - HOOK_Z0) / HOOK_DZ)));
        var dz = Math.abs(P.z - hookZ(hi));
        if (dz < 0.36) cand({ kind: 'hook', i: hi }, dz);
      }
      var pd = boxDist(PANEL.box, P.x, P.z);
      if (pd < 0.9) cand({ kind: 'panel' }, pd);
      S.faults.forEach(function (f) {
        if (f.state === 'repaired') return;
        var d;
        if (f.type === 'leak') d = Math.max(0, Math.hypot(P.x - f.x, P.z - f.z) - f.r);
        else if (f.type === 'tile') d = boxDist(f.box, P.x, P.z);
        else d = boxDist(f.spot.box, P.x, P.z);
        if (d < 0.8) cand({ kind: 'fault', f: f }, d);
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
          S.score += 50; removeFault(pw); sfx.good(); say(M.restored, 'good');
          learn('Құлыпты оны орнатқан адам ғана алады.');
        } else if (pw && pw.state === 'active') {
          pw.state = 'locked'; pw.spot.tag.visible = true; sfx.lock(); say(M.locked, 'good');
        } else if (pw) say(M.locked, 'info');
        else say(M.lockNothing, 'info');
        return;
      }
      var f = tg.f, def = F[f.type];
      if (actPressed) {
        if (f.type === 'power' && f.state === 'active') { violation(M.noLock); learn(def.rule); S.hinted.power = true; stun(1.1); sparks(f.x - 0.45, 1.2, f.z, 30); return; }
        if (f.type === 'smoke' && P.tool === 'water') { violation(M.water); learn(def.rule); S.hinted.smoke = true; stun(1); return; }
        if (def.tool && !P.tool) { say(M.noTool, 'warn'); sfx.wrong(); return; }
        if (def.tool && P.tool !== def.tool) {
          f.t = Math.max(0.5, f.t - 3); S.hinted[f.type] = true;
          say(M.wrongTool.replace('{tool}', toolName[def.tool]), 'warn'); sfx.wrong(); return;
        }
        P.fixing = f;
      }
      if (P.fixing === f && keys.act) { f.prog += dt; if (f.prog >= def.hold) complete(f); }
    }

    function complete(f) {
      var def = F[f.type];
      S.fixed++; S.score += 100 + Math.round(50 * Math.max(0, f.t) / f.ttl);
      learn(def.rule); sfx.good(); P.fixing = null;
      if (f.type === 'power') { f.state = 'repaired'; f.prog = 0; say(M.repaired, 'good'); }
      else { removeFault(f); say(def.rule, 'good'); }
    }

    function stun(t) { P.mode = 'stun'; P.t = t; }

    function sparks(x, y, z, n) {
      for (var k = 0; k < n; k++) addPart(x, y, z, rand(-1.2, 1.2), rand(0.5, 2.5), rand(-1.2, 1.2), rand(0.3, 0.7), 0xffd34d, 0.06, 6, true);
    }
    function addPart(x, y, z, vx, vy, vz, life, color, size, g, add) {
      if (W3.parts.length > 140) return;
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: W3.puff, color: color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
      s.position.set(x, y, z); s.scale.setScalar(size); scene.add(s);
      W3.parts.push({ s: s, vx: vx, vy: vy, vz: vz, life: life, max: life, g: g || 0, size: size, smoke: !add });
    }

    /* Қозғалыс: қабырғалар мен жабдықтармен соқтығысу */
    function collide() {
      P.x = Math.max(-RX + PR, Math.min(RX - PR, P.x));
      P.z = Math.max(-RZ + PR, Math.min(RZ - PR, P.z));
      var cols = W3.colliders.concat(S.faults.filter(function (f) { return f.type === 'tile' && f.known; }).map(function (f) { return f.box; }));
      cols.forEach(function (b) {
        var x0 = b[0] - PR, x1 = b[1] + PR, z0 = b[2] - PR, z1 = b[3] + PR;
        if (P.x > x0 && P.x < x1 && P.z > z0 && P.z < z1) {
          var dl = P.x - x0, dr = x1 - P.x, dn = P.z - z0, ds = z1 - P.z, m = Math.min(dl, dr, dn, ds);
          if (m === dl) P.x = x0; else if (m === dr) P.x = x1; else if (m === dn) P.z = z0; else P.z = z1;
        }
      });
    }

    function update(dt) {
      S.elapsed += dt; S.time -= dt;
      if (S.flash > 0) S.flash -= dt;
      if (S.msgT > 0) { S.msgT -= dt; if (S.msgT <= 0) msgEl.hidden = true; }
      if (S.time <= 0) { S.time = 0; finish(false); return; }
      spawnLogic(dt);

      S.faults.slice().forEach(function (f) {
        if (f.state === 'repaired') return;
        f.t -= dt;
        if (f.t <= 0) {
          S.accidents++; S.score = Math.max(0, S.score - 50);
          say(F[f.type].miss, 'bad'); sfx.bad(); removeFault(f);
        }
      });
      if (S.accidents >= D.maxAccidents) { finish(true); return; }

      P.t -= dt;
      var tg = target();
      var fixingNow = P.fixing && tg && tg.kind === 'fault' && tg.f === P.fixing && keys.act;
      if (P.fixing && !fixingNow) P.fixing = null;

      var fwd = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) - (Math.abs(joy.y) > 0.15 ? joy.y : 0);
      var turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + (Math.abs(joy.x) > 0.15 ? joy.x : 0);
      fwd = Math.max(-1, Math.min(1, fwd)); turn = Math.max(-1, Math.min(1, turn));

      if (P.mode === 'walk') {
        if (!fixingNow) {
          P.a += turn * 2.6 * dt;
          var sp = fwd > 0 ? fwd * 3.4 : fwd * 2.0;
          P.x += Math.cos(P.a) * sp * dt; P.z += Math.sin(P.a) * sp * dt;
          collide();
          P.sv = sp;
          if (Math.abs(sp) > 0.05) P.anim += dt * 9 * Math.sign(sp); else P.anim = 0;
          if (Math.abs(sp) > 0.05) {
            S.faults.forEach(function (f) {
              if (P.mode !== 'walk') return;
              if (f.type === 'tile' && !f.known && Math.abs(P.x - f.x) < 0.24 && Math.abs(P.z - f.z) < 0.24) {
                f.known = true; P.mode = 'fall'; P.t = 0.25; P.x = f.x; P.z = f.z;
                violation(M.fall); learn(F.tile.rule);
              } else if (f.type === 'leak' && Math.hypot(P.x - f.x, P.z - f.z) < f.r * f.puddle.scale.x * 0.9) {
                P.mode = 'slip'; P.t = 0.5; P.slipDir = Math.sign(sp) || 1; say(M.slip, 'warn'); sfx.wrong();
              }
            });
          }
          if (P.mode === 'walk' && !S.faults.some(function (f) { return f.type === 'tile' && boxDist(f.box, P.x, P.z) < 0.05; })) { P.safeX = P.x; P.safeZ = P.z; }
        }
        if (P.mode === 'walk') act(tg, dt);
      } else if (P.mode === 'fall') {
        P.y = -0.9 * Math.min(1, 1 - P.t / 0.25);
        if (P.t <= 0) { P.mode = 'pit'; P.t = 1.5; }
      } else if (P.mode === 'pit') {
        if (P.t <= 0) { P.mode = 'walk'; P.y = 0; P.x = P.safeX; P.z = P.safeZ; collide(); }
      } else if (P.mode === 'slip') {
        P.x += Math.cos(P.a) * 3.8 * P.slipDir * dt; P.z += Math.sin(P.a) * 3.8 * P.slipDir * dt; collide();
        if (P.t <= 0) stun(0.9);
      } else if (P.mode === 'stun') {
        if (P.t <= 0) P.mode = 'walk';
      }
      actPressed = false;

      /* Әсерлер */
      S.faults.forEach(function (f) {
        if (f.type === 'smoke' && Math.random() < dt * 14) addPart(f.x + rand(-0.2, 0.2), RACK_H + 0.05, f.z + rand(-0.4, 0.4), rand(-0.1, 0.1), rand(0.4, 0.8), rand(-0.1, 0.1), rand(1.4, 2.2), 0x8a8f99, 0.35);
        if (f.type === 'power' && f.state === 'active' && Math.random() < dt * 3) sparks(f.x - 0.42, rand(0.8, 1.6), f.z + rand(-0.4, 0.4), 8);
        if (f.type === 'leak') f.puddle.scale.setScalar(f.r * Math.min(1, 0.45 + 0.55 * (1 - f.t / f.ttl) + 0.15));
      });
      for (var k = W3.parts.length - 1; k >= 0; k--) {
        var p = W3.parts[k];
        p.life -= dt; p.vy -= p.g * dt;
        p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
        if (p.smoke) { p.s.scale.setScalar(p.size * (1 + (1 - p.life / p.max) * 2.5)); p.s.material.opacity = 0.55 * p.life / p.max; }
        else p.s.material.opacity = p.life / p.max;
        if (p.life <= 0 || p.s.position.y < 0) { scene.remove(p.s); p.s.material.dispose(); W3.parts.splice(k, 1); }
      }
    }

    /* ---------- Көрініс ---------- */
    function blocked(x0, y0, z0, x1, y1, z1) {
      for (var s = 1; s < 14; s++) {
        var t = s / 14, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t;
        if (y > RACK_H + 0.05) continue;
        for (var k = 0; k < W3.colliders.length; k++) {
          var b = W3.colliders[k];
          if (x > b[0] - 0.05 && x < b[1] + 0.05 && z > b[2] - 0.05 && z < b[3] + 0.05) return true;
        }
      }
      return false;
    }
    var T = 0, blinkOn = false;
    function updateScene(dt) {
      T = performance.now() / 1000;
      var w = W3.worker;
      w.root.position.set(P.x, P.y, P.z);
      w.root.rotation.y = Math.PI / 2 - P.a;
      var sw = Math.sin(P.anim) * 0.55;
      w.lL.rotation.x = sw; w.lR.rotation.x = -sw;
      w.aL.rotation.x = -sw * 0.7;
      w.aR.rotation.x = P.tool ? -1.0 : sw * 0.7;
      if (P.mode === 'stun' && P.t > 0.2) { w.body.rotation.x = -1.35; w.body.position.y = 0.25; }
      else if (P.mode === 'slip') { w.body.rotation.x = -0.8 * P.slipDir; w.body.position.y = 0.1; }
      else { w.body.rotation.x = 0; w.body.position.y = 0; }

      /* Камера: кейіпкердің артында және сәл жоғарыда */
      var cd = 4.2, ch = 3.0, tx, tz;
      /* Камера мен кейіпкердің арасын стойка жауып тұрса, камераны жақындатамыз */
      for (; cd > 1.3; cd -= 0.3) {
        tx = Math.max(-RX + 0.3, Math.min(RX - 0.3, P.x - Math.cos(P.a) * cd));
        tz = Math.max(-RZ + 0.3, Math.min(RZ - 0.3, P.z - Math.sin(P.a) * cd));
        if (!blocked(P.x, 0.5, P.z, tx, ch, tz)) break;
      }
      ch = cd < 2.5 ? 3.15 : 3.0;
      var k = 1 - Math.exp(-dt * 6);
      camera.position.x += (tx - camera.position.x) * k;
      camera.position.y += (ch + P.y * 0.3 - camera.position.y) * k;
      camera.position.z += (tz - camera.position.z) * k;
      camera.lookAt(P.x + Math.cos(P.a) * 1.6, 1.0 + P.y * 0.5, P.z + Math.sin(P.a) * 1.6);

      var on = Math.floor(T * 2.5) % 2 === 0;
      if (on !== blinkOn) {
        blinkOn = on;
        W3.faceMat.map = W3.faceMat.emissiveMap = on ? W3.blinkA : W3.blinkB;
        W3.faceMat.needsUpdate = true;
      }
      S.faults.forEach(function (f) {
        if (f.blink) f.blink.forEach(function (m) { m.visible = Math.floor(T * 5) % 2 === 0; });
        if (f.type === 'heat') f.spot.heat.material.opacity = 0.14 + 0.08 * Math.sin(T * 4);
        drawMarker(f);
      });
      var pw = S.faults.filter(function (f) { return f.type === 'power'; })[0];
      var off = pw && pw.state !== 'active';
      W3.handle.material.color.setHex(off ? 0xc62828 : 0x2e9d5b);
      W3.handle.position.y = off ? 0.95 : 1.15;
      W3.lock.visible = W3.lockTag.visible = !!off;
    }

    function drawMarker(f) {
      var c = f.cv.getContext('2d'), rep = f.state === 'repaired';
      c.clearRect(0, 0, 256, 200);
      var frac = rep ? 1 : Math.max(0, f.t / f.ttl), urgent = frac < 0.3;
      var pulse = 1 + (urgent ? 0.08 * Math.sin(T * 14) : 0.04 * Math.sin(T * 5));
      c.save(); c.translate(128, 64); c.scale(pulse * 2.4, pulse * 2.4);
      c.fillStyle = 'rgba(10,16,28,.85)'; c.beginPath(); c.arc(0, 0, 19, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 19, 0, 7); c.stroke();
      c.strokeStyle = rep ? '#47d18c' : urgent ? '#ff4d5e' : frac < 0.6 ? '#ffb020' : '#47d18c';
      c.beginPath(); c.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); c.stroke();
      faultIcon(c, rep ? 'lock' : f.type, 0, 0, 1);
      c.restore();
      var sub = null;
      if (rep) sub = 'Құлыпты алыңыз';
      else if (f.type === 'power' && f.state === 'active' && S.hinted.power) sub = 'Алдымен — щит';
      else if (f.state === 'locked') sub = 'Қорек ажыратылған';
      if (S.hinted[f.type] && F[f.type].tool && !rep) sub = toolName[F[f.type].tool];
      if (sub) {
        c.font = '700 22px system-ui, Arial, sans-serif'; c.textAlign = 'center';
        var tw = Math.min(250, c.measureText(sub).width + 18);
        c.fillStyle = 'rgba(10,16,28,.88)'; rr(c, 128 - tw / 2, 132, tw, 34, 10); c.fill();
        c.fillStyle = '#ffe9a8'; c.fillText(sub, 128, 156);
      }
      f.tex.needsUpdate = true;
      if (rep) f.sprite.position.set(PANEL.x + 0.4, 2.35, PANEL.z);
    }

    var vtmp = null;
    function drawIndicators() {
      if (!vtmp) vtmp = new THREE.Vector3();
      var w = viewEl.clientWidth, h = viewEl.clientHeight;
      var seen = {};
      S.faults.forEach(function (f) {
        vtmp.copy(f.sprite.position).project(camera);
        var behind = vtmp.z > 1, x = vtmp.x, y = vtmp.y;
        if (behind) { x = -x; y = -y; }
        var inView = !behind && Math.abs(x) < 0.92 && Math.abs(y) < 0.85;
        var el = indEl.querySelector('[data-f="' + f.id + '"]');
        seen[f.id] = true;
        if (inView) { if (el) el.hidden = true; return; }
        if (!el) {
          el = document.createElement('div'); el.className = 'k3-arrow'; el.setAttribute('data-f', f.id);
          var cv = document.createElement('canvas'); cv.width = 44; cv.height = 44; el.appendChild(cv);
          indEl.appendChild(el);
        }
        el.hidden = false;
        var m = Math.max(Math.abs(x), Math.abs(y)) || 1;
        if (behind || m >= 0.92) { x = x / m * 0.9; y = y / m * 0.82; }
        var px = (x + 1) / 2 * w, py = (1 - y) / 2 * h;
        el.style.transform = 'translate(' + (px - 22) + 'px,' + (py - 22) + 'px)';
        var frac = f.state === 'repaired' ? 1 : f.t / f.ttl;
        el.classList.toggle('urgent', frac < 0.3);
        var cc = el.firstChild.getContext('2d');
        cc.clearRect(0, 0, 44, 44);
        faultIcon(cc, f.state === 'repaired' ? 'lock' : f.type, 22, 22, 1.1);
      });
      Array.prototype.forEach.call(indEl.children, function (el) { if (!seen[el.getAttribute('data-f')]) el.hidden = true; });
    }

    function drawHUD() {
      hudEl.innerHTML =
        '<span class="' + (S.time < 20 ? 'bad' : '') + '">Ауысым ' + App.fmtTime(S.time) + '</span>' +
        '<span class="pts">Ұпай ' + S.score + '</span>' +
        '<span class="' + (S.accidents ? 'bad' : '') + '">Авария ' + S.accidents + '/' + D.maxAccidents + '</span>' +
        '<span class="' + (S.violations ? 'bad' : '') + '">Бұзушылық ' + S.violations + '</span>' +
        '<span class="tool">' + (P.tool ? 'Қолда: ' + esc(toolName[P.tool]) : 'Қол бос') + '</span>';
      /* Зал картасы (жоғарыдан) */
      var c = mctx, sc = 220 / (2 * RX), ox = 110, oz = 64;
      function X(x) { return ox + x * sc; } function Z(z) { return oz + z * sc; }
      c.clearRect(0, 0, 220, 128);
      c.fillStyle = 'rgba(6,10,18,.72)'; c.fillRect(0, 0, 220, 128);
      c.strokeStyle = 'rgba(255,255,255,.3)'; c.strokeRect(0.5, 0.5, 219, 127);
      c.fillStyle = '#3a4b63';
      W3.colliders.forEach(function (b) { c.fillRect(X(b[0]), Z(b[2]), (b[1] - b[0]) * sc, (b[3] - b[2]) * sc); });
      c.fillStyle = '#ffc21a'; c.fillRect(X(-RX), Z(HOOK_Z0 - 0.45), 4, (HOOK_DZ * 5 + 0.9) * sc);
      c.fillStyle = '#9aa6b4'; c.fillRect(X(PANEL.box[0]), Z(PANEL.box[2]), 4, 0.9 * sc);
      S.faults.forEach(function (f) {
        var rep = f.state === 'repaired', fx = rep ? PANEL.x + 0.4 : f.x, fz = rep ? PANEL.z : f.z;
        var frac = rep ? 1 : f.t / f.ttl;
        c.fillStyle = rep ? '#47d18c' : frac < 0.3 ? '#ff4d5e' : '#ffb020';
        c.beginPath(); c.arc(X(fx), Z(fz), 3.5 + (frac < 0.3 ? Math.sin(T * 12) : 0), 0, 7); c.fill();
      });
      c.save(); c.translate(X(P.x), Z(P.z)); c.rotate(P.a);
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(6, 0); c.lineTo(-4, -4); c.lineTo(-4, 4); c.closePath(); c.fill();
      c.restore();
    }

    function drawPrompt(tg) {
      if (!tg || mode !== 'play') { promptEl.hidden = true; return; }
      var text, prog = 0;
      if (tg.kind === 'hook') { var t = TOOLS[tg.i]; text = 'E — ' + (P.tool === t.id ? 'орнына қою: ' : 'алу: ') + t.name; }
      else if (tg.kind === 'panel') {
        var pw = S.faults.filter(function (f) { return f.type === 'power'; })[0];
        text = pw && pw.state === 'repaired' ? 'E — құлыпты алып, қоректі қосу' : pw && pw.state === 'active' ? 'E — қоректі ажыратып, құлып ілу' : 'Электр щиті';
      } else {
        var f = tg.f;
        text = P.fixing === f ? 'Ұстап тұрыңыз…' : 'E (ұстап тұру) — жою: ' + F[f.type].label;
        prog = P.fixing === f ? f.prog / F[f.type].hold : 0;
      }
      if (promptEl.firstChild.textContent !== text) promptEl.firstChild.textContent = text;
      promptEl.querySelector('b').style.width = Math.min(100, prog * 100) + '%';
      promptEl.classList.toggle('busy', prog > 0);
      promptEl.hidden = false;
    }

    function render() {
      if (!renderer) return;
      renderer.render(scene, camera);
    }

    function frame(now) {
      if (mode !== 'play' || !alive) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      if (mode === 'play' || mode === 'over') {
        updateScene(dt);
        render();
        drawHUD();
        drawIndicators();
        drawPrompt(mode === 'play' ? target() : null);
        viewEl.classList.toggle('k3-hit', S.flash > 0);
      }
      if (mode === 'play') raf = requestAnimationFrame(frame);
    }

    /* Тексеру үшін: күйді сырттан оқуға болады */
    glCanvas._kz = function () { return { mode: mode, S: S, P: P }; };

    loadThree().then(function (mod) {
      if (!alive) return;
      THREE = mod;
      try { initRenderer(); } catch (e) {
        if (window.console) console.error('kezek3d', e);
        showOver('<div class="kz-card small"><h2>3D ашылмады</h2><p>Бұл құрылғыда WebGL қолжетімсіз сияқты. Ойынның 2D нұсқасын қолданыңыз.</p>' +
          '<div class="row"><a class="btn accent" href="#/kezek">2D нұсқасы</a></div></div>');
        return;
      }
      intro();
    }).catch(function (e) {
      if (window.console) console.error('kezek3d load', e);
      if (!alive) return;
      showOver('<div class="kz-card small"><h2>3D ашылмады</h2><p>Кітапхана жүктелмеді. Бетті жаңартып көріңіз немесе 2D нұсқасын қолданыңыз.</p>' +
        '<div class="row"><a class="btn accent" href="#/kezek">2D нұсқасы</a></div></div>');
    });
  });
})();
