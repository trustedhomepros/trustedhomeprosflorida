/* Trusted Home Pros — City Switcher dropdown & subtle city preference hint (never auto-redirects bots or users) */
(function(){
  /* Remember the latest explicit city visit so shared pages (Our Standards, Terms, etc.)
     show the same city in every tab. City pages record their own city; shared pages are handled
     by thp-shared-city.js. The area switcher records the chosen city when clicked. */
  var SHARED = ['our-standards.html', 'terms.html', 'hurricane-prep-checklist.html', 'specials.html',
    'privacy.html', 'add-to-home-screen.html', 'submit-special.html', 'submit-special-thanks.html',
    'report-thanks.html', 'thanks.html'];
  function cityOfThisPage(){
    var p = location.pathname;
    var parts = p.split('/');
    if (parts.length === 2 && SHARED.indexOf(parts[1]) !== -1) return '';
    if (p === '/ocala' || p.indexOf('/ocala/') === 0) return 'ocala';
    if (p === '/' || p === '/index.html') return 'villages';
    if (p.indexOf('/guides/') === 0) return '';
    if (/-the-villages-fl\/?$/.test(p)) return 'villages';
    if (parts.length === 2 && /^(get-listed|apply|report|new-to-the-villages-home-guide)\.html$/.test(parts[1])) return 'villages';
    return '';
  }
  function remember(city){
    if (city !== 'ocala' && city !== 'villages') return;
    try { localStorage.setItem('thp_last_city', city); } catch(_){}
    try { sessionStorage.setItem('thp_shared_city', city); } catch(_){}
  }
  function rememberThisPage(){ remember(cityOfThisPage()); }
  rememberThisPage();
  window.addEventListener('pageshow', function(e){ if (e.persisted) rememberThisPage(); });
  function init(){
    var wrap = document.querySelector('.thp-loc-wrap');
    if (!wrap) return;
    var btn = wrap.querySelector('.thp-loc-pill');
    var pop = wrap.querySelector('.thp-loc-pop');
    if (!btn || !pop) return;
    function placePop(){
      pop.classList.remove('thp-loc-align-right');
      pop.style.left = '0px';
      pop.style.right = 'auto';
      pop.style.maxWidth = '';
      var vw = document.documentElement.clientWidth || window.innerWidth;
      pop.style.maxWidth = Math.max(180, vw - 16) + 'px';
      var wrapRect = wrap.getBoundingClientRect();
      var btnRect = btn.getBoundingClientRect();
      var r = pop.getBoundingClientRect();
      var width = r.width;
      var desired = btnRect.left;
      if (desired + width > vw - 8) desired = vw - 8 - width;
      if (desired < 8) desired = 8;
      pop.style.left = Math.round(desired - wrapRect.left) + 'px';
      pop.style.right = 'auto';
      var after = pop.getBoundingClientRect();
      var arrow = Math.round(btnRect.left + btnRect.width / 2 - after.left - 6);
      arrow = Math.max(16, Math.min(arrow, Math.round(after.width - 28)));
      pop.style.setProperty('--thp-loc-arrow', arrow + 'px');
      pop.classList.add('thp-loc-placed');
    }
    function setOpen(open){
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      pop.classList.toggle('open', open);
      if (open) placePop();
    }
    btn.addEventListener('click', function(e){
      e.preventDefault();
      e.stopPropagation();
      setOpen(!pop.classList.contains('open'));
    });
    document.addEventListener('click', function(e){
      if (!wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function(e){
      if (e.key === 'Escape') setOpen(false);
    });
    window.addEventListener('resize', function(){ if (pop.classList.contains('open')) placePop(); });
    var opts = pop.querySelectorAll('.thp-loc-opt[data-city]');
    opts.forEach(function(a){
      a.addEventListener('click', function(){
        try { localStorage.setItem('thp_city_pref', a.getAttribute('data-city')); } catch(_){}
        remember(a.getAttribute('data-city'));
      });
    });
    // Subtle non-intrusive hint ONLY if returning human user previously selected the other city
    try {
      var cur = wrap.getAttribute('data-current-city');
      var pref = localStorage.getItem('thp_city_pref');
      var dismissed = sessionStorage.getItem('thp_city_hint_dismissed');
      if (pref && cur && pref !== cur && !dismissed) {
        var nav = document.querySelector('nav');
        if (nav && nav.parentNode) {
          var bar = document.createElement('div');
          bar.className = 'thp-city-hint';
          var targetUrl = pref === 'ocala' ? '/ocala/' : '/';
          var targetName = pref === 'ocala' ? 'Ocala and surrounding areas' : 'The Villages and surrounding areas';
          bar.innerHTML = '<span>Looking for <strong>' + targetName + '</strong>?</span> <a href="' + targetUrl + '">Switch directory</a> <button type="button" aria-label="Dismiss">&times;</button>';
          bar.querySelector('button').addEventListener('click', function(){
            bar.remove();
            try { sessionStorage.setItem('thp_city_hint_dismissed', '1'); } catch(_){}
          });
          nav.parentNode.insertBefore(bar, nav.nextSibling);
        }
      }
    } catch(_){}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* Keyboard accessibility for #mobileMenu across all pages:
     Escape closes, Tab/Shift+Tab stay inside, focus moves in on open and returns on close. */
  (function initMobileMenuA11y() {
    var m = document.getElementById('mobileMenu');
    if (!m || m.dataset.thpMenuA11y) return;
    m.dataset.thpMenuA11y = '1';
    if (!m.getAttribute('role')) m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    if (!m.getAttribute('aria-label')) m.setAttribute('aria-label', 'Site menu');
    var lastTrigger = null;
    var wasOpen = m.classList.contains('open');
    function getFocusable() {
      return Array.prototype.slice.call(
        m.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) { return el.offsetParent !== null; });
    }
    function syncState() {
      var isOpen = m.classList.contains('open');
      if (isOpen && !wasOpen) {
        if (document.activeElement && !m.contains(document.activeElement)) {
          lastTrigger = document.activeElement;
        }
        var items = getFocusable();
        if (items.length) items[0].focus();
      } else if (!isOpen && wasOpen) {
        if (lastTrigger && typeof lastTrigger.focus === 'function' && document.contains(lastTrigger)) {
          lastTrigger.focus();
        }
        lastTrigger = null;
      }
      wasOpen = isOpen;
    }
    if (typeof MutationObserver === 'function') {
      new MutationObserver(syncState).observe(m, { attributes: true, attributeFilter: ['class'] });
    }
    document.addEventListener('keydown', function (e) {
      if (!m.classList.contains('open')) return;
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        if (typeof window.toggleMenu === 'function') {
          window.toggleMenu();
        } else {
          m.classList.remove('open');
          document.querySelectorAll('button[onclick="toggleMenu()"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
        }
        syncState();
        return;
      }
      if (e.key === 'Tab') {
        var items = getFocusable();
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !m.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !m.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    });
  })();
})();

/* Keep in-page anchors just below the sticky header, and at the top when the header scrolls away. */
(function(){
  function headerOffset(){
    var nav = document.querySelector('nav.sticky');
    if (!nav) return 0;
    if (getComputedStyle(nav).position !== 'sticky') return 0;
    return Math.ceil(nav.getBoundingClientRect().height) + 12;
  }
  function applyOffset(){
    document.documentElement.style.setProperty('--thp-anchor-offset', headerOffset() + 'px');
  }
  function hashId(){
    var raw = location.hash.slice(1);
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }
  function alignHash(){
    if (!location.hash || location.hash.length < 2) return;
    var id = hashId();
    var el = document.getElementById(id);
    if (!el) {
      try { el = document.querySelector(location.hash); } catch (e) { el = null; }
    }
    if (el) {
      el.scrollIntoView();
      alignedY = window.scrollY;
    }
  }
  var interacted = false;
  var alignedY = null;
  var layoutSettled = false;
  var memoryDelta = null;
  var memoryCleared = false;
  function noteInteraction(){ interacted = true; }
  window.addEventListener('wheel', noteInteraction, {passive:true});
  window.addEventListener('touchmove', noteInteraction, {passive:true});
  window.addEventListener('pointerdown', noteInteraction, {passive:true});
  window.addEventListener('keydown', noteInteraction);

  function isHome(){
    var p = location.pathname || '';
    return p === '/' || p === '/index.html' || p === '/ocala/' || p === '/ocala/index.html';
  }
  function browseHash(){
    return hashId() === 'findBrowseRow';
  }
  function queryHas(name){
    try { return new URLSearchParams(location.search).has(name); } catch (e) { return false; }
  }
  function resultsShowing(){
    var title = document.getElementById('sectionTitle');
    var grid = document.getElementById('prosGrid');
    if (grid && !grid.hidden && title && !title.hidden) return true;
    var trades = document.getElementById('findTradeLinks');
    if (trades && trades.hidden) return true;
    return false;
  }
  function browseTargetY(){
    var el = document.getElementById('findBrowseRow');
    if (!el) return null;
    var docTop = el.getBoundingClientRect().top + window.scrollY;
    return Math.max(0, Math.round(docTop - headerOffset()));
  }
  function ownRestoration(){
    if (!isHome()) return;
    try {
      if (browseHash()) history.scrollRestoration = 'manual';
      else history.scrollRestoration = 'auto';
    } catch (e) {}
  }
  function rememberBrowsePosition(){
    if (!layoutSettled) return;
    if (!isHome() || !browseHash()) return;
    if (resultsShowing()) {
      memoryDelta = null;
      memoryCleared = true;
      return;
    }
    var target = browseTargetY();
    if (target === null) return;
    memoryDelta = Math.round(window.scrollY - target);
    memoryCleared = false;
  }
  function writeBrowsePosition(){
    if (!isHome() || !browseHash()) return;
    rememberBrowsePosition();
    if (!layoutSettled && !memoryCleared && memoryDelta === null) return;
    var state = history.state;
    var next = {};
    if (state && typeof state === 'object') {
      Object.keys(state).forEach(function(k){ next[k] = state[k]; });
    }
    if (memoryCleared || resultsShowing()) delete next.thpBrowseDelta;
    else if (typeof memoryDelta === 'number') next.thpBrowseDelta = memoryDelta;
    else return;
    try { history.replaceState(next, '', location.href); } catch (e) {}
  }
  function savedBrowseDelta(){
    var state = history.state;
    if (state && typeof state === 'object' && typeof state.thpBrowseDelta === 'number' && isFinite(state.thpBrowseDelta)) {
      return state.thpBrowseDelta;
    }
    return null;
  }
  function restoreBrowsePosition(){
    if (!isHome() || !browseHash()) return false;
    if (queryHas('pro') || queryHas('trade')) return false;
    if (resultsShowing()) return false;
    if (interacted) return false;
    var target = browseTargetY();
    if (target === null) return false;
    var delta = savedBrowseDelta();
    var y = delta === null ? target : Math.max(0, target + delta);
    window.scrollTo(0, y);
    alignedY = window.scrollY;
    return true;
  }

  ownRestoration();

  function initialAlign(){
    applyOffset();
    alignHash();
    ownRestoration();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialAlign);
  else initialAlign();

  window.addEventListener('load', function(){
    applyOffset();
    if (isHome() && browseHash()) {
      if (layoutSettled) restoreBrowsePosition();
      return;
    }
    if (interacted) return;
    if (alignedY !== null && Math.abs(window.scrollY - alignedY) > 2) return;
    alignHash();
  });
  window.addEventListener('resize', function(){ applyOffset(); });
  window.addEventListener('hashchange', function(){
    applyOffset();
    alignHash();
    ownRestoration();
  });
  var nav = document.querySelector('nav.sticky');
  if (nav && window.ResizeObserver) {
    new ResizeObserver(function(){ applyOffset(); }).observe(nav);
  }

  window.addEventListener('scroll', function(){
    rememberBrowsePosition();
  }, {passive:true});
  window.addEventListener('pagehide', writeBrowsePosition);
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#') return;
    writeBrowsePosition();
  }, true);

  function onSettled(){
    layoutSettled = true;
    applyOffset();
    restoreBrowsePosition();
    rememberBrowsePosition();
  }
  if (window.__thpHomeLayoutSettled) onSettled();
  else window.addEventListener('thp-home-layout-settled', onSettled);
})();
