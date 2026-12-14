/* AMAN QADAM — «ЖҚҚ таңда»: жұмыс түріне қарай қорғаныш құралдарын іріктеу */
(function () {
  'use strict';
  var esc = App.esc, icon = App.icon;

  App.route('ppe', function (view, args) {
    var task = DATA.ppe.tasks.filter(function (x) { return x.id === args[0]; })[0];
    if (!task) { App.go('#/academy'); return; }
    var items = DATA.ppe.items;
    var ids, picked, checked;

    function start() {
      ids = App.shuffle(Object.keys(task.need).concat(Object.keys(task.extra)));
      picked = {};
      checked = false;
      draw();
    }

    function draw() {
      var needCount = Object.keys(task.need).length;
      view.innerHTML =
        '<div class="pagehead"><a class="back" href="#/academy">' + icon('back') + ' Академия</a>' +
        '<h1>ЖҚҚ таңда: ' + esc(task.title) + '</h1><p>' + esc(task.sub) + '</p></div>' +
        '<div class="card">' +
        '<p class="situation" style="margin:0">Осы жұмысқа қажетті құралдардың бәрін белгілеңіз. Қажеттісі — <b>' + needCount + '</b> дана.</p>' +
        '<div class="ppe-grid">' + ids.map(function (id) {
          return '<button type="button" class="ppe-item" data-id="' + id + '" aria-pressed="false">' +
            '<span class="mark">' + window.ICONS.check + '</span>' + icon(items[id].icon) +
            '<span>' + esc(items[id].name) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="row" style="margin-top:16px"><button class="btn primary" id="check" type="button">Тексеру ' + icon('check') + '</button>' +
        '<span class="muted small" id="count">Таңдалды: 0</span></div>' +
        '<div id="result" aria-live="polite"></div>' +
        '</div>';

      var btns = Array.prototype.slice.call(view.querySelectorAll('.ppe-item'));
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          if (checked) return;
          var id = b.getAttribute('data-id');
          picked[id] = !picked[id];
          b.classList.toggle('on', !!picked[id]);
          b.setAttribute('aria-pressed', picked[id] ? 'true' : 'false');
          view.querySelector('#count').textContent = 'Таңдалды: ' + Object.keys(picked).filter(function (k) { return picked[k]; }).length;
        });
      });
      view.querySelector('#check').addEventListener('click', function () { check(btns); });
    }

    function check(btns) {
      if (checked) return;
      checked = true;
      var right = 0, wrong = 0, missed = 0, notes = [];
      var needTotal = Object.keys(task.need).length;

      btns.forEach(function (b) {
        var id = b.getAttribute('data-id');
        var isNeed = Object.prototype.hasOwnProperty.call(task.need, id);
        var mark = b.querySelector('.mark');
        b.disabled = true;
        b.classList.remove('on');
        if (isNeed && picked[id]) {
          right += 1; b.classList.add('right');
          notes.push({ k: 0, cls: 'right', t: items[id].name, w: task.need[id] });
        } else if (isNeed) {
          missed += 1; b.classList.add('missed'); mark.innerHTML = window.ICONS.alert;
          notes.push({ k: 1, cls: 'missed', t: items[id].name + ' — ұмыт қалды', w: task.need[id] });
        } else if (picked[id]) {
          wrong += 1; b.classList.add('wrong'); mark.innerHTML = window.ICONS.cross;
          notes.push({ k: 2, cls: 'wrong', t: items[id].name + ' — артық', w: task.extra[id] });
        }
      });

      var score = Math.max(0, Math.round((right - wrong) / needTotal * 100));
      var isBest = App.record('ppe', task.id, score);
      notes.sort(function (a, b) { return b.k - a.k; });

      var title = score === 100 ? 'Мінсіз! Жинақ толық әрі артығы жоқ'
        : (score >= 60 ? 'Жаман емес, бірақ қателер бар' : 'Жинақты қайта қарау керек');

      view.querySelector('#check').parentNode.style.display = 'none';
      view.querySelector('#result').innerHTML =
        '<div class="feedback ' + (score === 100 ? 'ok' : 'bad') + '"><h3>' + icon(score === 100 ? 'check' : 'alert') + ' ' + title + '</h3>' +
        '<p>Ұпай: <b>' + score + '</b> / 100 · дұрыс: ' + right + ' · ұмыт қалғаны: ' + missed + ' · артығы: ' + wrong +
        (isBest && score > 0 ? ' · <span class="tag ok">' + icon('star') + ' жаңа рекорд</span>' : '') + '</p>' +
        '<div class="row"><button class="btn" id="again" type="button">' + icon('refresh') + ' Қайта</button>' +
        '<a class="btn primary" href="#/academy">Жаттығулар ' + icon('arrow') + '</a></div></div>' +
        '<ul class="ppe-notes">' + notes.map(function (n) {
          return '<li class="' + n.cls + '"><b>' + esc(n.t) + '.</b> ' + esc(n.w) + '</li>';
        }).join('') + '</ul>';
      view.querySelector('#again').addEventListener('click', start);
      view.querySelector('#result').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    start();
  });
})();
