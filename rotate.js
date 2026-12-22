// Trusted Home Pros – fair rotation of Featured Pros within a trade,
// and a homepage showcase drawn from every Featured Pro.
// On every normal page load, Featured Pros are freshly shuffled (Fisher-Yates),
// so each visit shows a fresh group/order. Passing a fixed day (number or Date)
// keeps the older deterministic daily rotation, used only for previews/tests.
(function (g) {
  function nyDayIndex(now) {
    if (typeof now === 'number' && isFinite(now)) return Math.floor(now);
    var s = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now || new Date());
    var p = s.split('-').map(Number);
    return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 864e5);
  }
  // True only when a fixed day/date was explicitly supplied (deterministic mode).
  function isFixedNow(now) {
    if (typeof now === 'number') return isFinite(now);
    return (typeof Date !== 'undefined' && now instanceof Date) ||
      Object.prototype.toString.call(now) === '[object Date]';
  }
  // Fisher-Yates shuffle; returns a new array.
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // Cyclic shift: day d starts at position d mod n of the default order.
  function rotate(arr, now) {
    var n = arr.length; if (n < 2) return arr.slice();
    var k = ((nyDayIndex(now) % n) + n) % n;
    return arr.slice(k).concat(arr.slice(0, k));
  }
  // Reorder featured items in a list (objects with .featured); free items keep order, stay below.
  // Live loads (no fixed now): featured items are freshly shuffled on every page load.
  function rotateList(list, now) {
    var f = list.filter(function (l) { return l.featured; });
    var r = list.filter(function (l) { return !l.featured; });
    return (isFixedNow(now) ? rotate(f, now) : shuffle(f)).concat(r);
  }
  // Reorder featured card elements inside a static container (data-featured="true").
  // Live loads (no fixed now): featured cards are freshly shuffled on every page load.
  function rotateDom(container, now) {
    if (!container) return;
    var f = Array.prototype.filter.call(container.children, function (el) { return el.dataset.featured === 'true'; });
    if (f.length < 2) return;
    var first = f[0], order = isFixedNow(now) ? rotate(f, now) : shuffle(f);
    var anchor = document.createComment('rot');
    container.insertBefore(anchor, first);
    order.forEach(function (el) { container.insertBefore(el, anchor); });
    container.removeChild(anchor);
  }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = b; b = a % b; a = t; }
    return a || 1;
  }

  // Prefer 8 (2×4 on desktop), then 6, then 9, when it divides evenly.
  function showcasePageSize(n) {
    if (n <= 0) return 0;
    var prefs = [8, 6, 9];
    for (var i = 0; i < prefs.length; i++) {
      if (n >= prefs[i] && n % prefs[i] === 0) return prefs[i];
    }
    return n >= 8 ? 8 : n;
  }

  function itemTrades(item) {
    if (!item) return [];
    if (item.categories && item.categories.length) return item.categories.slice();
    if (item.category) return [item.category];
    if (item.dataset && item.dataset.contractorCategory) {
      return item.dataset.contractorCategory.split('|').filter(Boolean);
    }
    return [];
  }

  function tradeClash(a, b) {
    var ta = itemTrades(a), tb = itemTrades(b);
    for (var i = 0; i < ta.length; i++) {
      if (tb.indexOf(ta[i]) !== -1) return true;
    }
    return false;
  }

  function groupClash(group, item) {
    for (var i = 0; i < group.length; i++) {
      if (tradeClash(group[i], item)) return true;
    }
    return false;
  }

  // Permute items so each day's window of k has at most one company per trade
  // when possible, without changing how often anyone appears.
  function arrangeShowcase(items, k) {
    var n = items.length;
    var order = items.slice();
    if (n < 2 || k < 1) return order;
    if (n % k === 0) {
      var bins = packBins(order, k);
      var out = [];
      for (var i = 0; i < bins.length; i++) out = out.concat(bins[i]);
      return out;
    }
    return spreadTrades(order, k);
  }

  function packBins(items, k) {
    var n = items.length, c = n / k, i;
    var bins = [];
    for (i = 0; i < c; i++) bins.push([]);
    var leftover = [];
    items.forEach(function (item) {
      var placed = false;
      for (var b = 0; b < c; b++) {
        if (bins[b].length < k && !groupClash(bins[b], item)) {
          bins[b].push(item);
          placed = true;
          break;
        }
      }
      if (!placed) leftover.push(item);
    });
    leftover.forEach(function (item) {
      var best = 0;
      for (var b = 0; b < c; b++) {
        if (bins[b].length < k) { best = b; break; }
        if (bins[b].length < bins[best].length) best = b;
      }
      bins[best].push(item);
    });
    return bins;
  }

  // Keep same-trade companies at least k apart on a circle, so wrapping windows clash less.
  function spreadTrades(items, k) {
    var n = items.length;
    var slots = new Array(n);
    var placed = 0;
    function canPlace(pos, item) {
      for (var i = 1; i < k; i++) {
        var left = slots[(pos - i + n) % n];
        var right = slots[(pos + i) % n];
        if (left && tradeClash(left, item)) return false;
        if (right && tradeClash(right, item)) return false;
      }
      return true;
    }
    items.forEach(function (item) {
      var start = 0;
      while (start < n && slots[start]) start++;
      var pos = start;
      var found = false;
      if (start < n) {
        for (var step = 0; step < n; step++) {
          var p = (start + step) % n;
          if (!slots[p] && canPlace(p, item)) { pos = p; found = true; break; }
        }
        if (!found) {
          for (var q = 0; q < n; q++) { if (!slots[q]) { pos = q; break; } }
        }
        slots[pos] = item;
        placed++;
      }
    });
    return slots.filter(Boolean);
  }

  function showcaseMeta(n, k) {
    if (!n) return { size: 0, cycle: 0, perCompany: 0 };
    k = k || showcasePageSize(n);
    k = Math.min(k, n);
    var g = gcd(k, n);
    return { size: k, cycle: n / g, perCompany: k / g };
  }

  // Live loads (no fixed now): shuffle all items, take k preferring distinct
  // trades (a same-trade company is only added when no other trade is left),
  // then return the chosen k in a fresh shuffled order.
  function randomShowcase(items, k) {
    var shuffled = shuffle(items);
    var picked = [], skipped = [];
    for (var i = 0; i < shuffled.length && picked.length < k; i++) {
      if (!groupClash(picked, shuffled[i])) picked.push(shuffled[i]);
      else skipped.push(shuffled[i]);
    }
    for (var j = 0; j < skipped.length && picked.length < k; j++) picked.push(skipped[j]);
    return shuffle(picked);
  }

  // Day d shows k companies starting at (d * k) mod n on the arranged order.
  // When n is divisible by k, that is a simple block rotation of cycle n/k.
  // With no fixed "now" (normal page load), returns a fresh random group instead.
  function showcaseSlice(items, now, k) {
    var n = items.length;
    if (!n) return [];
    k = k || showcasePageSize(n);
    k = Math.min(k, n);
    if (!isFixedNow(now)) return randomShowcase(items, k);
    var order = arrangeShowcase(items, k);
    var start = ((nyDayIndex(now) * k) % n + n) % n;
    var out = [];
    for (var i = 0; i < k; i++) out.push(order[(start + i) % n]);
    return out;
  }

  var api = {
    nyDayIndex: nyDayIndex,
    rotate: rotate,
    rotateList: rotateList,
    rotateDom: rotateDom,
    gcd: gcd,
    showcasePageSize: showcasePageSize,
    showcaseMeta: showcaseMeta,
    arrangeShowcase: arrangeShowcase,
    showcaseSlice: showcaseSlice,
    itemTrades: itemTrades,
    shuffle: shuffle
  };
  g.THPRotate = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
