/* Shared pages: keep Ocala visitors in Ocala and show the area switcher state.
   The remembered city lives in localStorage thp_last_city, which city pages and the area
   switcher also update (see thp-city-switcher.js), so the latest explicit city visit or
   switch wins in every tab. */
(function () {
  var KEY = 'thp_last_city';
  var OLD_SESSION_KEY = 'thp_shared_city';
  var TRADE = {
    'house-cleaning-the-villages-fl': 'house-cleaning-maids-ocala-fl',
    'lawn-care-landscaping-the-villages-fl': 'lawn-landscaping-ocala-fl',
    'locksmiths-the-villages-fl': 'locksmith-ocala-fl',
    'pool-service-the-villages-fl': 'pool-service-repair-ocala-fl'
  };

  function isCity(c) { return c === 'ocala' || c === 'villages'; }

  function cityFromPath(pathname) {
    if (!pathname) return '';
    if (pathname === '/ocala' || pathname.indexOf('/ocala/') === 0) return 'ocala';
    if (pathname === '/' || pathname === '/index.html') return 'villages';
    if (pathname.indexOf('/guides/') === 0) return '';
    if (/-the-villages-fl\/?$/.test(pathname)) return 'villages';
    var file = pathname.split('/').pop();
    if (pathname.split('/').length === 2 && /^(get-listed|apply|report|new-to-the-villages-home-guide)\.html$/.test(file)) return 'villages';
    return '';
  }

  function readStored() {
    var v = '';
    try { v = localStorage.getItem(KEY) || ''; } catch (e) {}
    if (isCity(v)) return v;
    try { v = sessionStorage.getItem(OLD_SESSION_KEY) || ''; } catch (e) {}
    return isCity(v) ? v : '';
  }
  function writeStored(city) {
    if (!isCity(city)) return;
    try { localStorage.setItem(KEY, city); } catch (e) {}
    try { sessionStorage.setItem(OLD_SESSION_KEY, city); } catch (e) {}
  }

  function navType() {
    try {
      var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (n && n.type) return n.type;
    } catch (e) {}
    return 'navigate';
  }

  function queryCity() {
    var params = new URLSearchParams(location.search);
    var q = params.get('city');
    if (isCity(q)) return q;
    // The Ocala application form returns to /thanks.html?market=ocala.
    if ((location.pathname || '').split('/').pop() === 'thanks.html') {
      var m = (params.get('market') || '').toLowerCase();
      if (isCity(m)) return m;
    }
    return '';
  }

  function referrerCity() {
    var ref = document.referrer || '';
    if (!ref) return '';
    try {
      var u = new URL(ref);
      if (u.origin !== location.origin) return '';
      return cityFromPath(u.pathname);
    } catch (e) { return ''; }
  }

  // The branded 404 page is served at the missing address itself, so a missing /ocala/ address is an Ocala visit.
  function missingOcalaPath() {
    var p = location.pathname || '';
    if (!(p === '/ocala' || p.indexOf('/ocala/') === 0)) return false;
    return !!document.querySelector('link[rel="canonical"][href$="/404.html"], meta[name="robots"][content="noindex, follow"]') && /Page Not Found/.test(document.title);
  }

  function detectCity(fresh) {
    if (missingOcalaPath()) return 'ocala';
    var q = queryCity();
    var ref = referrerCity();
    if (q && (location.pathname || '').split('/').pop() === 'thanks.html' && (new URLSearchParams(location.search).get('market') || '').toLowerCase() === q) return q;
    if (fresh) {
      if (q) return q;
      if (ref) return ref;
    }
    var stored = readStored();
    if (stored) return stored;
    if (q) return q;
    if (ref) return ref;
    return 'villages';
  }

  function ocalaPath(pathname) {
    var clean = pathname.replace(/\/+$/, '');
    var file = clean.split('/').pop();
    if (pathname === '/' || pathname === '/index.html' || clean === '') return '/ocala/';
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

  // A link whose own label names a city (for example "The Villages Directory") always keeps its own destination.
  function namesCity(a) {
    var label = (a.textContent || '') + ' ' + (a.getAttribute('aria-label') || '') + ' ' + (a.getAttribute('title') || '');
    var imgs = a.querySelectorAll('img[alt]');
    for (var i = 0; i < imgs.length; i++) label += ' ' + imgs[i].getAttribute('alt');
    return /villages|ocala/i.test(label);
  }

  function rememberOriginals() {
    document.querySelectorAll('a[href]').forEach(function (a) {
      if (!a.hasAttribute('data-thp-href0')) a.setAttribute('data-thp-href0', a.getAttribute('href'));
    });
  }


  var OCALA_TRADE_FOOTER = "<p class=\"text-white font-bold mb-3\">Browse trades in Ocala and surrounding areas</p>\n      <div class=\"flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-[#F3EEE3]\">\n        <a href=\"/ocala/ac-repair-hvac-ocala-fl/\" class=\"hover:text-white underline\">AC Repair &amp; HVAC</a>\n        <a href=\"/ocala/appliance-repair-ocala-fl/\" class=\"hover:text-white underline\">Appliance Repair</a>\n        <a href=\"/ocala/blinds-shades-shutters-ocala-fl/\" class=\"hover:text-white underline\">Blinds, Shades &amp; Shutters</a>\n        <a href=\"/ocala/cabinets-countertops-ocala-fl/\" class=\"hover:text-white underline\">Cabinets &amp; Countertops</a>\n        <a href=\"/ocala/carpet-tile-grout-cleaning-ocala-fl/\" class=\"hover:text-white underline\">Carpet, Tile &amp; Grout Cleaning</a>\n        <a href=\"/ocala/dryer-vent-air-duct-cleaning-ocala-fl/\" class=\"hover:text-white underline\">Dryer Vent &amp; Air Duct Cleaning</a>\n        <a href=\"/ocala/drywall-popcorn-ceiling-ocala-fl/\" class=\"hover:text-white underline\">Drywall &amp; Popcorn Ceiling Removal</a>\n        <a href=\"/ocala/electricians-ocala-fl/\" class=\"hover:text-white underline\">Electrical</a>\n        <a href=\"/ocala/fencing-ocala-fl/\" class=\"hover:text-white underline\">Fencing</a>\n        <a href=\"/ocala/flooring-ocala-fl/\" class=\"hover:text-white underline\">Flooring</a>\n        <a href=\"/ocala/garage-doors-ocala-fl/\" class=\"hover:text-white underline\">Garage Doors</a>\n        <a href=\"/ocala/garage-floor-epoxy-ocala-fl/\" class=\"hover:text-white underline\">Garage Floor Coatings (Epoxy)</a>\n        <a href=\"/ocala/generators-ocala-fl/\" class=\"hover:text-white underline\">Generator Installation</a>\n        <a href=\"/ocala/glass-mirrors-shower-doors-ocala-fl/\" class=\"hover:text-white underline\">Glass, Mirrors &amp; Shower Doors</a>\n        <a href=\"/ocala/golf-cart-repair-ocala-fl/\" class=\"hover:text-white underline\">Golf Cart Repair &amp; Service</a>\n        <a href=\"/ocala/gutters-ocala-fl/\" class=\"hover:text-white underline\">Gutters</a>\n        <a href=\"/ocala/handyman-ocala-fl/\" class=\"hover:text-white underline\">Handyman Services</a>\n        <a href=\"/ocala/home-inspectors-ocala-fl/\" class=\"hover:text-white underline\">Home Inspection</a>\n        <a href=\"/ocala/home-security-cameras-ocala-fl/\" class=\"hover:text-white underline\">Home Security &amp; Cameras</a>\n        <a href=\"/ocala/house-cleaning-maids-ocala-fl/\" class=\"hover:text-white underline\">House Cleaning &amp; Maids</a>\n        <a href=\"/ocala/insulation-ocala-fl/\" class=\"hover:text-white underline\">Insulation</a>\n        <a href=\"/ocala/irrigation-sprinkler-repair-ocala-fl/\" class=\"hover:text-white underline\">Irrigation &amp; Sprinkler Repair</a>\n        <a href=\"/ocala/junk-removal-ocala-fl/\" class=\"hover:text-white underline\">Junk Removal</a>\n        <a href=\"/ocala/kitchen-bath-remodeling-ocala-fl/\" class=\"hover:text-white underline\">Kitchen &amp; Bath Remodeling</a>\n        <a href=\"/ocala/lawn-landscaping-ocala-fl/\" class=\"hover:text-white underline\">Lawn &amp; Landscaping</a>\n        <a href=\"/ocala/locksmith-ocala-fl/\" class=\"hover:text-white underline\">Locksmith</a>\n        <a href=\"/ocala/mobility-bath-safety-ocala-fl/\" class=\"hover:text-white underline\">Mobility &amp; Bath Safety</a>\n        <a href=\"/ocala/movers-ocala-fl/\" class=\"hover:text-white underline\">Movers</a>\n        <a href=\"/ocala/painters-ocala-fl/\" class=\"hover:text-white underline\">Painting</a>\n        <a href=\"/ocala/pavers-concrete-ocala-fl/\" class=\"hover:text-white underline\">Pavers, Concrete &amp; Paver Sealing</a>\n        <a href=\"/ocala/pest-control-ocala-fl/\" class=\"hover:text-white underline\">Pest Control</a>\n        <a href=\"/ocala/plumbers-ocala-fl/\" class=\"hover:text-white underline\">Plumbing</a>\n        <a href=\"/ocala/pool-builders-ocala-fl/\" class=\"hover:text-white underline\">Pool Builders</a>\n        <a href=\"/ocala/pool-service-repair-ocala-fl/\" class=\"hover:text-white underline\">Pool Service &amp; Repair</a>\n        <a href=\"/ocala/pressure-washing-ocala-fl/\" class=\"hover:text-white underline\">Pressure Washing &amp; Soft Washing</a>\n        <a href=\"/ocala/roofers-ocala-fl/\" class=\"hover:text-white underline\">Roofing</a>\n        <a href=\"/ocala/screen-enclosures-lanai-ocala-fl/\" class=\"hover:text-white underline\">Screen Enclosures &amp; Lanai</a>\n        <a href=\"/ocala/septic-services-ocala-fl/\" class=\"hover:text-white underline\">Septic Services</a>\n        <a href=\"/ocala/solar-installation-ocala-fl/\" class=\"hover:text-white underline\">Solar Installation</a>\n        <a href=\"/ocala/tech-help-tv-mounting-ocala-fl/\" class=\"hover:text-white underline\">Tech Help &amp; TV Mounting</a>\n        <a href=\"/ocala/tree-service-ocala-fl/\" class=\"hover:text-white underline\">Tree Service</a>\n        <a href=\"/ocala/water-treatment-softeners-ocala-fl/\" class=\"hover:text-white underline\">Water Treatment &amp; Softeners</a>\n        <a href=\"/ocala/well-pump-service-ocala-fl/\" class=\"hover:text-white underline\">Well &amp; Pump Service</a>\n        <a href=\"/ocala/window-cleaning-ocala-fl/\" class=\"hover:text-white underline\">Window Cleaning</a>\n        <a href=\"/ocala/window-tinting-ocala-fl/\" class=\"hover:text-white underline\">Window Tinting</a>\n      </div>";
  var villagesTradeFooter = null;

  function tradeFooterBox() {
    var heading = null;
    document.querySelectorAll('footer p').forEach(function (p) {
      var text = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (text === 'Browse trades in The Villages and surrounding areas' || text === 'Browse trades in Ocala and surrounding areas') heading = p;
    });
    return heading ? heading.parentElement : null;
  }

  function captureTradeFooter() {
    if (villagesTradeFooter !== null) return;
    var box = tradeFooterBox();
    if (!box) return;
    var heading = box.querySelector('p');
    var text = heading ? (heading.textContent || '').replace(/\s+/g, ' ').trim() : '';
    if (text !== 'Browse trades in The Villages and surrounding areas') return;
    villagesTradeFooter = box.innerHTML;
  }

  function syncTradeFooter(city) {
    captureTradeFooter();
    var box = tradeFooterBox();
    if (!box || villagesTradeFooter === null) return;
    if (city === 'ocala') box.innerHTML = OCALA_TRADE_FOOTER;
    else box.innerHTML = villagesTradeFooter;
  }

  function applyCity(city) {
    writeStored(city);
    rememberOriginals();
    var wrap = document.querySelector('.thp-loc-wrap');
    if (wrap) {
      wrap.setAttribute('data-current-city', city);
      var label = wrap.querySelector('.thp-loc-pill span');
      if (label) label.textContent = city === 'ocala' ? 'Ocala' : 'The Villages';
      wrap.querySelectorAll('.thp-loc-opt').forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('data-city') === city);
      });
    }
    document.querySelectorAll('a[data-thp-href0]').forEach(function (a) {
      var orig = a.getAttribute('data-thp-href0');
      if (city !== 'ocala') { a.setAttribute('href', orig); return; }
      if (!orig || orig.charAt(0) === '#' || orig.indexOf('mailto:') === 0 || orig.indexOf('tel:') === 0) return;
      var url;
      try { url = new URL(orig, location.href); } catch (e) { return; }
      // Guide pages use absolute https://trustedhomeprosflorida.com links; treat those as internal too.
      if (url.origin !== location.origin && !/^(www\.)?trustedhomeprosflorida\.com$/.test(url.hostname)) return;
      // Badge links point at a specific listing (?pro=...) and must keep their own destination.
      if (url.searchParams.has('pro')) return;
      if (a.closest('.thp-loc-pop')) return;
      if (namesCity(a)) return;
      var next = ocalaPath(url.pathname);
      if (!next) return;
      a.setAttribute('href', next + url.search + url.hash);
    });
    document.querySelectorAll('footer a[href*="new-to-the-villages-home-guide"]').forEach(function (a) {
      if ((a.textContent || '').replace(/\s+/g, ' ').trim() !== 'New to The Villages Guide') return;
      a.hidden = city === 'ocala';
    });
    document.querySelectorAll('[data-thp-back]').forEach(function (a) {
      if (!a.hasAttribute('data-thp-back0')) a.setAttribute('data-thp-back0', a.getAttribute('data-thp-href0') || a.getAttribute('href'));
      a.setAttribute('href', city === 'ocala' ? '/ocala/' : a.getAttribute('data-thp-back0'));
    });
    syncTradeFooter(city);
  }

  var current = '';
  function init(fresh) {
    captureTradeFooter();
    current = detectCity(fresh);
    applyCity(current);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(navType() === 'navigate'); });
  else init(navType() === 'navigate');

  // Back/forward (including bfcache) and bfcache restores: show the latest remembered city.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted && navType() !== 'back_forward') return;
    var stored = readStored();
    if (stored && stored !== current) { current = stored; applyCity(stored); }
    else if (stored) { current = stored; applyCity(stored); }
  });
})();
