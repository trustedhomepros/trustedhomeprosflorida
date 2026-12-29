/* Single source of truth for Trusted Home Pros Amazon Associates Tracking ID.
   The product links in the static HTML already include ?tag=trustedhomepr-20, so they
   work without JavaScript. This script keeps every product link consistent with the
   Tracking ID below (or with window.THP_AMAZON_TAG if a page sets it). */
(function () {
  var tag = (typeof window.THP_AMAZON_TAG === 'string' && window.THP_AMAZON_TAG)
    ? window.THP_AMAZON_TAG
    : 'trustedhomepr-20';
  window.THP_AMAZON_TAG = tag;

  function applyAmazonTag() {
    var activeTag = (typeof window.THP_AMAZON_TAG === 'string') ? window.THP_AMAZON_TAG.trim() : '';
    if (!activeTag) return;
    var links = document.querySelectorAll('a[data-amazon-asin]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var asin = a.getAttribute('data-amazon-asin');
      if (!asin) continue;
      a.href = 'https://www.amazon.com/dp/' + encodeURIComponent(asin) + '?tag=' + encodeURIComponent(activeTag);
    }
  }


  // Reuse the product section already published on each trade page.
  var productCache = Object.create(null);
  var pendingTimer = null;
  var currentKey = '';
  var revision = 0;

  function loadProducts(url) {
    if (!productCache[url]) {
      productCache[url] = fetch(url).then(function (response) {
        if (!response.ok) throw new Error('Trade page unavailable');
        return response.text();
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var section = doc.querySelector('section#helpful-products.thp-products');
        if (!section || !section.querySelector('#thpProductsTitle') ||
            !section.querySelector('.thp-product-item')) return null;
        Array.prototype.forEach.call(section.querySelectorAll('script'), function (el) { el.remove(); });
        return section;
      }).catch(function () {
        delete productCache[url];
        return null;
      });
    }
    return productCache[url];
  }

  window.THPShowProducts = function (state) {
    var key = state && state.url ? state.trade + '|' + state.url : '';
    if (key && key === currentKey) return;
    currentKey = key;
    var mine = ++revision;
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
    var old = document.querySelector('[data-thp-dynamic-products]');
    if (old) old.remove();
    if (!key || !state.after) return;

    function insert() {
      loadProducts(state.url).then(function (section) {
        if (mine !== revision || !section) return;
        var copy = document.importNode(section, true);
        copy.setAttribute('data-thp-dynamic-products', state.trade);
        Array.prototype.forEach.call(copy.querySelectorAll('.thp-product-link'), function (a) {
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'sponsored noopener noreferrer');
        });
        state.after.insertAdjacentElement('afterend', copy);
        applyAmazonTag();
      });
    }
    if (productCache[state.url] || !state.delay) insert();
    else pendingTimer = setTimeout(function () { pendingTimer = null; insert(); }, state.delay);
  };

  if (window.THPPendingProducts) window.THPShowProducts(window.THPPendingProducts);

  // Used by the shared Monthly Specials filter; read the existing city mapping.
  var cityMaps = Object.create(null);
  window.THPLoadTradePages = function (city) {
    var home = city === 'ocala' ? '/ocala/' : '/';
    if (!cityMaps[home]) {
      cityMaps[home] = fetch(home).then(function (r) {
        if (!r.ok) throw new Error('Directory unavailable');
        return r.text();
      }).then(function (html) {
        var m = html.match(/const TRADE_PAGES\s*=\s*(\{[^\n]*\});/);
        return m ? JSON.parse(m[1]) : {};
      }).catch(function () {
        delete cityMaps[home];
        return {};
      });
    }
    return cityMaps[home];
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyAmazonTag);
  } else {
    applyAmazonTag();
  }
})();
