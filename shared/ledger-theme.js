/* Тема (light / dark) — тот же ключ, что и в console-e, поэтому выбор сохраняется между страницами. */
(function () {
  var KEY = 'ledger-theme', v = 'light';
  try { v = localStorage.getItem(KEY) || 'light'; } catch (e) {}
  if (v !== 'dark') v = 'light';
  var r = document.getElementById('th-' + v) || document.getElementById('th-light');
  if (r) r.checked = true;
  document.querySelectorAll('input[name=theme]').forEach(function (i) {
    i.addEventListener('change', function () {
      try { localStorage.setItem(KEY, i.id.replace('th-', '')); } catch (e) {}
      document.dispatchEvent(new Event('ledger:theme'));
    });
  });
})();
