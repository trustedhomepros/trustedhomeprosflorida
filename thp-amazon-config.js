/* Single source of truth for Trusted Home Pros Amazon Associates Tracking ID.
   Leave THP_AMAZON_TAG empty until an official Amazon Associates Store ID / Tracking ID
   is issued for Trusted Home Pros. Once issued, set it here (for example: 'yourtag-20')
   and every product link on the site will automatically include ?tag=... */
(function () {
  var tag = (typeof window.THP_AMAZON_TAG === 'string' && window.THP_AMAZON_TAG)
    ? window.THP_AMAZON_TAG
    : '';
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
