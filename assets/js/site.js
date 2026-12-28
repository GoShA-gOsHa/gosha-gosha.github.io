/* Международный центр Северных конвоев: общий скрипт сайта */
(function () {
  'use strict';
  var d = document;

  // Мобильное меню
  var header = d.querySelector('.site-header');
  var toggle = d.querySelector('.nav-toggle');
  if (header && toggle) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  // Подменю: на касание и с клавиатуры
  d.querySelectorAll('.nav .nav-top').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      var li = btn.parentElement;
      var open = !li.classList.contains('open');
      d.querySelectorAll('.nav li.open').forEach(function (x) { if (x !== li) { x.classList.remove('open'); x.querySelector('.nav-top').setAttribute('aria-expanded', 'false'); } });
      li.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      e.stopPropagation();
    });
  });
  d.addEventListener('click', function (e) {
    if (!e.target.closest('.nav')) d.querySelectorAll('.nav li.open').forEach(function (x) { x.classList.remove('open'); });
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') d.querySelectorAll('.nav li.open').forEach(function (x) { x.classList.remove('open'); });
  });

  // Видео на главной: не проигрывать при «уменьшить движение»
  var video = d.querySelector('.hero__video');
  if (video) {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var apply = function () {
      if (mq.matches) { video.pause(); video.removeAttribute('autoplay'); }
      else { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    };
    apply();
    if (mq.addEventListener) mq.addEventListener('change', apply);
  }

  // Фильтры: кнопки-чипы + поле поиска для списков с data-filter
  d.querySelectorAll('[data-filter-list]').forEach(function (root) {
    var items = root.querySelectorAll('[data-filter-item]');
    var chips = root.querySelectorAll('[data-chip]');
    var input = root.querySelector('[data-filter-text]');
    var year = root.querySelector('[data-filter-year]');
    var empty = root.querySelector('[data-filter-empty]');
    var count = root.querySelector('[data-filter-count]');
    var state = { chip: 'all', text: '', year: 'all' };
    function run() {
      var shown = 0;
      items.forEach(function (it) {
        var tags = (it.getAttribute('data-tags') || '').split(' ');
        var okChip = state.chip === 'all' || tags.indexOf(state.chip) >= 0;
        var okYear = state.year === 'all' || tags.indexOf('y' + state.year) >= 0;
        var okText = !state.text || (it.textContent || '').toLowerCase().indexOf(state.text) >= 0;
        var ok = okChip && okYear && okText;
        it.classList.toggle('is-hidden', !ok);
        it.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
      if (count) count.textContent = shown;
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        c.setAttribute('aria-pressed', 'true');
        state.chip = c.getAttribute('data-chip');
        run();
      });
    });
    if (input) input.addEventListener('input', function () { state.text = input.value.trim().toLowerCase(); run(); });
    if (year) year.addEventListener('change', function () { state.year = year.value; run(); });
  });

  // Просмотр фото в полном размере
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a.lightbox');
    if (!a) return;
    e.preventDefault();
    var ov = d.createElement('div');
    ov.className = 'lightbox-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    var img = d.createElement('img');
    var inner = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = inner ? inner.alt : '';
    var close = d.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Закрыть');
    close.textContent = '×';
    ov.appendChild(img); ov.appendChild(close);
    d.body.appendChild(ov);
    close.focus();
    function shut() { ov.remove(); a.focus(); d.removeEventListener('keydown', onKey); }
    function onKey(ev) { if (ev.key === 'Escape') shut(); }
    ov.addEventListener('click', function (ev) { if (ev.target !== img) shut(); });
    d.addEventListener('keydown', onKey);
  });

  // Форма «Передать материалы»: пока без сервера, открывает письмо (DEV-NOTE 09)
  d.querySelectorAll('form[data-mail-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = f.querySelector('.form-status');
      if (!f.querySelector('[name=consent]').checked) {
        if (status) status.textContent = 'Отметьте согласие на обработку персональных данных.';
        return;
      }
      var name = f.querySelector('[name=name]').value;
      var contact = f.querySelector('[name=contact]').value;
      var msg = f.querySelector('[name=message]').value;
      var body = 'Имя: ' + name + '\nКонтакт: ' + contact + '\n\n' + msg + '\n\n(Фото или документы приложите к этому письму.)';
      window.location.href = 'mailto:north.convoys.centre@mail.ru?subject=' + encodeURIComponent('Передать материалы в Фонд') + '&body=' + encodeURIComponent(body);
      if (status) status.textContent = 'Открылось письмо в вашей почтовой программе. Приложите файлы и отправьте его.';
    });
  });

  // Свет за курсором: только мышь, обычная стрелка остаётся
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var glows = ['dark', 'light'].map(function (k) { var g = d.createElement('div'); g.className = 'glow glow--' + k; g.setAttribute('aria-hidden', 'true'); d.body.appendChild(g); return g; });
    var on = false;
    var each = function (c, v) { glows.forEach(function (g) { g.classList.toggle(c, v); }); };
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var tx = 0, ty = 0, gx = 0, gy = 0, raf = 0;
    var step = function () {
      var k = still.matches ? 1 : 0.22; gx += (tx - gx) * k; gy += (ty - gy) * k;
      glows.forEach(function (g) { g.style.translate = gx.toFixed(1) + 'px ' + gy.toFixed(1) + 'px'; });
      raf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.3 ? requestAnimationFrame(step) : 0;
    };
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!on) { on = true; gx = tx; gy = ty; each('is-on', true); }
      each('is-link', !!(e.target.closest && e.target.closest('a,button,label,summary,select,[role=button]')));
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });
    d.documentElement.addEventListener('mouseleave', function () { on = false; each('is-on', false); });
  }

  // Скопировать реквизиты
  d.querySelectorAll('[data-copy]').forEach(function (b) {
    var label = b.textContent;
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var ok = function () { b.textContent = b.getAttribute('data-done'); setTimeout(function () { b.textContent = label; }, 2000); };
      var old = function () { var a = d.createElement('textarea'); a.value = text; a.style.position = 'fixed'; a.style.opacity = '0'; d.body.appendChild(a); a.select(); if (d.execCommand('copy')) ok(); a.remove(); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, old); else old();
    });
  });
})();
