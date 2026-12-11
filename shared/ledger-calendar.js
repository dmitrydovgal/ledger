/* Ledger calendar — выпадающий календарь (одна дата / диапазон).
 *
 *   LedgerCal.create({mode:'range', value:{start,end}, max, min, onApply, onCancel})  -> DOM-элемент
 *   LedgerCal.attach(fieldEl, {mode, max, min, onApply})   // fieldEl = .dfield с input + .dfield-b
 *   LedgerCal.fmt(ts)  /  LedgerCal.today()
 *
 * Даты — это UTC-полночь в миллисекундах (число). Неделя начинается с понедельника.
 */
(function (root) {
  'use strict';
  var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MS = MN.map(function (m) { return m.slice(0, 3); });
  var WD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  var DAY = 86400000;
  var CH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';

  function utc(y, m, d) { return Date.UTC(y, m, d); }
  function today() { var n = new Date(); return utc(n.getFullYear(), n.getMonth(), n.getDate()); }
  function parts(ts) { var d = new Date(ts); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: (d.getUTCDay() + 6) % 7 }; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(ts) { if (ts == null) return ''; var p = parts(ts); return pad(p.d) + ' ' + MS[p.m] + ' ' + p.y; }
  function fmtRange(a, b) { return a == null ? '' : (b == null || b === a ? fmt(a) : fmt(a) + ' — ' + fmt(b)); }
  function daysIn(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }

  function presets(t) {
    var p = parts(t), som = utc(p.y, p.m, 1), pm = utc(p.y, p.m - 1, 1);
    return [
      { k: 'today', l: 'Today', a: t, b: t },
      { k: 'yday', l: 'Yesterday', a: t - DAY, b: t - DAY },
      { k: '7', l: 'Last 7 days', a: t - 6 * DAY, b: t },
      { k: '30', l: 'Last 30 days', a: t - 29 * DAY, b: t },
      { k: 'mtd', l: 'This month', a: som, b: t },
      { k: 'pm', l: 'Previous month', a: pm, b: som - DAY },
      { k: 'ytd', l: 'Year to date', a: utc(p.y, 0, 1), b: t }
    ];
  }

  function create(opts) {
    opts = opts || {};
    var range = opts.mode === 'range';
    var T = opts.today != null ? opts.today : today();
    var clr = !!opts.clearable;
    var v = opts.value || {};
    var a = v.start != null ? v.start : (v.date != null ? v.date : null);
    var b = range ? (v.end != null ? v.end : null) : null;
    var min = opts.min != null ? opts.min : null;
    var max = opts.max != null ? opts.max : null;
    var anchor = a != null ? a : (max != null && max < T ? max : T);
    var cur = { y: parts(anchor).y, m: parts(anchor).m };
    var view = 'days';
    var yearBase = cur.y - (cur.y % 12);
    var hover = null;
    var el = document.createElement('div');
    el.className = 'cal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', range ? 'Choose date range' : 'Choose date');

    function inRange(ts) { return (min == null || ts >= min) && (max == null || ts <= max); }
    function plist() { var l = presets(T); if (clr) l.unshift({ k: 'any', l: 'Any time', a: null, b: null }); return l; }
    function activePreset() {
      if (!range) return null;
      if (a == null) return clr ? 'any' : null;
      var e = b == null ? a : b, ps = plist();
      for (var i = 0; i < ps.length; i++) if (ps[i].a === a && ps[i].b === e) return ps[i].k;
      return null;
    }

    function daysView() {
      var first = utc(cur.y, cur.m, 1), off = parts(first).wd, start = first - off * DAY;
      var lo = a, hi = b != null ? b : (range && a != null && hover != null ? hover : a);
      if (lo != null && hi != null && hi < lo) { var s = lo; lo = hi; hi = s; }
      var h = '<div class="cal-w">' + WD.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="cal-g" role="grid">';
      for (var i = 0; i < 42; i++) {
        var ts = start + i * DAY, p = parts(ts), c = ['cal-d'];
        if (p.m !== cur.m) c.push('out');
        if (ts === T) c.push('today');
        var ok = inRange(ts);
        if (range && lo != null && hi != null && ts >= lo && ts <= hi && hi !== lo) {
          c.push('in'); if (ts === lo) c.push('s'); if (ts === hi) c.push('e');
        }
        if (ts === a || (range && b != null && ts === b)) c.push('sel');
        h += '<button type="button" class="' + c.join(' ') + '" data-ts="' + ts + '"' + (ok ? '' : ' disabled') +
          ' aria-label="' + fmt(ts) + '"' + (c.indexOf('sel') > -1 ? ' aria-pressed="true"' : '') + '><i>' + p.d + '</i></button>';
      }
      return h + '</div>';
    }
    function monthsView() {
      var h = '<div class="cal-m">';
      for (var i = 0; i < 12; i++) {
        var first = utc(cur.y, i, 1), last = utc(cur.y, i, daysIn(cur.y, i));
        var dis = (min != null && last < min) || (max != null && first > max);
        var c = 'cal-mb' + (i === parts(T).m && cur.y === parts(T).y ? ' today' : '') + (i === cur.m ? ' sel' : '');
        h += '<button type="button" class="' + c + '" data-m="' + i + '"' + (dis ? ' disabled' : '') + '>' + MS[i] + '</button>';
      }
      return h + '</div>';
    }
    function yearsView() {
      var h = '<div class="cal-m cal-m--y">';
      for (var y = yearBase; y < yearBase + 12; y++) {
        var dis = (min != null && utc(y, 11, 31) < min) || (max != null && utc(y, 0, 1) > max);
        h += '<button type="button" class="cal-mb' + (y === parts(T).y ? ' today' : '') + (y === cur.y ? ' sel' : '') + '" data-y="' + y + '"' + (dis ? ' disabled' : '') + '>' + y + '</button>';
      }
      return h + '</div>';
    }

    function summary() {
      if (a == null) return '<div class="cal-s">' + (clr ? '<b>Any time</b>No date filter' : range ? 'Select start and end date' : 'Select a date') + '</div>';
      if (!range) return '<div class="cal-s"><b>' + fmt(a) + '</b>Selected date</div>';
      if (b == null) return '<div class="cal-s"><b>' + fmt(a) + ' — …</b>Select end date</div>';
      var n = Math.round((b - a) / DAY) + 1;
      return '<div class="cal-s"><b>' + fmtRange(a, b) + '</b>' + n + (n === 1 ? ' day' : ' days') + '</div>';
    }

    function render() {
      var title, prevOff = false, nextOff = false, titleAttrs;
      if (view === 'days') {
        title = MN[cur.m] + ' ' + cur.y;
        prevOff = min != null && utc(cur.y, cur.m, 1) <= min;
        nextOff = max != null && utc(cur.y, cur.m, daysIn(cur.y, cur.m)) >= max;
      } else if (view === 'months') {
        title = String(cur.y);
        prevOff = min != null && utc(cur.y, 0, 1) <= min;
        nextOff = max != null && utc(cur.y, 11, 31) >= max;
      } else {
        title = yearBase + ' – ' + (yearBase + 11);
      }
      var body = view === 'days' ? daysView() : view === 'months' ? monthsView() : yearsView();
      var pres = '';
      if (range) {
        var act = activePreset();
        pres = '<div class="cal-presets"><div class="cal-pl">Quick select</div>' + plist().map(function (p) {
          return '<button type="button" class="cal-pb' + (act === p.k ? ' on' : '') + '" data-p="' + p.k + '">' + p.l + '</button>';
        }).join('') + '</div>';
      }
      var canApply = a != null || clr;
      el.innerHTML = pres + '<div class="cal-main"><div class="cal-h">' +
        '<button type="button" class="cal-t" data-act="title" aria-expanded="' + (view !== 'days') + '" aria-label="Choose month and year">' + title + CH + '</button>' +
        '<button type="button" class="cal-n" data-act="prev" aria-label="Previous"' + (prevOff ? ' disabled' : '') + '>' + PREV + '</button>' +
        '<button type="button" class="cal-n" data-act="next" aria-label="Next"' + (nextOff ? ' disabled' : '') + '>' + NEXT + '</button></div>' +
        body +
        '<div class="cal-f">' + summary() +
        (opts.onCancel || opts.onApply ? '<button type="button" class="mb mb-s mb--sm" data-act="cancel">Cancel</button><button type="button" class="mb mb-p mb--sm' + (canApply ? '' : ' dis') + '" data-act="apply">Apply</button>' : '') +
        '</div>' + (range ? '<div class="cal-tz">Dates in Gulf Standard Time (UTC+4)</div>' : '') + '</div>';
    }

    function shift(n) {
      if (view === 'days') { cur.m += n; if (cur.m < 0) { cur.m = 11; cur.y--; } if (cur.m > 11) { cur.m = 0; cur.y++; } }
      else if (view === 'months') cur.y += n;
      else yearBase += 12 * n;
    }
    function pick(ts) {
      if (!inRange(ts)) return;
      if (!range) { a = ts; }
      else if (a == null || b != null) { a = ts; b = null; }
      else { if (ts < a) { b = a; a = ts; } else b = ts; }
      hover = null;
      var p = parts(ts); if (p.m !== cur.m || p.y !== cur.y) { cur.m = p.m; cur.y = p.y; }
      render();
      if (!range && !opts.onApply) fire('change');
    }
    function value() { return range ? { start: a, end: b == null ? a : b } : { date: a }; }
    function fire(t) { el.dispatchEvent(new CustomEvent('cal:' + t, { detail: value(), bubbles: true })); }

    el.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t || !el.contains(t)) return;
      if (t.dataset.ts) return pick(+t.dataset.ts);
      if (t.dataset.m != null) { cur.m = +t.dataset.m; view = 'days'; return render(); }
      if (t.dataset.y != null) { cur.y = +t.dataset.y; view = 'months'; return render(); }
      if (t.dataset.p) {
        var p = plist().filter(function (x) { return x.k === t.dataset.p; })[0];
        if (p.a == null) { a = null; b = null; return render(); }
        a = Math.max(p.a, min == null ? p.a : min); b = Math.min(p.b, max == null ? p.b : max);
        if (b < a) b = a;
        var pp = parts(b); cur.y = pp.y; cur.m = pp.m; view = 'days'; return render();
      }
      var act = t.dataset.act;
      if (act === 'prev') { shift(-1); render(); }
      else if (act === 'next') { shift(1); render(); }
      else if (act === 'title') { view = view === 'days' ? 'months' : view === 'months' ? 'years' : 'days'; yearBase = cur.y - (cur.y % 12); render(); }
      else if (act === 'cancel') { opts.onCancel && opts.onCancel(); }
      else if (act === 'apply') { if (a != null || clr) { if (range && b == null) b = a; opts.onApply && opts.onApply(value()); fire('apply'); } }
    });
    if (range) el.addEventListener('mouseover', function (e) {
      var t = e.target.closest('.cal-d'); if (!t || a == null || b != null) return;
      var ts = +t.dataset.ts; if (ts !== hover) { hover = ts; var f = document.activeElement; render(); if (f && f.dataset && f.dataset.ts) { var n = el.querySelector('[data-ts="' + f.dataset.ts + '"]'); n && n.focus(); } }
    });
    el.addEventListener('keydown', function (e) {
      var t = e.target.closest && e.target.closest('.cal-d'); if (!t) return;
      var d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!d) return;
      e.preventDefault();
      var ts = +t.dataset.ts + d * DAY, p = parts(ts);
      if (p.m !== cur.m || p.y !== cur.y) { cur.m = p.m; cur.y = p.y; render(); }
      var n = el.querySelector('[data-ts="' + ts + '"]'); n && !n.disabled && n.focus();
    });
    el.getValue = value;
    render();
    return el;
  }

  /* Привязка к полю .dfield: <div class="dfield"><input class="ic-in" readonly><button class="dfield-b">…</button></div>
     opts.float = true — поповер рисуется поверх всего (position:fixed), нужен внутри диалогов с overflow:auto. */
  function attach(field, opts) {
    opts = opts || {};
    var input = field.querySelector('input'), btn = field.querySelector('.dfield-b'), pop = null;
    var range = opts.mode === 'range';
    var st = { start: opts.start != null ? opts.start : null, end: opts.end != null ? opts.end : null };
    function show() { input.value = range ? fmtRange(st.start, st.end) : fmt(st.start); }
    if (st.start != null) show();
    function place() {
      if (!pop) return;
      if (!opts.float) { pop.classList.remove('r'); var r = pop.getBoundingClientRect(); if (r.right > window.innerWidth - 12) pop.classList.add('r'); return; }
      var fr = field.getBoundingClientRect(), pr = pop.getBoundingClientRect();
      var left = Math.min(Math.max(8, fr.left), window.innerWidth - pr.width - 8);
      var top = fr.bottom + 8;
      if (top + pr.height > window.innerHeight - 8 && fr.top - 8 - pr.height > 8) top = fr.top - 8 - pr.height;
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
    }
    function close(ret) {
      if (!pop) return;
      pop.remove(); pop = null; field.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', esc, true);
      window.removeEventListener('resize', place); document.removeEventListener('scroll', place, true);
      if (ret) btn.focus();
    }
    function outside(e) { if (!field.contains(e.target) && !(pop && pop.contains(e.target))) close(); }
    function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(true); } }
    function open() {
      if (pop) return close();
      var cal = create({
        mode: opts.mode, min: opts.min, max: opts.max, today: opts.today, clearable: opts.clearable,
        value: range ? { start: st.start, end: st.end } : { date: st.start },
        onCancel: function () { close(true); },
        onApply: function (v) {
          st.start = range ? v.start : v.date; st.end = range ? v.end : null; show(); close(true);
          opts.onApply && opts.onApply(v);
        }
      });
      pop = document.createElement('div'); pop.className = 'cal-pop'; pop.appendChild(cal);
      if (opts.float) {
        pop.style.position = 'fixed'; pop.style.zIndex = 400;
        (field.closest('.app') || document.body).appendChild(pop);
      } else field.appendChild(pop);
      field.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
      place();
      document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', esc, true);
      window.addEventListener('resize', place); document.addEventListener('scroll', place, true);
    }
    btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function (e) { e.preventDefault(); open(); });
    input.addEventListener('click', open);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); open(); } });
    return { open: open, close: close };
  }

  function parseISO(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? utc(+m[1], +m[2] - 1, +m[3]) : null; }

  root.LedgerCal = { create: create, attach: attach, parseISO: parseISO, fmt: fmt, fmtRange: fmtRange, today: today, icon: ICON, DAY: DAY };
})(window);
