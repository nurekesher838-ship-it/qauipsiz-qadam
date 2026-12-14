/* AMAN QADAM — QADAM CONTROL: оқу карточкалары, чек-парақтар және карточкалар журналы */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;
  var C = DATA.control;

  function nameOf(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].t;
    return id;
  }

  function head(sub) {
    return '<div class="w-head"><div><div class="kicker">QADAM CONTROL</div><h1>Қауіпсіздік бақылауы</h1>' +
      '<p>' + sub + '</p></div><span class="stamp">Оқу үлгісі</span></div>';
  }

  function tabs(cur) {
    return '<div class="chips no-print" style="margin-bottom:14px">' +
      '<a class="chip' + (cur === 'cards' ? ' on' : '') + '" href="#/control">' + 'Карточкалар журналы</a>' +
      '<a class="chip' + (cur === 'checks' ? ' on' : '') + '" href="#/control/checks">Чек-парақтар</a></div>';
  }

  var NOTE = '<p class="muted small">Тек оқу мақсатында. Карточкалар осы құрылғыда ғана сақталады: нақты есеп ешқайда жіберілмейді және жұмысқа рұқсат берілмейді.</p>';

  /* ---------- Журнал ---------- */
  function journal(view) {
    var cards = App.state.cards;
    var list = cards.length ? cards.map(function (c) {
      return '<article class="card kcard prio-' + esc(c.prio) + '">' +
        '<div class="row between"><span class="tag">' + icon('pin') + ' ' + esc(c.place || 'Нысан көрсетілмеген') + '</span>' +
        '<span class="row"><span class="tag ' + (c.status === 'jabyldy' ? 'ok' : (c.status === 'qaraldy' ? 'warn' : '')) + '">' + esc(nameOf(C.statuses, c.status)) + '</span>' +
        '<span class="tag ' + (c.prio === 'jogary' ? 'bad' : (c.prio === 'orta' ? 'warn' : '')) + '">Басымдық: ' + esc(nameOf(C.prios, c.prio)) + '</span></span></div>' +
        '<h3>' + esc(c.what) + '</h3>' +
        (c.effect ? '<p><b>Ықтимал салдар:</b> ' + esc(c.effect) + '</p>' : '') +
        (c.fix ? '<p><b>Ұсынылатын шара:</b> ' + esc(c.fix) + '</p>' : '') +
        '<div class="row between"><span class="muted small">' + esc(c.date) + ' · ' + esc(c.src || 'Қолмен') + '</span>' +
        '<span class="row no-print"><a class="btn sm" href="#/control/edit/' + c.id + '">' + icon('edit') + ' Өңдеу</a>' +
        '<button class="btn sm danger" type="button" data-del="' + c.id + '">' + icon('trash') + ' Өшіру</button></span></div></article>';
    }).join('') : '<div class="card"><p class="muted" style="margin:0">Журнал бос. Карточканы қолмен жасаңыз немесе «Әлем» бөліміндегі миссияның қорытындысында табылған қауіптен жасаңыз.</p></div>';

    view.innerHTML = head('Білімді қолдану: қауіпті байқадыңыз ба — карточкаға жазып, шараны ұсыныңыз.') + tabs('cards') +
      '<div class="row no-print" style="margin-bottom:14px"><a class="btn primary" href="#/control/new">' + icon('plus') + ' Жаңа карточка</a>' +
      '<button class="btn" id="exp" type="button"' + (cards.length ? '' : ' disabled') + '>' + icon('download') + ' Экспорт</button>' +
      '<button class="btn" id="prn" type="button"' + (cards.length ? '' : ' disabled') + '>' + icon('print') + ' Басып шығару</button></div>' +
      '<div class="stack">' + list + '</div>' + NOTE;

    view.querySelector('#exp').addEventListener('click', function () {
      App.download('aman-qadam-kartochkalar.json', JSON.stringify({ belgi: 'Оқу үлгісі', kuni: App.today(), kartochkalar: cards }, null, 1));
      App.toast('Карточкалар файлға сақталды');
    });
    view.querySelector('#prn').addEventListener('click', function () { window.print(); });

    var armed = '';
    Array.prototype.forEach.call(view.querySelectorAll('[data-del]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        if (armed !== id) { armed = id; b.innerHTML = icon('trash') + ' Растау үшін қайта басыңыз'; return; }
        App.state.cards = App.state.cards.filter(function (c) { return String(c.id) !== id; });
        App.save();
        App.toast('Карточка өшірілді');
        journal(view);
      });
    });
  }

  /* ---------- Карточка пішіні ---------- */
  function form(view, id) {
    var cur = null;
    if (id) App.state.cards.forEach(function (c) { if (String(c.id) === String(id)) cur = c; });
    var pre = !cur && App.ctx.card ? App.ctx.card : null;
    App.ctx.card = null;
    var c = cur || { place: pre ? pre.place : '', what: pre ? pre.what : '', effect: pre ? pre.effect : '', fix: pre ? pre.fix : '',
      status: 'joba', prio: 'orta', src: pre ? pre.src : 'Қолмен' };

    function field(idn, label, val, ph, area) {
      return '<div><label class="label" for="' + idn + '">' + label + '</label>' +
        (area ? '<textarea class="input" id="' + idn + '" rows="3" maxlength="400" placeholder="' + esc(ph) + '">' + esc(val) + '</textarea>'
          : '<input class="input" id="' + idn + '" maxlength="120" value="' + esc(val) + '" placeholder="' + esc(ph) + '">') + '</div>';
    }
    function select(idn, label, list, val) {
      return '<div><label class="label" for="' + idn + '">' + label + '</label><select class="input" id="' + idn + '">' + list.map(function (o) {
        return '<option value="' + o.id + '"' + (o.id === val ? ' selected' : '') + '>' + esc(o.t) + '</option>';
      }).join('') + '</select></div>';
    }

    view.innerHTML = '<div class="play"><div class="pagehead"><a class="back" href="#/control">' + icon('back') + ' Карточкалар журналы</a>' +
      '<h1>' + (cur ? 'Карточканы өңдеу' : 'Қауіпсіздік карточкасы') + ' <span class="stamp">Оқу үлгісі</span></h1></div>' +
      (pre ? '<div class="card tip" style="margin-bottom:14px">' + icon('globe') + '<p>Деректер миссиядан көшірілді: <b>' + esc(pre.src) + '</b>. Қажет болса, өз сөзіңізбен толықтырыңыз.</p></div>' : '') +
      '<div class="card stack">' +
      field('fPlace', 'Аймақ / нысан', c.place, 'Мысалы: Ақтау, кабельдік құдық') +
      field('fWhat', 'Анықталған қауіп', c.what, 'Не байқадыңыз?', true) +
      field('fEffect', 'Ықтимал салдар', c.effect, 'Шара қолданылмаса, не болуы мүмкін?', true) +
      field('fFix', 'Ұсынылатын шара', c.fix, 'Қауіпті қалай жоюға немесе азайтуға болады?', true) +
      '<div class="two">' + select('fStatus', 'Күйі', C.statuses, c.status) + select('fPrio', 'Шартты басымдық', C.prios, c.prio) + '</div>' +
      '<div class="row"><button class="btn primary" id="save" type="button">' + icon('check') + ' Сақтау</button>' +
      '<a class="btn" href="#/control">Бас тарту</a><span class="muted small" id="err"></span></div>' +
      '</div>' + NOTE + '</div>';

    view.querySelector('#save').addEventListener('click', function () {
      var what = view.querySelector('#fWhat').value.trim();
      if (!what) {
        view.querySelector('#err').textContent = '«Анықталған қауіп» өрісін толтырыңыз.';
        view.querySelector('#fWhat').focus();
        return;
      }
      var data = {
        id: cur ? cur.id : Date.now(),
        place: view.querySelector('#fPlace').value.trim(),
        what: what,
        effect: view.querySelector('#fEffect').value.trim(),
        fix: view.querySelector('#fFix').value.trim(),
        status: view.querySelector('#fStatus').value,
        prio: view.querySelector('#fPrio').value,
        src: c.src,
        date: cur ? cur.date : App.today()
      };
      if (cur) App.state.cards = App.state.cards.map(function (x) { return x.id === cur.id ? data : x; });
      else App.state.cards.unshift(data);
      App.save();
      App.toast(icon('check') + '<div>Карточка журналға сақталды</div>');
      App.go('#/control');
    });
  }

  /* ---------- Чек-парақтар ---------- */
  function checks(view, id) {
    var list = null;
    C.checklists.forEach(function (x) { if (x.id === id) list = x; });

    if (!list) {
      view.innerHTML = head('Жұмысқа дайындықтың оқу чек-парақтары: әр тармақты өзіңіз белгілеп шығыңыз.') + tabs('checks') +
        '<div class="grid">' + C.checklists.map(function (x) {
          var done = (App.state.checks[x.id] || []).length;
          return '<a class="card sc-card" href="#/control/checks/' + x.id + '"><div class="sc-top"><div class="tile-ic big">' + icon(x.icon) + '</div><h3>' + esc(x.title) + '</h3></div>' +
            '<div class="bar"><div class="bar-fill' + (done === x.items.length ? ' ok' : '') + '" style="width:' + (done / x.items.length * 100) + '%"></div></div>' +
            '<div class="row between"><span class="tag' + (done === x.items.length ? ' ok' : '') + '">' + done + ' / ' + x.items.length + ' тармақ</span></div></a>';
        }).join('') + '</div>' + NOTE;
      return;
    }

    function draw() {
      var on = App.state.checks[list.id] || [];
      view.innerHTML = '<div class="play"><div class="pagehead"><a class="back no-print" href="#/control/checks">' + icon('back') + ' Чек-парақтар</a>' +
        '<h1>' + esc(list.title) + ' <span class="stamp">Оқу үлгісі</span></h1><p>Жұмыс басталғанға дейін әр тармақты тексеріп, белгілеңіз.</p></div>' +
        '<div class="card"><ul class="checklist">' + list.items.map(function (t, i) {
          var c = on.indexOf(i) !== -1;
          return '<li><label><input type="checkbox" data-i="' + i + '"' + (c ? ' checked' : '') + '><span>' + esc(t) + '</span></label></li>';
        }).join('') + '</ul>' +
        '<div class="bar" style="margin-top:12px"><div class="bar-fill' + (on.length === list.items.length ? ' ok' : '') + '" style="width:' + (on.length / list.items.length * 100) + '%"></div></div>' +
        '<p class="' + (on.length === list.items.length ? 'tag ok' : 'muted small') + '" style="margin:10px 0 0">' +
        (on.length === list.items.length ? 'Барлық тармақ белгіленді. Нақты жұмыста рұқсатты жауапты маман береді.' : 'Белгіленді: ' + on.length + ' / ' + list.items.length + '. Бір тармақ орындалмаса да, жұмыс басталмайды.') + '</p></div>' +
        '<div class="row no-print" style="margin-top:14px"><button class="btn" id="clr" type="button">' + icon('refresh') + ' Тазалау</button>' +
        '<button class="btn" id="prn" type="button">' + icon('print') + ' Басып шығару</button>' +
        '<a class="btn" href="#/control/new">' + icon('plus') + ' Қауіп карточкасын жасау</a></div>' + NOTE + '</div>';

      Array.prototype.forEach.call(view.querySelectorAll('input[type=checkbox]'), function (cb) {
        cb.addEventListener('change', function () {
          var i = +cb.getAttribute('data-i');
          var arr = (App.state.checks[list.id] || []).filter(function (x) { return x !== i; });
          if (cb.checked) arr.push(i);
          App.state.checks[list.id] = arr;
          App.save();
          draw();
          var again = view.querySelector('input[data-i="' + i + '"]');
          if (again) again.focus();
        });
      });
      view.querySelector('#clr').addEventListener('click', function () { App.state.checks[list.id] = []; App.save(); draw(); });
      view.querySelector('#prn').addEventListener('click', function () { window.print(); });
    }
    draw();
  }

  App.route('control', function (view, args) {
    if (args[0] === 'new') return form(view, null);
    if (args[0] === 'edit') return form(view, args[1]);
    if (args[0] === 'checks') return checks(view, args[1]);
    journal(view);
  });
})();
