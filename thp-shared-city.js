/* Shared pages: keep Ocala visitors in Ocala and show the area switcher state. */
(function () {
  var KEY = 'thp_shared_city';
  var TRADE = {
    'house-cleaning-the-villages-fl': 'house-cleaning-maids-ocala-fl',
    'lawn-care-landscaping-the-villages-fl': 'lawn-landscaping-ocala-fl',
    'locksmiths-the-villages-fl': 'locksmith-ocala-fl',
    'pool-service-the-villages-fl': 'pool-service-repair-ocala-fl'
  };

  function pathOf(url) {
    try { return new URL(url, location.href).pathname; } catch (e) { return ''; }
  }

  function cityFromPath(pathname) {
    if (!pathname) return '';
    if (pathname === '/ocala' || pathname.indexOf('/ocala/') === 0) return 'ocala';
    if (pathname === '/' || pathname === '/index.html') return 'villages';
    if (/-the-villages-fl\/?$/.test(pathname)) return 'villages';
    return '';
  }

  function readStored() {
    try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; }
  }
  function writeStored(city) {
    try { if (city) sessionStorage.setItem(KEY, city); } catch (e) {}
  }

  function detectCity() {
    var params = new URLSearchParams(location.search);
    var q = params.get('city');
    if (q === 'ocala' || q === 'villages') return q;
    var ref = document.referrer || '';
    if (ref) {
      try {
        var u = new URL(ref);
        if (u.origin === location.origin) {
          var fromRef = cityFromPath(u.pathname);
          if (fromRef) return fromRef;
        }
      } catch (e) {}
    }
    var stored = readStored();
    if (stored === 'ocala' || stored === 'villages') return stored;
    return 'villages';
  }

  function ocalaPath(pathname) {
    var clean = pathname.replace(/\/+$/, '');
    var file = clean.split('/').pop();
    if (clean === '' || clean === '/index.html' || file === 'index.html' && clean === '/index.html') return '/ocala/';
    if (pathname === '/' || pathname === '/index.html') return '/ocala/';
    if (file === 'apply.html') return '/ocala/apply.html';
    if (file === 'report.html') return '/ocala/report.html';
    if (file === 'get-listed.html') return '/ocala/get-listed.html';
    var m = /\/?([a-z0-9-]+-the-villages-fl)\/?$/.exec(pathname);
    if (m) {
      var slug = m[1];
      var mapped = TRADE[slug] || slug.replace(/-the-villages-fl$/, '-ocala-fl');
      return '/ocala/' + mapped + '/';
    }
    return '';
  }

  function applyCity(city) {
    writeStored(city);
    var wrap = document.querySelector('.thp-loc-wrap');
    if (wrap) {
      wrap.setAttribute('data-current-city', city);
      var label = wrap.querySelector('.thp-loc-pill span');
      if (label) label.textContent = city === 'ocala' ? 'Ocala' : 'The Villages';
      wrap.querySelectorAll('.thp-loc-opt').forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('data-city') === city);
      });
    }
    if (city !== 'ocala') return;
    document.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || href.indexOf('mailto:') === 0 || href.indexOf('tel:') === 0) return;
      var url;
      try { url = new URL(href, location.href); } catch (e) { return; }
      if (url.origin !== location.origin) return;
      if (a.closest('.thp-loc-pop')) return;
      var next = ocalaPath(url.pathname);
      if (!next) return;
      a.setAttribute('href', next + url.search + url.hash);
    });
    document.querySelectorAll('[data-thp-back]').forEach(function (a) {
      a.setAttribute('href', '/ocala/');
    });
  }

  function init() {
    applyCity(detectCity());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
