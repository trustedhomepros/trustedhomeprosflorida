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

  // On phones, hide tawk.to's automatic greeting preview so it cannot cover cards or buttons.
  // The corner chat button stays visible and still opens the chat.
  (function hideMobileChatGreeting(){
    if (window.__thpHideChatGreeting) return;
    window.__thpHideChatGreeting = true;
    function isPhone(){ return window.matchMedia('(max-width: 767px)').matches; }
    function hideGreetingFrames(){
      if (!isPhone()) return;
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
