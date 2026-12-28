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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyAmazonTag);
  } else {
    applyAmazonTag();
  }
})();
