/* AMAN QADAM — QADAM WORLD: науқандар каталогы, миссия параметрлері және миссия қозғалтқышы */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  var W = DATA.world;
  var LETTERS = ['A', 'Ә', 'Б', 'В'];

  /* ---------- Шарттар мен мәтін нұсқалары ---------- */
  function match(when, ctx) {
    if (!when) return true;
    return Object.keys(when).every(function (k) {
      var want = when[k];
      return Array.isArray(want) ? want.indexOf(ctx[k]) !== -1 : ctx[k] === want;
    });
  }

  /* Аймаққа тәуелді сөздер: мәтіндегі {кілт} миссия аймағының сөзімен ауыстырылады (ctx.words) */
  function fill(t, ctx) {
    var w = ctx && ctx.words;
    return w ? t.replace(/\{(\w+)\}/g, function (m, k) { return w[k] != null ? w[k] : m; }) : t;
  }

  function pickText(v, ctx) {
    if (v == null) return '';
    if (typeof v === 'string') return fill(v, ctx);
    for (var i = 0; i < v.length; i++) if (match(v[i].when, ctx)) return fill(v[i].t, ctx);
    return '';
  }

  /* Миссияның аймақтық нұсқасы: таңдалған облыс үшін бөлек көрініс, орын атауы мен сөздер */
  function regionOf(mission, id) {
    return (mission && id && mission.regions && mission.regions[id]) || null;
  }

  /* Реплика дыбысы: step.audio немесе say нұсқасының audio өрісі */
  function pickAudio(step, ctx) {
    if (step.audio) return step.audio;
    var v = step.say;
    if (!Array.isArray(v)) return '';
    for (var i = 0; i < v.length; i++) if (match(v[i].when, ctx)) return v[i].audio || '';
    return '';
  }

  function isTrue(v, ctx) {
    if (v === true || v === false || v == null) return !!v;
    if (Array.isArray(v)) return v.some(function (w) { return match(w, ctx); });
    return match(v, ctx);
  }

  function optName(pid, id) {
    for (var i = 0; i < W.params.length; i++) {
      if (W.params[i].id !== pid) continue;
      for (var j = 0; j < W.params[i].opts.length; j++) if (W.params[i].opts[j].id === id) return W.params[i].opts[j].t;
    }
    return id;
  }

  function camp(id) {
    for (var i = 0; i < W.campaigns.length; i++) if (W.campaigns[i].id === id) return W.campaigns[i];
    return null;
  }

  /* Таңдалған күй бет ауысқанда сақталады (бірақ құрылғы жадына жазылмайды) */
  function sel() {
    if (!App.ctx.world) {
      App.ctx.world = { camp: 'caspian', zone: '', preset: 'jaz_kun', moreOpen: false, params: JSON.parse(JSON.stringify(W.defaults)) };
    }
    return App.ctx.world;
  }

  function fixParams(p, mission) {
    var allowed = W.weatherBySeason[p.season] || [];
    if (allowed.indexOf(p.weather) === -1) p.weather = allowed[0];
    if (mission && mission.roles.indexOf(p.role) === -1) p.role = mission.roles[0];
    return p;
  }

  function condLine(p) {
    return [optName('season', p.season), optName('weather', p.weather), optName('time', p.time)].join(' · ');
  }

  App.World = { match: match, text: pickText, optName: optName, condLine: condLine, region: regionOf };

  /* ---------- Сурет: жүктелмесе, орнына түсті фон қалады ---------- */
  function picture(src, alt, cls, eager) {
    return '<img class="' + (cls || '') + '" src="' + esc(src) + '" alt="' + esc(alt || '') + '"' + (eager ? '' : ' loading="lazy"') + ' onerror="this.parentNode.classList.add(\'noimg\');this.remove()">';
  }

  /* ---------- Шартты карта ---------- */
  function mapSvg(zoneId) {
    var Wd = 700, Hd = 330, lon0 = 45.5, lon1 = 88, lat0 = 39.8, lat1 = 56;
    function px(lon) { return ((lon - lon0) / (lon1 - lon0) * Wd).toFixed(1); }
    function py(lat) { return ((lat1 - lat) / (lat1 - lat0) * Hd).toFixed(1); }
    function path(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + px(p[0]) + ' ' + py(p[1]); }).join(' ') + 'Z'; }
    var zones = W.map.zones.map(function (z) {
      var on = z.id === zoneId;
      var x = +px(z.lon), y = +py(z.lat);
      var tx = x + 12, ty = y + 4, anchor = 'start';
      if (z.lb === 'l') { tx = x - 12; anchor = 'end'; }
      if (z.lb === 'b') { tx = x; ty = y + 24; anchor = 'middle'; }
      if (z.lb === 't') { tx = x; ty = y - 14; anchor = 'middle'; }
      return '<g class="map-zone' + (on ? ' on' : '') + '" data-zone="' + z.id + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + esc(z.name) + '">' +
        '<circle class="halo" cx="' + x + '" cy="' + y + '" r="15"/><circle class="dot" cx="' + x + '" cy="' + y + '" r="6.5"/>' +
        '<text x="' + tx + '" y="' + ty + '" text-anchor="' + anchor + '">' + esc(z.map[0]) +
        '<tspan class="map-sub" x="' + tx + '" dy="13">' + esc(z.map[1]) + '</tspan></text></g>';
    }).join('');
    return '<svg class="map" viewBox="0 0 ' + Wd + ' ' + Hd + '" role="group" aria-label="Қазақстанның шартты картасы">' +
      '<path class="map-sea" d="' + path(W.map.caspian) + '"/>' +
      '<path class="map-land" d="' + path(W.map.outline) + '"/>' + zones + '</svg>';
  }

  /* ---------- WORLD: каталог ---------- */
  App.route('world', function (view, args) {
    var st = sel();
    if (args[0] && camp(args[0])) st.camp = args[0];

    function draw() {
      if (!st.preset) st.preset = 'custom';
      var cur = camp(st.camp) || W.campaigns[0];
      var mission = cur.mission ? W.missions[cur.mission] : null;
      fixParams(st.params, mission);
      var zone = null;
      W.map.zones.forEach(function (z) { if (z.id === st.zone) zone = z; });
      var list = W.campaigns.filter(function (c) { return !zone || zone.camps.indexOf(c.id) !== -1; });

      var cards = list.map(function (c) {
        var ready = !!(c.mission && W.missions[c.mission]);
        var reg = zone && ready ? regionOf(W.missions[c.mission], zone.id) : null;
        var rec = ready ? App.state.missions[c.mission] : null;
        return '<button type="button" class="camp' + (c.id === cur.id ? ' on' : '') + '" data-camp="' + c.id + '" aria-pressed="' + (c.id === cur.id) + '">' +
          '<span class="camp-img">' + picture(reg && reg.card || c.img, '') + '<span class="camp-ph">' + icon('globe') + '</span></span>' +
          '<span class="camp-body"><b>' + esc(c.title) + '</b>' + (c.brand ? '<span class="camp-brand">' + esc(c.brand) + '</span>' : '') + '<span class="camp-place">' + icon('pin') + esc(reg ? reg.name : c.place) + '</span>' +
          '<span class="camp-text">' + esc(c.text) + '</span>' +
          '<span class="row"><span class="tag">' + esc(c.level) + '</span>' +
          (ready ? (rec && rec.plays ? '<span class="tag ' + (rec.best >= 70 ? 'ok' : 'warn') + '">Үздік нәтиже: ' + rec.best + '</span>' : '<span class="tag ok">Миссия дайын</span>')
            : '<span class="tag">Дайындалуда</span>') + '</span></span></button>';
      }).join('');

      function paramHtml(p) {
        var opts = p.opts.filter(function (o) {
          if (p.id === 'weather') return (W.weatherBySeason[st.params.season] || []).indexOf(o.id) !== -1;
          if (p.id === 'role' && mission) return mission.roles.indexOf(o.id) !== -1;
          return true;
        });
        return '<label class="param"><span class="param-l">' + icon(p.icon) + esc(p.label) + '</span>' +
          '<select class="input" data-param="' + p.id + '"' + dis + '>' + opts.map(function (o) {
            return '<option value="' + o.id + '"' + (st.params[p.id] === o.id ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select></label>';
      }
      var byId = {}; W.params.forEach(function (p) { byId[p.id] = p; });
      var dis = mission ? '' : ' disabled';
      var presetHtml = '<label class="param"><span class="param-l">' + icon('weather') + 'Жағдай</span>' +
        '<select class="input" id="preset"' + dis + '>' + W.presets.map(function (o) {
          return '<option value="' + o.id + '"' + (st.preset === o.id ? ' selected' : '') + '>' + esc(o.t) + '</option>';
        }).join('') + '</select></label>';
      var params = paramHtml(byId.role) + presetHtml + paramHtml(byId.level) +
        '<details class="param-more"' + (st.moreOpen ? ' open' : '') + '><summary>Қосымша баптаулар</summary><div class="param-more-in">' +
        ['season', 'weather', 'time', 'team', 'mode'].map(function (id) { return paramHtml(byId[id]); }).join('') +
        '</div></details>';

      var side;
      var curReg = zone ? regionOf(mission, zone.id) : null;
      if (mission) {
        side = '<h3>' + esc(mission.title) + '</h3>' +
          '<p class="muted small">' + icon('pin') + ' ' + esc(curReg ? curReg.place : mission.place) + ' · ' + esc(cur.dur) + '</p>' +
          '<p>' + esc(mission.goal) + '</p>' +
          '<div class="side-l">Шарттар</div><p class="small">' + (curReg ? esc(curReg.name) + ' · ' : '') + esc(optName('role', st.params.role)) + ' · ' + esc(condLine(st.params)) + ' · ' + esc(optName('team', st.params.team)) + '</p>' +
          '<div class="side-l">Күтілетін құзыреттер</div><div class="chips-s">' + mission.skills.map(function (k) {
            return '<span class="tag">' + esc(App.skillName(k)) + '</span>';
          }).join('') + '</div>' +
          '<p class="muted small" style="margin-top:10px">' + esc(W.levelHelp[st.params.level]) + ' ' + esc(W.modeHelp[st.params.mode]) + '</p>' +
          '<a class="btn primary block" href="#/mission/' + mission.id + '">' + icon('play') + ' Миссияны бастау</a>';
      } else {
        side = '<h3>' + esc(cur.title) + '</h3>' + (cur.brand ? '<div class="camp-brand">' + esc(cur.brand) + '</div>' : '') + '<p class="muted small">' + icon('pin') + ' ' + esc(cur.place) + '</p><p>' + esc(cur.text) + '</p>' +
          '<div class="side-l">Күтілетін құзыреттер</div><div class="chips-s">' + cur.topics.map(function (k) {
            return '<span class="tag">' + esc(App.skillName(k)) + '</span>';
          }).join('') + '</div>' +
          '<div class="soon">' + icon('info') + '<span>Бұл науқанның миссиясы әзірге дайындалып жатыр. Қазір «Каспий оптикасы» миссиясы толық өтіледі.</span></div>' +
          '<button class="btn block" type="button" disabled>Миссия дайындалуда</button>';
      }

      var done = App.missionList().filter(function (m) { return App.state.missions[m.id] && App.state.missions[m.id].plays; });
      var results = done.length ? done.map(function (m) {
        var r = App.state.missions[m.id];
        return '<div class="prog-row"><span>' + esc(m.title) + '</span><span class="muted small">' + r.best + ' / 100 · ' + r.plays + ' талпыныс</span>' +
          '<div class="bar"><div class="bar-fill' + (r.best >= 70 ? ' ok' : ' warn') + '" style="width:' + r.best + '%"></div></div></div>';
      }).join('') : '<p class="muted" style="margin:0">Әзірге нәтиже жоқ. Бірінші миссияны өтіңіз — нәтижеңіз осы жерде және бейініңізде сақталады.</p>';

      view.innerHTML =
        '<div class="w-head"><div><div class="kicker">QADAM WORLD</div><h1>Қауіпсіздік әлемі</h1>' +
        '<p>Аймақты немесе науқанды таңдап, бір жұмыс күнін басынан аяғына дейін өтіңіз. Әр шешімнің салдары бар.</p></div></div>' +

        '<div class="w-grid">' +
        '<aside class="card w-params"><h2 class="h-s">Миссия параметрлері</h2>' + params +
        (mission ? '' : '<p class="muted small" style="margin:8px 0 0">Параметрлер миссиясы дайын науқан таңдалғанда қосылады.</p>') + '</aside>' +

        '<div class="w-main">' +
        '<div class="card w-map"><div class="row between"><h2 class="h-s">Аймақ бойынша</h2>' +
        (zone ? '<button class="chip on" type="button" id="zoneOff">' + esc(zone.name) + ' ✕</button>' : '<span class="muted small">Картадағы нүктені басыңыз</span>') + '</div>' +
        mapSvg(st.zone) +
        '<p class="muted small" style="margin:6px 0 0">' + (zone ? esc(zone.note) : 'Шартты карта: тек бағдар үшін, масштаб сақталмаған.') + '</p></div>' +
        '<h2 class="h-s" style="margin:16px 0 10px">Науқандар' + (zone ? ' — ' + esc(zone.name) : '') + '</h2>' +
        '<div class="camps">' + cards + '</div></div>' +

        '<aside class="card w-side" id="wSide"><div class="side-l">Таңдалған науқан</div>' + side + '</aside>' +
        '</div>' +

        '<h2 class="section-title">' + icon('target') + ' Менің миссия нәтижелерім</h2><div class="card">' + results + '</div>';

      Array.prototype.forEach.call(view.querySelectorAll('.camp'), function (b) {
        b.addEventListener('click', function () {
          st.camp = b.getAttribute('data-camp');
          draw();
          var side = view.querySelector('#wSide');
          if (window.innerWidth < 1000 && side) side.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        });
      });
      Array.prototype.forEach.call(view.querySelectorAll('select[data-param]'), function (s) {
        s.addEventListener('change', function () {
          st.params[s.getAttribute('data-param')] = s.value;
          if (['season', 'weather', 'time'].indexOf(s.getAttribute('data-param')) !== -1) st.preset = 'custom';
          draw();
        });
      });
      var pr = view.querySelector('#preset');
      if (pr) pr.addEventListener('change', function () {
        st.preset = pr.value;
        var pz = W.presets.filter(function (x) { return x.id === pr.value; })[0];
        if (pz && pz.set) Object.assign(st.params, pz.set);
        if (pr.value === 'random') {
          var ss = ['jaz', 'kuz', 'qys', 'koktem'];
          st.params.season = ss[Math.floor(Math.random() * ss.length)];
          var ws = W.weatherBySeason[st.params.season];
          st.params.weather = ws[Math.floor(Math.random() * ws.length)];
          st.params.time = Math.random() < 0.5 ? 'kun' : 'tun';
        }
        if (pr.value === 'custom') st.moreOpen = true;
        draw();
      });
      var more = view.querySelector('.param-more');
      if (more) more.addEventListener('toggle', function () { st.moreOpen = more.open; });
      Array.prototype.forEach.call(view.querySelectorAll('.map-zone'), function (g) {
        function pick() {
          var id = g.getAttribute('data-zone');
          st.zone = st.zone === id ? '' : id;
          if (st.zone) {
            var z = W.map.zones.filter(function (x) { return x.id === st.zone; })[0];
            if (z.camps.indexOf(st.camp) === -1) st.camp = z.camps[0];
          }
          draw();
        }
        g.addEventListener('click', pick);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      });
      var off = view.querySelector('#zoneOff');
      if (off) off.addEventListener('click', function () { st.zone = ''; draw(); });
    }

    draw();
  });

  /* ---------- Миссия қозғалтқышы ---------- */
  /* opts: { demo: true — нәтиже бейінге жазылмайды; only: [қадам id] — тек осы қадамдар; onFinish(result) } */
  App.runMission = function (view, mission, params, opts) {
    opts = opts || {};
    var ctx = {};
    Object.keys(params).forEach(function (k) { ctx[k] = params[k]; });
    var R = regionOf(mission, ctx.region);
    if (!R) delete ctx.region;
    ctx.words = {};
    [mission.words, R && R.words].forEach(function (w) { if (w) Object.keys(w).forEach(function (k) { ctx.words[k] = w[k]; }); });
    var place = R ? R.place : mission.place;
    var learn = ctx.mode !== 'emtihan';
    var steps = mission.steps.filter(function (s) { return !opts.only || opts.only.indexOf(s.id) !== -1; });
    var idx = -1;
    var log = [];       // { stage, title, skill, got, max, ok, pick, r, rule }
    var found = [];     // табылған қауіптер (карточка жасау үшін)
    var missed = [];
    var outcome = 'done';
    var backHome = opts.demo ? '#/demo' : '#/world';

    /* Көрініс суреті шартқа қарай таңдалады: түн → ауа райы → қыс → негізгі сурет.
       Нұсқа файлының аты: <негізгі ат>-<нұсқа>.jpg (мысалы, site-rain.jpg). */
    function sceneSrc(name) {
      var sc = (R && R.scenes && R.scenes[name]) || mission.scenes[name];
      if (!sc) return null;
      var want = [];
      if (ctx.time === 'tun') want.push('night');
      var byWeather = { janbyr: 'rain', tuman: 'fog', jel: 'wind', qar: 'winter' }[ctx.weather];
      if (byWeather) want.push(byWeather);
      if (ctx.season === 'qys') want.push('winter');
      var have = sc.variants || [];
      for (var i = 0; i < want.length; i++) {
        if (have.indexOf(want[i]) !== -1) return { src: sc.src.replace(/\.jpg$/, '-' + want[i] + '.jpg'), variant: want[i], indoor: sc.indoor };
      }
      return { src: sc.src, variant: '', indoor: sc.indoor };
    }

    // миссияның барлық көрінісін алдын ала жүктейміз — кезең ауысқанда сурет кідірмей шығады
    Object.keys(mission.scenes).forEach(function (name) {
      var sc = sceneSrc(name);
      if (sc) { var im = new Image(); im.src = sc.src; }
    });

    function sceneHtml(name, inner, extraCls) {
      var sc = sceneSrc(name);
      // түнгі сурет жоқ ашық көрініс қана күңгірттенеді; жаңбыр, жел, қар суреттің өзінде бейнеленген
      var dim = sc && ctx.time === 'tun' && sc.variant !== 'night' && !sc.indoor;
      return '<div class="m-scene ' + (extraCls || '') + '"><div class="m-scene-in" id="sceneIn">' +
        (sc ? picture(sc.src, '', '', true) : '') +
        '<div class="m-scene-ph">' + icon('globe') + '<span>' + esc(place) + '</span></div>' +
        (dim ? '<div class="fx fx-night"></div>' : '') +
        (inner || '') + '</div>' +
        '<div class="m-cond">' + icon('pin') + '<span>' + esc((R ? R.name + ' · ' : '') + condLine(ctx)) + '</span></div></div>';
    }

    function head(stage) {
      var dots = W.stages.map(function (s, i) {
        return '<li class="' + (i + 1 < stage ? 'done' : (i + 1 === stage ? 'on' : '')) + '" title="' + esc(s) + '"><span>' + (i + 1) + '</span></li>';
      }).join('');
      return '<div class="m-head">' +
        '<a class="back" href="' + backHome + '">' + icon('back') + (opts.demo ? ' Демо' : ' Науқандар') + '</a>' +
        '<div class="m-title"><h1>' + esc(mission.title) + '</h1>' +
        '<p>' + esc(optName('role', ctx.role)) + ' · ' + esc(optName('team', ctx.team)) + (learn ? '' : ' · <b>Оқу емтиханы</b>') + (opts.demo ? ' · <b>Демо: нәтиже сақталмайды</b>' : '') + '</p></div>' +
        '<div class="m-stage"><b>' + stage + ' / 8</b> — ' + esc(W.stages[stage - 1]) + '</div>' +
        '<ol class="m-dots" aria-label="Кезеңдер">' + dots + '</ol></div>';
    }

    function nextStep() {
      App.stopVoice();
      idx += 1;
      while (idx < steps.length && !match(steps[idx].when, ctx)) idx += 1;
      if (idx >= steps.length) return debrief();
      show(steps[idx]);
    }

    function show(step) {
      if (step.type === 'info') return showInfo(step);
      if (step.type === 'pick') return showPick(step);
      if (step.type === 'inspect') return showInspect(step);
      return showChoice(step);
    }

    function applySet(set) { if (set) Object.keys(set).forEach(function (k) { ctx[k] = set[k]; }); }

    function focusTop() {
      window.scrollTo(0, 0);
      var h = view.querySelector('.m-panel h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }

    /* --- Баяндау --- */
    function showInfo(step) {
      var facts = ['role', 'season', 'weather', 'time', 'team', 'level'].map(function (k) {
        var p = W.params.filter(function (x) { return x.id === k; })[0];
        return '<div class="fact">' + icon(p.icon) + '<span>' + esc(p.label) + '</span><b>' + esc(optName(k, ctx[k])) + '</b></div>';
      }).join('');
      view.innerHTML = head(step.stage) + '<div class="m-body">' + sceneHtml(step.scene) +
        '<div class="m-panel card"><h2>' + esc(step.title) + '</h2>' +
        '<p class="situation">' + esc(pickText(step.text, ctx)) + '</p>' +
        (step.stage === 1 ? '<div class="facts">' + facts + '</div>' : '') +
        (step.note ? '<div class="rule"><b>Есте сақтаңыз</b>' + esc(step.note) + '</div>' : '') +
        '<button class="btn primary" id="go" type="button" style="margin-top:14px">' + esc(step.btn || 'Жалғастыру') + ' ' + icon('arrow') + '</button></div></div>';
      view.querySelector('#go').addEventListener('click', nextStep);
      focusTop();
    }

    /* --- Таңдау тізімі: құжат, ЖҚҚ --- */
    function showPick(step) {
      var items = step.items.filter(function (it) { return match(it.when, ctx); });
      var chosen = {};
      view.innerHTML = head(step.stage) + '<div class="m-body wide">' + sceneHtml(step.scene, '', 'strip') +
        '<div class="m-panel card"><h2>' + esc(step.title) + '</h2><p class="situation">' + esc(pickText(step.prompt, ctx)) + '</p>' +
        '<div class="ppe-grid" id="grid">' + items.map(function (it) {
          return '<button type="button" class="ppe-item" data-id="' + it.id + '" aria-pressed="false">' +
            '<span class="mark">' + window.ICONS.check + '</span>' + icon(it.ic || 'doc') + '<span>' + esc(it.t) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="row" style="margin-top:14px"><button class="btn primary" id="check" type="button">Тексеру ' + icon('check') + '</button>' +
        '<span class="muted small" id="cnt">Таңдалғаны: 0</span></div><div id="fb" aria-live="polite"></div></div></div>';

      var btns = Array.prototype.slice.call(view.querySelectorAll('.ppe-item'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-id');
          chosen[id] = !chosen[id];
          b.classList.toggle('on', chosen[id]);
          b.setAttribute('aria-pressed', String(!!chosen[id]));
          view.querySelector('#cnt').textContent = 'Таңдалғаны: ' + Object.keys(chosen).filter(function (k) { return chosen[k]; }).length;
        });
      });

      view.querySelector('#check').addEventListener('click', function () {
        var right = 0, wrong = 0, need = 0, notes = [];
        items.forEach(function (it, i) {
          var needed = isTrue(it.need, ctx), on = !!chosen[it.id], b = btns[i];
          b.disabled = true;
          if (needed) need += 1;
          if (needed && on) { right += 1; b.className = 'ppe-item right'; }
          else if (needed && !on) { b.className = 'ppe-item missed'; b.querySelector('.mark').innerHTML = window.ICONS.alert; notes.push({ c: 'missed', t: it.t, w: 'Қажет еді. ' + it.why }); }
          else if (!needed && on && !it.opt) { wrong += 1; b.className = 'ppe-item wrong'; b.querySelector('.mark').innerHTML = window.ICONS.cross; notes.push({ c: 'wrong', t: it.t, w: it.why }); }
          else if (!needed && on && it.opt) { b.className = 'ppe-item right'; notes.push({ c: 'right', t: it.t, w: 'Бұл жағдайда міндетті емес, бірақ зияны жоқ.' }); }
          else b.className = 'ppe-item';
        });
        var got = Math.max(0, right - wrong) / (need || 1);
        var okAll = right === need && wrong === 0;
        log.push({ stage: step.stage, title: step.title, skill: step.skill, got: got * 2, max: 2, ok: okAll,
          pick: 'Дұрыс таңдалғаны: ' + right + ' / ' + need + (wrong ? ', артығы: ' + wrong : ''),
          r: notes.map(function (n) { return n.t + ' — ' + n.w; }).join(' '), rule: '' });
        view.querySelector('#check').parentNode.style.display = 'none';
        view.querySelector('#fb').innerHTML = '<div class="feedback ' + (okAll ? 'ok' : 'bad') + '"><h3>' + icon(okAll ? 'check' : 'alert') + ' ' +
          (okAll ? 'Бәрі дұрыс' : 'Дұрыс таңдалғаны: ' + right + ' / ' + need + (wrong ? ' · артығы: ' + wrong : '')) + '</h3>' +
          (notes.length ? '<ul class="ppe-notes">' + notes.map(function (n) {
            return '<li class="' + n.c + '"><b>' + esc(n.t) + '</b> — ' + esc(n.w) + '</li>';
          }).join('') + '</ul>' : '<p>Қажеттінің бәрін таңдадыңыз, артық ештеңе жоқ.</p>') +
          '<button class="btn primary" id="go" type="button" style="margin-top:12px">Жалғастыру ' + icon('arrow') + '</button></div>';
        var go = view.querySelector('#go');
        go.addEventListener('click', nextStep);
        go.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      focusTop();
    }

    /* --- Көріністі қарап шығу --- */
    function showInspect(step) {
      var spots = step.spots.filter(function (s) { return match(s.when, ctx); });
      var total = spots.filter(function (s) { return isTrue(s.hazard, ctx); }).length;
      var mark = {};      // id -> 'h' (қауіп) | 'n' (қалыпты)
      var seenMore = {};  // қосымша тексеру жасалды
      var hinted = {};
      var showMarkers = learn && ctx.level === 'bastapqy';
      var showTotal = learn && ctx.level !== 'jogary';
      var canHint = learn && ctx.level !== 'jogary';
      var cur = null, armed = false;

      var layer = spots.map(function (s, i) {
        return '<button type="button" class="spot' + (showMarkers ? ' vis' : '') + '" data-id="' + s.id + '" style="left:' + s.x + '%;top:' + s.y + '%;width:' + (s.r * 2) + '%" aria-label="' + esc(s.name) + '"><i>' + (i + 1) + '</i></button>';
      }).join('');

      view.innerHTML = head(step.stage) + '<div class="m-body">' +
        '<div class="m-col">' + sceneHtml(step.scene, layer, 'inspect') +
        '<div class="row m-tools"><button class="btn sm" id="zoom" type="button">' + icon('zoom') + ' Үлкейту</button>' +
        (canHint ? '<button class="btn sm" id="hint" type="button">' + icon('bulb') + ' Кеңес</button>' : '') +
        '<span class="muted small">' + (showMarkers ? 'Нысандар суретте белгіленген.' : 'Белгілер жасырылған: нысанды суреттен немесе тізімнен таңдаңыз.') + '</span></div></div>' +
        '<div class="m-panel card"><h2>' + esc(step.title) + '</h2><p>' + esc(pickText(step.prompt, ctx)) + '</p>' +
        '<div class="row"><span class="tag" id="cSeen"></span><span class="tag warn" id="cHaz"></span></div>' +
        '<div id="det" aria-live="polite"><p class="muted small" style="margin:10px 0 0">Нысанды таңдаңыз — оның сипаттамасы осы жерде шығады.</p></div>' +
        '<ul class="obj-list" id="objs">' + spots.map(function (s, i) {
          return '<li><button type="button" data-id="' + s.id + '"><span class="n">' + (i + 1) + '</span><span class="nm">' + esc(s.name) + '</span><span class="st"></span></button></li>';
        }).join('') + '</ul>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" id="done" type="button">Тексеруді аяқтау ' + icon('arrow') + '</button>' +
        '<span class="muted small" id="doneHint"></span></div></div></div>';

      function byId(id) { return spots.filter(function (s) { return s.id === id; })[0]; }

      function counters() {
        var seen = Object.keys(mark).length;
        var haz = Object.keys(mark).filter(function (k) { return mark[k] === 'h'; }).length;
        view.querySelector('#cSeen').textContent = 'Тексерілді: ' + seen + ' / ' + spots.length;
        view.querySelector('#cHaz').textContent = 'Қауіп деп белгіленді: ' + haz + (showTotal ? ' / ' + total : '');
        spots.forEach(function (s) {
          var m = mark[s.id];
          var b = view.querySelector('.spot[data-id="' + s.id + '"]');
          b.classList.toggle('m-h', m === 'h'); b.classList.toggle('m-n', m === 'n');
          b.classList.toggle('cur', cur === s.id);
          var li = view.querySelector('#objs button[data-id="' + s.id + '"]');
          li.classList.toggle('cur', cur === s.id);
          li.querySelector('.st').innerHTML = m === 'h' ? '<span class="tag bad">' + icon('flag') + ' қауіп</span>' : (m === 'n' ? '<span class="tag ok">қалыпты</span>' : '');
        });
      }

      function open(id) {
        cur = id; armed = false;
        view.querySelector('#doneHint').textContent = '';
        var s = byId(id);
        var det = view.querySelector('#det');
        det.innerHTML = '<div class="obj-det"><h3>' + icon('eye') + ' ' + esc(s.name) + '</h3><p>' + esc(pickText(s.look, ctx)) + '</p>' +
          (s.more ? (seenMore[id] ? '<div class="rule"><b>' + esc(s.more.label) + '</b>' + esc(s.more.t) + '</div>'
            : '<button class="btn sm" id="more" type="button">' + icon('search') + ' ' + esc(s.more.label) + '</button>') : '') +
          '<div class="row" style="margin-top:10px"><button class="btn sm danger' + (mark[id] === 'h' ? ' sel' : '') + '" id="mH" type="button">' + icon('flag') + ' Қауіп деп белгілеу</button>' +
          '<button class="btn sm' + (mark[id] === 'n' ? ' sel' : '') + '" id="mN" type="button">' + icon('check') + ' Қалыпты</button></div></div>';
        var more = det.querySelector('#more');
        if (more) more.addEventListener('click', function () { seenMore[id] = true; applySet(s.more.set); open(id); });
        det.querySelector('#mH').addEventListener('click', function () { mark[id] = 'h'; open(id); });
        det.querySelector('#mN').addEventListener('click', function () { mark[id] = 'n'; open(id); });
        counters();
        if (window.innerWidth < 1000) det.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }

      Array.prototype.forEach.call(view.querySelectorAll('.spot, #objs button'), function (b) {
        b.addEventListener('click', function () { open(b.getAttribute('data-id')); });
      });

      view.querySelector('#zoom').addEventListener('click', function () {
        var sc = view.querySelector('.m-scene');
        var on = sc.classList.toggle('zoom');
        this.innerHTML = icon('zoom') + (on ? ' Кішірейту' : ' Үлкейту');
      });

      var hintBtn = view.querySelector('#hint');
      if (hintBtn) hintBtn.addEventListener('click', function () {
        var left = spots.filter(function (s) { return isTrue(s.hazard, ctx) && mark[s.id] !== 'h' && !hinted[s.id]; });
        if (!left.length) { App.toast('Кеңес беретін нысан қалмады'); return; }
        var s = left[0];
        hinted[s.id] = true;
        var b = view.querySelector('.spot[data-id="' + s.id + '"]');
        b.classList.add('vis', 'hint');
        App.toast(icon('bulb') + '<div><b>Кеңес</b><br>«' + esc(s.name) + '» нысанын мұқият қараңыз</div>');
      });

      view.querySelector('#done').addEventListener('click', function () {
        var seen = Object.keys(mark).length;
        if (seen < spots.length && !armed) {
          armed = true;
          view.querySelector('#doneHint').textContent = 'Тексерілмеген нысан бар (' + (spots.length - seen) + '). Аяқтау үшін тағы бір рет басыңыз.';
          return;
        }
        finishInspect();
      });

      function finishInspect() {
        var got = 0, falseAl = 0, rows = [];
        spots.forEach(function (s) {
          var hz = isTrue(s.hazard, ctx), m = mark[s.id];
          var why = pickText(s.why, ctx);
          if (hz && m === 'h') {
            got += hinted[s.id] ? 0.5 : 1;
            found.push({ name: s.name, card: s.card || s.name, why: why, fix: s.fix || '' });
            rows.push({ c: 'right', t: s.name, w: 'Қауіп дұрыс анықталды' + (hinted[s.id] ? ' (кеңеспен)' : '') + '. ' + why });
          } else if (hz) {
            missed.push({ name: s.name, why: why });
            rows.push({ c: 'missed', t: s.name, w: (m === 'n' ? 'Қалыпты деп белгіледіңіз, бірақ бұл — қауіп. ' : 'Тексерілмей қалды. ') + why });
          } else if (m === 'h') {
            falseAl += 1;
            rows.push({ c: 'wrong', t: s.name, w: 'Мұнда қауіп жоқ. ' + why });
          } else {
            rows.push({ c: 'right', t: s.name, w: why });
          }
        });
        got = Math.max(0, got - falseAl * 0.5);
        var okAll = got === total;
        log.push({ stage: step.stage, title: step.title, skill: step.skill, got: got, max: total, ok: okAll,
          pick: 'Табылған қауіп: ' + found.length + ' / ' + total + (falseAl ? ', жалған дабыл: ' + falseAl : ''),
          r: '', rule: step.rule });

        Array.prototype.forEach.call(view.querySelectorAll('.spot'), function (b) {
          var s = byId(b.getAttribute('data-id'));
          b.disabled = true;
          b.className = 'spot vis ' + (isTrue(s.hazard, ctx) ? (mark[s.id] === 'h' ? 'res-ok' : 'res-miss') : (mark[s.id] === 'h' ? 'res-false' : 'res-n'));
        });
        var panel = view.querySelector('.m-panel');
        panel.innerHTML = '<h2>Тексеру нәтижесі</h2>' +
          '<div class="feedback ' + (okAll ? 'ok' : 'bad') + '"><h3>' + icon(okAll ? 'check' : 'alert') + ' Табылған қауіп: ' + found.length + ' / ' + total + '</h3>' +
          (falseAl ? '<p>Жалған дабыл: ' + falseAl + '. Қауіп жоқ жерді белгілеу де назарды шашыратады.</p>' : '') +
          '<div class="rule"><b>Ереже</b>' + esc(step.rule) + '</div></div>' +
          '<ul class="ppe-notes">' + rows.map(function (r) { return '<li class="' + r.c + '"><b>' + esc(r.t) + '</b> — ' + esc(r.w) + '</li>'; }).join('') + '</ul>' +
          '<button class="btn primary" id="go" type="button" style="margin-top:12px">Келесі қадам ' + icon('arrow') + '</button>';
        panel.querySelector('#go').addEventListener('click', nextStep);
        var tools = view.querySelector('.m-tools');
        if (tools) tools.querySelector('.muted').textContent = 'Жасыл — табылған қауіп, қызыл — жіберіп алынған, сұр — қалыпты нысан.';
        if (hintBtn) hintBtn.remove();
        focusTop();
      }

      counters();
      focusTop();
    }

    /* --- Шешім немесе диалог --- */
    function showChoice(step, retry) {
      var order = App.shuffle(step.opts.map(function (o, i) { return i; }).filter(function (i) { return match(step.opts[i].when, ctx); }));
      view.innerHTML = head(step.stage) + '<div class="m-body">' + sceneHtml(step.scene) +
        '<div class="m-panel card"><h2>' + esc(step.title) + '</h2>' +
        (step.text ? '<p class="situation">' + esc(pickText(step.text, ctx)) + '</p>' : '') +
        (step.who ? '<div class="say"><div class="say-who">' + icon('chat') + esc(step.who) + '</div><p>«' + esc(pickText(step.say, ctx)) + '»</p>' +
          (pickAudio(step, ctx) ? '<button type="button" class="btn sm say-play" data-src="' + esc(pickAudio(step, ctx)) + '">' + icon('volume') + ' Тыңдау</button>' : '') + '</div>' : '') +
        (retry ? '<p class="tag warn" style="margin-bottom:8px">Тармаққа оралдыңыз: алғашқы таңдауыңыз есепке алынды, енді басқа шешімнің салдарын көріңіз</p>' : '') +
        '<p class="ask">' + esc(step.ask) + '</p>' +
        '<div class="choices">' + order.map(function (oi, k) {
          return '<button type="button" class="choice" data-i="' + oi + '"><span class="letter">' + LETTERS[k] + '</span><span>' + esc(pickText(step.opts[oi].t, ctx)) + '</span></button>';
        }).join('') + '</div><div id="fb" aria-live="polite"></div></div></div>';

      App.stopVoice();
      var sp = view.querySelector('.say-play');
      if (sp) sp.addEventListener('click', function () { App.playVoice(sp.getAttribute('data-src')); });

      var btns = Array.prototype.slice.call(view.querySelectorAll('.choice'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var o = step.opts[+b.getAttribute('data-i')];
          var kind = o.ok ? 'ok' : (o.half ? 'half' : 'bad');
          btns.forEach(function (x) {
            var xo = step.opts[+x.getAttribute('data-i')];
            x.disabled = true;
            if (x === b) x.className = 'choice picked ' + (kind === 'ok' ? 'ok' : (kind === 'half' ? 'half' : 'bad'));
            else if (xo.ok && kind !== 'ok' && !(o.back && learn)) x.className = 'choice reveal';
            else x.className = 'choice dim';
          });
          if (!retry) {
            log.push({ stage: step.stage, title: step.title, skill: step.skill, got: kind === 'ok' ? 1 : (kind === 'half' ? 0.5 : 0), max: 1,
              ok: kind === 'ok', half: kind === 'half', pick: pickText(o.t, ctx), r: pickText(o.r, ctx), rule: step.rule,
              right: pickText(step.opts.filter(function (x) { return x.ok; })[0].t, ctx) });
          }
          var critical = kind === 'bad' && o.back;
          if (kind !== 'bad') applySet(o.set);
          var title = kind === 'ok' ? 'Қауіпсіз шешім' : (kind === 'half' ? 'Қауіпсіз, бірақ мінсіз емес' : 'Қауіпті шешім');
          var buttons;
          if (critical) {
            buttons = (learn ? '<button class="btn primary" id="back" type="button">' + icon('refresh') + ' Шешімге оралу</button>' : '') +
              '<button class="btn" id="end" type="button">Ауысымды тоқтатып, қорытындыға өту ' + icon('arrow') + '</button>';
          } else {
            buttons = '<button class="btn primary" id="go" type="button">' + (o.end ? 'Қорытындыға өту' : 'Жалғастыру') + ' ' + icon('arrow') + '</button>';
          }
          view.querySelector('#fb').innerHTML = '<div class="feedback effect ' + kind + '">' +
            '<div class="effect-k">QADAM EFFECT — шешімнің салдары</div>' +
            '<h3>' + icon(kind === 'bad' ? 'alert' : 'check') + ' ' + title + '</h3><p>' + esc(pickText(o.r, ctx)) + '</p>' +
            '<div class="rule"><b>Ереже</b>' + esc(step.rule) + '</div>' +
            '<div class="row" style="margin-top:12px">' + buttons + '</div></div>';
          var fb = view.querySelector('#fb');
          var go = fb.querySelector('#go'), back = fb.querySelector('#back'), end = fb.querySelector('#end');
          if (go) go.addEventListener('click', function () {
            if (o.end) { outcome = o.end; debrief(); } else nextStep();
          });
          if (back) back.addEventListener('click', function () { showChoice(step, true); });
          if (end) end.addEventListener('click', function () { outcome = 'unsafe'; debrief(); });
          (go || back || end).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          (go || back || end).focus({ preventScroll: true });
        });
      });
      focusTop();
    }

    /* --- 7. Ауысым қорытындысы --- */
    function result() {
      var got = 0, max = 0, skills = {};
      log.forEach(function (l) {
        got += l.got; max += l.max;
        if (!skills[l.skill]) skills[l.skill] = [0, 0];
        skills[l.skill][0] += l.got; skills[l.skill][1] += l.max;
      });
      Object.keys(skills).forEach(function (k) { skills[k][0] = Math.round(skills[k][0] * 100) / 100; });
      var score = max ? Math.round(got / max * 100) : 0;
      if (outcome === 'unsafe') score = Math.min(score, 40);
      if (outcome === 'done' && ctx.postponed) outcome = 'postponed';
      return { score: score, skills: skills, outcome: outcome, found: found, missed: missed, log: log, ctx: ctx };
    }

    var REC = {
      risk: ['#/hazards/well', '«Қауіпті тап» жаттығуы'], ppe: ['#/ppe/well', '«ЖҚҚ таңда» жаттығуы'],
      well: ['#/scenario/well', '«Кабельдік құдық» сценарийі'], fiber: ['#/scenario/fiber', '«Талшықты-оптика» сценарийі'],
      height: ['#/scenario/height', '«Биіктіктегі жұмыс» сценарийі'], electric: ['#/scenario/electric', '«Электр қауіпсіздігі» сценарийі'],
      fire: ['#/scenario/fire', '«Өрт қауіпсіздігі» сценарийі'], aid: ['#/scenario/aid', '«Алғашқы көмек» сценарийі'],
      docs: ['#/quiz', 'Тақырыптық тест'], decide: ['#/game', '«Қауіпсіз алаң» ойыны'], team: ['#/quiz', 'Тақырыптық тест'], general: ['#/quiz', 'Тақырыптық тест']
    };

    function debrief() {
      var res = result();
      var isBest = false;
      if (!opts.demo) {
        isBest = App.record('missions', mission.id, res.score, { outcome: res.outcome, skills: res.skills });
      }
      if (opts.onFinish) { opts.onFinish(res); return; }

      var good = res.outcome !== 'unsafe' && res.score >= 70;
      var title = res.outcome === 'unsafe' ? 'Ауысым қауіпті шешімге байланысты тоқтатылды'
        : (res.outcome === 'postponed' ? 'Жұмыс қауіпсіз кейінге қалдырылды' : (res.score >= 70 ? 'Тапсырма қауіпсіз орындалды' : 'Тапсырма орындалды, бірақ қателер көп'));
      var C = 2 * Math.PI * 52;
      var color = good ? 'var(--ok)' : (res.score >= 40 ? '#f29d1d' : 'var(--bad)');

      var skillRows = Object.keys(res.skills).map(function (k) {
        var p = Math.round(res.skills[k][0] / res.skills[k][1] * 100);
        return '<div class="prog-row"><span>' + esc(App.skillName(k)) + '</span><span class="muted small">' + p + '%</span>' +
          '<div class="bar"><div class="bar-fill ' + (p >= 70 ? 'ok' : (p >= 40 ? 'warn' : 'bad')) + '" style="width:' + p + '%"></div></div></div>';
      }).join('');

      var journal = res.log.map(function (l) {
        return '<li><div class="q">' + l.stage + '-кезең · ' + esc(l.title) + '</div>' +
          '<div class="a ' + (l.ok ? 'ok' : (l.half ? 'half' : '')) + '">' + icon(l.ok ? 'check' : (l.half ? 'info' : 'cross')) + ' ' + esc(l.pick) + '</div>' +
          (!l.ok && l.right ? '<div class="a ok">' + icon('check') + ' ' + esc(l.right) + '</div>' : '') +
          (l.rule ? '<div class="r">' + esc(l.rule) + '</div>' : '') + '</li>';
      }).join('');

      var weak = Object.keys(res.skills).filter(function (k) { return res.skills[k][0] / res.skills[k][1] < 0.7 && REC[k]; });
      var recs = weak.length ? '<ul class="recs">' + weak.map(function (k) {
        return '<li>' + icon('academy') + '<span><b>' + esc(App.skillName(k)) + '</b> — қайталау үшін: <a href="' + REC[k][0] + '">' + esc(REC[k][1]) + '</a></span></li>';
      }).join('') + '</ul>' : '<p class="muted" style="margin:0">Барлық құзырет бойынша нәтиже 70%-дан жоғары. Қиындықты арттырып немесе басқа шарттармен қайта өтіп көріңіз.</p>';

      var risks = res.found.length ? '<ul class="risk-list">' + res.found.map(function (f, i) {
        return '<li><div><b>' + esc(f.card) + '</b><span class="muted small">' + esc(f.fix) + '</span></div>' +
          '<button class="btn sm" type="button" data-card="' + i + '">' + icon('clipboard') + ' Карточка жасау</button></li>';
      }).join('') + '</ul>' : '<p class="muted" style="margin:0">Тексеру кезінде бірде-бір қауіп белгіленбеді.</p>';
      var missedHtml = res.missed.length ? '<div class="side-l" style="margin-top:12px">Жіберіп алынған қауіптер</div><ul class="ppe-notes">' + res.missed.map(function (m) {
        return '<li class="missed"><b>' + esc(m.name) + '</b> — ' + esc(m.why) + '</li>';
      }).join('') + '</ul>' : '';

      view.innerHTML = head(7) + '<div class="play">' +
        '<div class="card center"><div class="result-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" stroke-width="12"/>' +
        '<circle cx="60" cy="60" r="52" fill="none" stroke="' + color + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (C * res.score / 100).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>' +
        '<div class="val"><span class="result-score">' + res.score + '</span><small>100-ден</small></div></div>' +
        '<h2>' + title + '</h2>' +
        '<p class="muted">Нәтиже шешімдердің сапасына қарай есептеледі, уақыт есепке алынбайды.' +
        (isBest ? ' <span class="tag ok">' + icon('star') + ' жаңа үздік нәтиже</span>' : '') + (opts.demo ? ' <span class="tag">демо: сақталмайды</span>' : '') + '</p></div>' +

        '<h2 class="section-title">' + icon('target') + ' Құзыреттер бойынша</h2><div class="card">' + skillRows + '</div>' +
        '<h2 class="section-title">' + icon('clipboard') + ' Анықталған қауіптер → Бақылау</h2><div class="card">' + risks + missedHtml + '</div>' +
        '<h2 class="section-title">' + icon('list') + ' Шешімдер журналы</h2><div class="card"><ul class="mistakes">' + journal + '</ul></div>' +
        '<h2 class="section-title">' + icon('academy') + ' Ұсыныстар → Академия</h2><div class="card">' + recs + '</div>' +
        '<p class="muted small center" style="margin-top:14px">Бұл — оқу нәтижесі. Ол нақты жұмысқа рұқсат бермейді және нұсқаманы алмастырмайды.</p>' +
        '<div class="row" style="justify-content:center;margin-top:8px"><button class="btn primary" id="home" type="button">Ауысымды аяқтау ' + icon('arrow') + '</button></div></div>';

      Array.prototype.forEach.call(view.querySelectorAll('[data-card]'), function (b) {
        b.addEventListener('click', function () {
          var f = res.found[+b.getAttribute('data-card')];
          App.ctx.card = { place: place, what: f.card, effect: f.why, fix: f.fix, src: 'Миссия: ' + mission.title };
          App.go('#/control/new');
        });
      });
      view.querySelector('#home').addEventListener('click', function () { goHome(res); });
      window.scrollTo(0, 0);
    }

    /* --- 8. Үйге аман оралу --- */
    function goHome(res) {
      view.innerHTML = head(8) + '<div class="m-body">' + sceneHtml('home') +
        '<div class="m-panel card"><h2>' + (res.outcome === 'unsafe' ? 'Ауысым аяқталды' : 'Үйге аман оралу') + '</h2>' +
        '<p class="situation">' + esc(mission.endings[res.outcome]) + '</p>' +
        '<div class="rule"><b>Бір қадам. Бір шешім. Бір өмір.</b>Сенімді байланыс қауіпсіз еңбектен басталады.</div>' +
        '<div class="stack" style="margin-top:14px">' +
        '<a class="btn primary block" href="#/profile">' + icon('user') + ' Менің бейінім</a>' +
        '<button class="btn block" id="again" type="button">' + icon('refresh') + ' Миссияны қайта өту</button>' +
        '<a class="btn block" href="#/world">' + icon('globe') + ' Басқа шарттарды таңдау</a></div></div></div>';
      view.querySelector('#again').addEventListener('click', function () { App.runMission(view, mission, params, opts); });
      window.scrollTo(0, 0);
    }

    nextStep();
  };

  App.route('mission', function (view, args) {
    var mission = W.missions[args[0]];
    if (!mission) { App.go('#/world'); return; }
    var st = sel();
    var c = W.campaigns.filter(function (x) { return x.mission === mission.id; })[0];
    if (c) st.camp = c.id;
    fixParams(st.params, mission);
    var params = JSON.parse(JSON.stringify(st.params));
    if (regionOf(mission, st.zone)) params.region = st.zone;   // картадан таңдалған облыс
    App.runMission(view, mission, params);
  });
})();
