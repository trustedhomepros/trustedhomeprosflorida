// Load GA4, the Meta pixel, and tawk.to after first interaction or after the
// page has loaded and gone idle. A local gtag stub queues events so clicks
// that happen first are still sent once the real script arrives.
(function () {
  'use strict';

  var GA_ID = 'G-3J7H8NM7SC';
  var TAWK_SRC = 'https://embed.tawk.to/6b11f65ae2258aa1a4458d1d/1k8v2kk1s';

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);

  window.Tawk_API = window.Tawk_API || {};
  window.Tawk_LoadStart = window.Tawk_LoadStart || new Date();
  var api = window.Tawk_API;
  var prevStart = api.onChatStarted;
  api.onChatStarted = function () {
    if (typeof prevStart === 'function') prevStart.apply(this, arguments);
    if (typeof gtag === 'function') gtag('event', 'chat_started');
  };
  var prevOff = api.onOfflineSubmit;
  api.onOfflineSubmit = function () {
    if (typeof prevOff === 'function') prevOff.apply(this, arguments);
    if (typeof gtag === 'function') gtag('event', 'chat_offline_message');
  };

  // On every screen size, hide tawk.to's automatic greeting preview and its suggested
  // replies so they cannot cover cards or buttons (phones Dec 25, iPad and desktop Dec 26, 2026).
  // The corner chat button stays visible and still opens the chat.
  (function hideMobileChatGreeting(){
    if (window.__thpHideChatGreeting) return;
    window.__thpHideChatGreeting = true;
    function hideGreetingFrames(){
      var frames = document.querySelectorAll('iframe[title="Chat widget"]');
      for (var i = 0; i < frames.length; i++) {
        var f = frames[i];
        var st = f.getAttribute('style') || '';
        if (st.indexOf('bottom: 90px') === 0 && getComputedStyle(f).display !== 'none') {
          f.style.setProperty('display', 'none', 'important');
          f.style.setProperty('visibility', 'hidden', 'important');
          f.style.setProperty('pointer-events', 'none', 'important');
          f.setAttribute('data-thp-greeting-hidden', '1');
        }
      }
    }
    hideGreetingFrames();
    var obs = new MutationObserver(hideGreetingFrames);
    obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    window.addEventListener('resize', hideGreetingFrames);
  })();
  // On every screen size, keep the floating chat button from covering page content (Dec 26, 2026).
  // The button hides while the page is scrolling and whenever it would sit on top of
  // text, links, buttons, images, or form fields. Chat stays reachable from a
  // "Chat with us" button in the menu and the footer, and the floating button
  // comes back as soon as it has clear space. Cards keep their normal layout.
  (function phoneChatClearance(){
    if (window.__thpPhoneChatClearance) return;
    window.__thpPhoneChatClearance = true;
    var phoneQuery = window.matchMedia('(max-width: 1024px)');
    var scrolling = false;
    var scrollTimer = null;
    var pending = false;
    var chatOpen = false;

    function isLauncher(f){
      var st = f.getAttribute('style') || '';
      if (st.indexOf('bottom: 90px') === 0) return false;
      var r = f.getBoundingClientRect();
      return r.width > 30 && r.width < 90 && r.height > 30 && r.height < 90;
    }
    function launchers(){
      return Array.prototype.filter.call(document.querySelectorAll('iframe[title="Chat widget"]'), isLauncher);
    }
    // tawk.to's "We Are Here!" attention bubble is a separate 124x95 frame beside the launcher.
    function attentionBubbles(){
      return Array.prototype.filter.call(document.querySelectorAll('iframe[title="Chat widget"]'), function (f) {
        var st = f.getAttribute('style') || '';
        return st.indexOf('transform-origin: 0px center') !== -1 || st.indexOf('transform-origin:0px center') !== -1;
      });
    }
    function chatWindowOpen(){
      if (chatOpen) return true;
      var frames = document.querySelectorAll('iframe[title="Chat widget"]');
      for (var i = 0; i < frames.length; i++) {
        var f = frames[i];
        var st = f.getAttribute('style') || '';
        if (st.indexOf('bottom: 90px') === 0) continue;
        var r = f.getBoundingClientRect();
        if (getComputedStyle(f).display !== 'none' && r.width > 200 && r.height > 200) return true;
      }
      return false;
    }
    function visible(el){
      var cs = getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity || '1') > 0.05;
    }
    function hits(a, b){
      return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    }
    function inViewport(r){
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
    }
    function coversContent(L){
      var menu = document.getElementById('mobileMenu');
      if (menu && menu.classList.contains('open')) return true;
      var zone = { left: L.left - 4, right: L.right + 4, top: L.top - 4, bottom: L.bottom + 4 };
      var controls = document.querySelectorAll('a, button, input, select, textarea, img, picture, summary, label, [role="button"]');
      for (var i = 0; i < controls.length; i++) {
        var el = controls[i];
        if (el.closest && el.closest('#mobileMenu') && !(menu && menu.classList.contains('open'))) continue;
        var r = el.getBoundingClientRect();
        if (inViewport(r) && hits(r, zone) && visible(el)) return true;
      }
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      var n;
      while ((n = walker.nextNode())) {
        if (!n.textContent.trim()) continue;
        var pe = n.parentElement;
        if (!pe || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(pe.tagName)) continue;
        if (pe.closest('.sr-only, #mobileMenu')) continue;
        var pr = pe.getBoundingClientRect();
        if (!inViewport(pr) || !hits(pr, zone)) continue;
        if (!visible(pe)) continue;
        var rg = document.createRange();
        rg.selectNodeContents(n);
        var rects = rg.getClientRects();
        for (var k = 0; k < rects.length; k++) {
          if (hits(rects[k], zone)) return true;
        }
      }
      return false;
    }
    function setLauncherHidden(f, hide){
      if (hide) {
        if (f.getAttribute('data-thp-chat-hidden') !== '1' || getComputedStyle(f).visibility !== 'hidden') {
          f.style.setProperty('visibility', 'hidden', 'important');
          f.style.setProperty('pointer-events', 'none', 'important');
          f.setAttribute('data-thp-chat-hidden', '1');
        }
      } else if (f.getAttribute('data-thp-chat-hidden') === '1') {
        f.style.setProperty('visibility', 'visible', 'important');
        f.style.setProperty('pointer-events', 'auto', 'important');
        f.removeAttribute('data-thp-chat-hidden');
      }
    }
    function update(){
      pending = false;
      var phoneNow = phoneQuery.matches;
      attentionBubbles().forEach(function (f) {
        if (true) {
          if (f.getAttribute('data-thp-attention-hidden') !== '1' || getComputedStyle(f).visibility !== 'hidden') {
            f.style.setProperty('visibility', 'hidden', 'important');
            f.style.setProperty('pointer-events', 'none', 'important');
            f.setAttribute('data-thp-attention-hidden', '1');
          }
        } else if (f.getAttribute('data-thp-attention-hidden') === '1') {
          f.style.removeProperty('visibility');
          f.style.removeProperty('pointer-events');
          f.removeAttribute('data-thp-attention-hidden');
        }
      });
      var list = launchers();
      var phone = phoneQuery.matches;
      // Phones and tablets use the menu and footer Chat with us buttons instead of the floating bubble.
      // If the same frame expands into the open chat window, make that window visible.
      if (phone) {
        Array.prototype.forEach.call(document.querySelectorAll('iframe[title="Chat widget"][data-thp-chat-hidden="1"]'), function (f) {
          var r = f.getBoundingClientRect();
          var st = f.getAttribute('style') || '';
          if (st.indexOf('bottom: 90px') !== 0 && r.width > 200 && r.height > 200) setLauncherHidden(f, false);
        });
      }
      if (!list.length) return;
      var open = chatWindowOpen();
      for (var i = 0; i < list.length; i++) {
        var f = list[i];
        if (phone) { setLauncherHidden(f, true); continue; }
        if (open) { setLauncherHidden(f, false); continue; }
        if (scrolling) { setLauncherHidden(f, true); continue; }
        setLauncherHidden(f, coversContent(f.getBoundingClientRect()));
      }
      syncAccess();
    }
    function schedule(){
      if (pending) return;
      pending = true;
      (window.requestAnimationFrame || function (cb) { setTimeout(cb, 16); })(update);
    }
    function onScroll(){
      scrolling = true;
      // Hide a desktop launcher before the next frame can paint it over content.
      if (!phoneQuery.matches && !chatWindowOpen()) {
        launchers().forEach(function (f) { setLauncherHidden(f, true); });
      }
      schedule();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () { scrolling = false; schedule(); }, 220);
    }

    function openChat(){
      loadThirdParties();
      var tries = 0;
      (function attempt(){
        var api = window.Tawk_API;
        if (api && typeof api.maximize === 'function') {
          try { if (typeof api.showWidget === 'function') api.showWidget(); } catch (e) {}
          try { api.maximize(); } catch (e) {}
          return;
        }
        if (++tries < 60) setTimeout(attempt, 250);
      })();
    }
    window.thpOpenChat = openChat;

    function makeButton(id, cls){
      var b = document.createElement('button');
      b.type = 'button';
      b.id = id;
      b.className = cls;
      b.textContent = 'Chat with us';
      b.setAttribute('aria-label', 'Chat with us');
      b.addEventListener('click', function () {
        var menu = document.getElementById('mobileMenu');
        if (menu && menu.classList.contains('open') && typeof window.toggleMenu === 'function') window.toggleMenu();
        openChat();
      });
      return b;
    }
    function addAccess(){
      var menu = document.getElementById('mobileMenu');
      if (menu && !document.getElementById('thpMenuChat')) {
        var contact = null;
        for (var i = 0; i < menu.children.length; i++) {
          if (/Contact Us/.test(menu.children[i].textContent || '')) contact = menu.children[i];
        }
        var mb = makeButton('thpMenuChat', 'thp-chat-access thp-chat-access-menu');
        if (contact) menu.insertBefore(mb, contact); else menu.appendChild(mb);
      }
      var footer = document.querySelector('footer');
      if (footer && !document.getElementById('thpFooterChat')) {
        var wrap = document.createElement('p');
        wrap.className = 'thp-chat-access-footer';
        wrap.appendChild(makeButton('thpFooterChat', 'thp-chat-access'));
        footer.appendChild(wrap);
      }
    }
    function syncAccess(){
      // Nothing to toggle: the menu and footer chat buttons are always available.
    }
    var css = document.createElement('style');
    css.id = 'thp-chat-access-css';
    css.textContent =
      '.thp-chat-access{background:none;border:0;cursor:pointer;font:inherit;text-decoration:underline}' +
      '.thp-chat-access-menu{color:#fff;font-weight:700;font-size:1.875rem;line-height:2.25rem;padding:0}' +
      '@media (max-height:860px){.thp-chat-access-menu{font-size:1.5rem;line-height:1.3}}' +
      '.thp-chat-access-footer{display:none;margin:1rem 0 0}' +
      '.thp-chat-access-footer .thp-chat-access{color:#F3EEE3;font-size:.95rem}' +
      '.thp-chat-access-footer{display:block}';
    function init(){
      if (!document.getElementById('thp-chat-access-css')) document.head.appendChild(css);
      addAccess();
      schedule();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    window.addEventListener('load', function () { setTimeout(schedule, 300); });
    if (phoneQuery.addEventListener) phoneQuery.addEventListener('change', schedule);
    document.addEventListener('click', function () { setTimeout(schedule, 350); }, true);
    document.addEventListener('input', function () { setTimeout(schedule, 350); }, true);
    var prevMax = api.onChatMaximized;
    api.onChatMaximized = function () { chatOpen = true; if (typeof prevMax === 'function') prevMax.apply(this, arguments); schedule(); };
    var prevMin = api.onChatMinimized;
    api.onChatMinimized = function () { chatOpen = false; if (typeof prevMin === 'function') prevMin.apply(this, arguments); setTimeout(schedule, 400); };
    var prevHide = api.onChatHidden;
    api.onChatHidden = function () { chatOpen = false; if (typeof prevHide === 'function') prevHide.apply(this, arguments); setTimeout(schedule, 400); };
    // Tawk also changes the inline styles of existing frames without adding or
    // removing elements. Reapply the clearance rules before the browser paints.
    function containsChatFrame(n) {
      return n.nodeType === 1 && (n.tagName === 'IFRAME' || !!n.querySelector('iframe'));
    }
    var obs = new MutationObserver(function (records) {
      var chatChanged = records.some(function (m) {
        if (m.type === 'attributes') {
          return m.target.tagName === 'IFRAME' || m.target.id === 'mobileMenu';
        }
        return Array.prototype.some.call(m.addedNodes, containsChatFrame);
      });
      if (chatChanged) update(); else schedule();
    });
    obs.observe(document.documentElement, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'title', 'class', 'hidden']
    });
    // Images and fonts can move cards underneath the launcher after it loads.
    if (window.ResizeObserver) {
      var layoutObserver = new ResizeObserver(schedule);
      layoutObserver.observe(document.documentElement);
      var observeBody = function () { if (document.body) layoutObserver.observe(document.body); };
      if (document.body) observeBody(); else document.addEventListener('DOMContentLoaded', observeBody);
    }
    setInterval(schedule, 1500);
  })();

  var loaded = false;
  function loadThirdParties() {
    if (loaded) return;
    loaded = true;
    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(ga);

    var meta = document.createElement('script');
    meta.src = '/thp-meta.js';
    document.head.appendChild(meta);

    var s1 = document.createElement('script');
    s1.async = true;
    s1.src = TAWK_SRC;
    s1.charset = 'UTF-8';
    s1.setAttribute('crossorigin', '*');
    document.head.appendChild(s1);
  }

  ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) {
    window.addEventListener(ev, loadThirdParties, { once: true, passive: true });
  });
  window.addEventListener('load', function () {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(function () { loadThirdParties(); }, { timeout: 2500 });
    } else {
      setTimeout(loadThirdParties, 2000);
    }
  });
})();
