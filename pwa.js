// Trusted Home Pros – "Add to Home Screen" (installable web app)
// Android/Chrome: real "Install app" button (beforeinstallprompt).
// iPhone/iPad Safari: step-by-step guide (Share → Add to Home Screen → Add).
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isIOSSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(ua);
  var isAndroid = /Android/.test(ua);
  var isInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var deferredPrompt = null;
  var DISMISS_KEY = 'thpInstallDismissedAt';
  var DISMISS_DAYS = 30;

  window.THP_PWA = { isIOS: isIOS, isIOSSafari: isIOSSafari, isAndroid: isAndroid, isInstalled: isInstalled,
    canPrompt: function () { return !!deferredPrompt; }, install: install, showGuide: showGuide };

  function recentlyDismissed() {
    try { var t = Number(localStorage.getItem(DISMISS_KEY) || 0); return t && (Date.now() - t) < DISMISS_DAYS * 864e5; }
    catch (e) { return false; }
  }
  function track(name, params) { try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (e) {} }

  function install() {
    if (!deferredPrompt) { showGuide(); return; }
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function (c) { track('pwa_install_choice', { outcome: c.outcome }); deferredPrompt = null; hideBanner(); updateButtons(); });
  }

  // ── Small dismissible banner (home page only: <body data-pwa-banner="on">) ──
  function bannerHTML() {
    var action = isIOS ? 'Show me how' : (deferredPrompt ? 'Install app' : 'Show me how');
    return '<div style="max-width:72rem;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:.75rem;flex-wrap:wrap">' +
      '<span style="font-size:1.2rem;font-weight:700">📱 Put Trusted Home Pros on your home screen</span>' +
      '<button type="button" id="thpBannerAction" style="background:#0A524A;color:#fff;font-weight:700;font-size:1.15rem;padding:.6rem 1.25rem;border-radius:1rem">' + action + '</button>' +
      '<button type="button" id="thpBannerClose" aria-label="Close" style="font-size:1.6rem;font-weight:700;color:#0A524A;padding:0 .5rem">✕</button></div>';
  }
  function showBanner() {
    if (isInstalled || recentlyDismissed() || document.body.dataset.pwaBanner !== 'on') return;
    var b = document.getElementById('thpInstallBanner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'thpInstallBanner';
      b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Add to Home Screen');
      b.style.cssText = 'background:#F3EEE3;color:#0A524A;border-bottom:2px solid #C8B48A;padding:.85rem 1rem;text-align:center';
      document.body.insertBefore(b, document.body.firstChild);
    }
    b.innerHTML = bannerHTML();
    document.getElementById('thpBannerAction').onclick = function () { track('pwa_banner_click', {}); isIOS ? showGuide() : install(); };
    document.getElementById('thpBannerClose').onclick = function () { try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {} hideBanner(); };
  }
  function hideBanner() { var b = document.getElementById('thpInstallBanner'); if (b) b.remove(); }

  // ── Step-by-step guide (modal) ──
  function step(n, html) {
    return '<li style="display:flex;gap:1rem;align-items:flex-start;margin:1rem 0;text-align:left">' +
      '<span style="flex:none;width:2.5rem;height:2.5rem;border-radius:999px;background:#0A524A;color:#fff;font-weight:800;font-size:1.3rem;display:flex;align-items:center;justify-content:center">' + n + '</span>' +
      '<span style="font-size:1.25rem;line-height:1.5">' + html + '</span></li>';
  }
  var SHARE_ICON = '<svg width="26" height="26" viewBox="0 0 24 24" style="display:inline;vertical-align:-5px" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="#0A84FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" fill="none" stroke="#0A84FF" stroke-width="2" stroke-linecap="round"/></svg>';
  function guideSteps() {
    if (isIOS && !isIOSSafari) {
      return '<p style="font-size:1.25rem;margin-bottom:.5rem">To add this site on an iPhone or iPad, open it in <strong>Safari</strong> first.</p>' +
        '<ol style="list-style:none;padding:0">' + step(1, 'Copy this address: <strong>trustedhomeprosflorida.com</strong>') +
        step(2, 'Open <strong>Safari</strong> and go to that address') + step(3, 'Tap <strong>Share</strong> ' + SHARE_ICON + ', then <strong>Add to Home Screen</strong>, then <strong>Add</strong>') + '</ol>';
    }
    if (isIOS) {
      return '<p style="font-size:1.25rem;margin-bottom:.5rem">On your iPhone or iPad (Safari):</p><ol style="list-style:none;padding:0">' +
        step(1, 'Tap the <strong>Share</strong> button ' + SHARE_ICON + ' (a square with an arrow pointing up). On iPhone it is at the bottom of the screen; on iPad it is at the top.') +
        step(2, 'Scroll down and tap <strong>Add to Home Screen</strong> (you may need to tap <strong>More</strong> first).') +
        step(3, 'Tap <strong>Add</strong> in the top corner. The Trusted Home Pros icon will appear on your home screen.') + '</ol>';
    }
    if (deferredPrompt) {
      return '<p style="font-size:1.25rem">Tap the big button below, then tap <strong>Install</strong>.</p>' +
        '<button type="button" id="thpGuideInstall" style="margin-top:1rem;width:100%;background:#0A524A;color:#fff;font-weight:800;font-size:1.35rem;padding:1rem;border-radius:1rem">📲 Install app</button>';
    }
    return '<p style="font-size:1.25rem;margin-bottom:.5rem">' + (isAndroid ? 'On your Android phone (Chrome):' : 'In Chrome or Edge:') + '</p><ol style="list-style:none;padding:0">' +
      step(1, 'Tap the <strong>three dots ⋮</strong> menu in the top-right corner of the browser.') +
      step(2, 'Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.') +
      step(3, 'Tap <strong>Install</strong> (or <strong>Add</strong>). The Trusted Home Pros icon will appear on your home screen.') + '</ol>';
  }
  function showGuide() {
    var m = document.getElementById('thpInstallGuide');
    if (!m) {
      m = document.createElement('div');
      m.id = 'thpInstallGuide'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'thpGuideTitle');
      m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.65);z-index:300;display:flex;align-items:center;justify-content:center;padding:1rem';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
    }
    m.innerHTML = '<div style="background:#fff;border-radius:1.5rem;max-width:30rem;width:100%;padding:1.75rem;color:#2B2E2A;max-height:90vh;overflow:auto">' +
      '<h2 id="thpGuideTitle" style="font-size:1.75rem;font-weight:800;color:#0A524A;margin-bottom:.75rem;text-align:center">Add to Home Screen</h2>' +
      guideSteps() +
      '<button type="button" id="thpGuideClose" style="margin-top:1.25rem;width:100%;background:#F3EEE3;color:#0A524A;font-weight:800;font-size:1.25rem;padding:.9rem;border-radius:1rem">Got it</button></div>';
    document.getElementById('thpGuideClose').onclick = function () { m.remove(); };
    var gi = document.getElementById('thpGuideInstall'); if (gi) gi.onclick = function () { m.remove(); install(); };
    track('pwa_guide_open', { platform: isIOS ? 'ios' : (isAndroid ? 'android' : 'other') });
  }

  // Elements on the add-to-home-screen page react to the device
  function updateButtons() {
    document.querySelectorAll('[data-pwa-show]').forEach(function (el) {
      var w = el.getAttribute('data-pwa-show'), on = false;
      if (w === 'installed') on = isInstalled;
      else if (isInstalled) on = false;
      else if (w === 'ios-safari') on = isIOSSafari;
      else if (w === 'ios-other') on = isIOS && !isIOSSafari;
      else if (w === 'prompt') on = !isIOS && !!deferredPrompt;
      else if (w === 'android-manual') on = !isIOS && !deferredPrompt;
      el.style.display = on ? '' : 'none';
    });
    document.querySelectorAll('[data-pwa-install]').forEach(function (el) { el.onclick = install; });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredPrompt = e; updateButtons(); if (document.getElementById('thpInstallBanner')) showBanner();
  });
  window.addEventListener('appinstalled', function () { isInstalled = true; deferredPrompt = null; hideBanner(); updateButtons(); track('pwa_installed', {}); });

  function init() {
    updateButtons();
    setTimeout(showBanner, 3000);
    if (/[?&]pwa=guide\b/.test(location.search)) showGuide();     // preview/testing hook
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
