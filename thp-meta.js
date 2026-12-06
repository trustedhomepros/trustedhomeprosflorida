// Trusted Home Pros – Meta Pixel
// Leave META_PIXEL_ID empty until Events Manager issues the ID. The script is a
// no-op without it (no Facebook network request). Events never include names,
// emails, phone numbers, chat content, or destination URLs.

(function (global) {
  'use strict';

  // Single config constant. Drop the numeric pixel ID here before deploy.
  var META_PIXEL_ID = '1828325015065265';

  function pixelReady() {
    return typeof META_PIXEL_ID === 'string' && /^\d{5,20}$/.test(META_PIXEL_ID);
  }

  function loadPixel() {
    if (!pixelReady() || typeof global.fbq === 'function') return;
    var f = global;
    var b = f.document;
    if (!b) return;
    var e = 'script';
    var v = 'https://connect.facebook.net/en_US/fbevents.js';
    var n, t, s;
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    if (s && s.parentNode) s.parentNode.insertBefore(t, s);
    else if (b.head) b.head.appendChild(t);
    f.fbq('init', META_PIXEL_ID);
    f.fbq('track', 'PageView');
  }

  function track(eventName, params) {
    try {
      if (!pixelReady() || typeof global.fbq !== 'function') return;
      global.fbq('track', eventName, params || {});
    } catch (err) { /* never break the site because of analytics */ }
  }

  function classifyLink(el) {
    var declared = el.getAttribute('data-click-type');
    if (declared) return declared;
    var href = (el.getAttribute('href') || '').toLowerCase();
    if (href.indexOf('facebook.com') !== -1 || href.indexOf('fb.com/') !== -1) return 'facebook';
    if (href.indexOf('tel:') === 0) return 'call';
    if (href.indexOf('http') === 0) return 'website';
    return 'other';
  }

  // Fire Meta's standard Contact event next to the existing GA4 contractor_click
  // for call, website and facebook taps only. Trade is business-level, not PII.
  function onClick(e) {
    try {
    var target = e.target && e.target.closest ? e.target.closest('a, button') : null;
    if (!target) return;
    var card = target.closest ? target.closest('[data-contractor-name]') : null;
    if (!card) return;
    var clickType = classifyLink(target);
    if (clickType !== 'call' && clickType !== 'website' && clickType !== 'facebook') return;
    var params = { click_type: clickType };
    var category = card.getAttribute('data-contractor-category');
    if (category) params.content_category = category;
    track('Contact', params);
    } catch (err) { /* never break the site because of analytics */ }
  }

  // Chain onto Tawk handlers even if the page script assigns them later.
  var userChatStarted;
  function hookTawk() {
    var api = global.Tawk_API || (global.Tawk_API = {});
    var current = api.onChatStarted;
    if (current && current.__thpMeta) return;
    if (typeof current === 'function') userChatStarted = current;
    var wrapped = function () {
      if (typeof userChatStarted === 'function') userChatStarted.apply(this, arguments);
      track('Lead');
    };
    wrapped.__thpMeta = true;
    api.onChatStarted = wrapped;
  }

  loadPixel();

  var doc = global.document;
  if (doc) {
    if (doc.addEventListener) {
      doc.addEventListener('click', onClick, true);
    }
    hookTawk();
    var tries = 0;
    var timer = global.setInterval(function () {
      hookTawk();
      if (++tries > 40) global.clearInterval(timer);
    }, 250);
  }
})(typeof window !== 'undefined' ? window : this);
