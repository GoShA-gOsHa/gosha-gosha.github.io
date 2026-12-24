/* Поиск по сайту на Pagefind (индекс собирается при сборке в /pagefind/) */
(async function () {
  'use strict';
  var d = document;
  var form = d.getElementById('search-form');
  var input = d.getElementById('search-q');
  var box = d.getElementById('search-results');
  var info = d.getElementById('search-info');
  var chips = d.querySelectorAll('[data-section]');
  var params = new URLSearchParams(location.search);
  var q = params.get('q') || '';
  var section = params.get('s') || 'all';
  input.value = q;
  d.querySelectorAll('.search-pill input').forEach(function (i) { i.value = q; });

  var pagefind;
  try { pagefind = await import('/pagefind/pagefind.js'); await pagefind.options({ excerptLength: 28 }); }
  catch (e) { info.textContent = 'Поиск станет доступен после сборки индекса.'; return; }

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  async function run() {
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-section') === section ? 'true' : 'false'); });
    box.innerHTML = '';
    if (!q.trim()) { info.textContent = 'Введите номер конвоя, название судна, фамилию или тему.'; return; }
    var filters = section === 'all' ? {} : { section: section };
    var res = await pagefind.search(q, { filters: filters });
    if (!res.results.length) {
      info.innerHTML = 'По запросу «' + esc(q) + '» ничего не найдено. Попробуйте другое написание или <a href="/contacts">напишите в Фонд</a>.';
      return;
    }
    info.textContent = 'Найдено: ' + res.results.length;
    var data = await Promise.all(res.results.slice(0, 40).map(function (r) { return r.data(); }));
    box.innerHTML = data.map(function (r) {
      var sec = (r.filters && r.filters.section && r.filters.section[0]) || '';
      return '<a class="result" href="' + (r.url.length > 1 ? r.url.replace(/\/$/, '') : r.url) + '">' + (sec ? '<span class="badge">' + esc(sec) + '</span>' : '') +
        '<span class="t">' + esc(r.meta.title || '') + '</span><span class="x">' + r.excerpt + '</span></a>';
    }).join('');
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      section = c.getAttribute('data-section');
      var u = new URL(location.href); u.searchParams.set('s', section); history.replaceState(null, '', u);
      run();
    });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    q = input.value;
    var u = new URL(location.href); u.searchParams.set('q', q); history.replaceState(null, '', u);
    run();
  });
  run();
})();
