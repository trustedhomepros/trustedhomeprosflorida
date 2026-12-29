/* Phone-only compact cards: Read more for review quotes, Featured badge beside the name. */
(function () {
  'use strict';
  var mq = window.matchMedia('(max-width: 480px)');
  var seq = 0;
  var scheduled = false;

  function phone() { return mq.matches; }

  function restoreBadge(badge) {
    var home = badge.__thpHome;
    if (!home || !home.parent) return;
    if (home.next && home.next.parentNode === home.parent) home.parent.insertBefore(badge, home.next);
    else home.parent.appendChild(badge);
    delete badge.__thpHome;
  }

  function placeBadge(badge, heading) {
    if (!badge || !heading || badge.parentNode === heading) return;
    if (!badge.__thpHome) badge.__thpHome = { parent: badge.parentNode, next: badge.nextSibling };
    heading.insertBefore(badge, heading.firstChild);
  }

  function layoutBadges() {
    var badges = document.querySelectorAll('.featured-badge');
    for (var i = 0; i < badges.length; i++) {
      var badge = badges[i];
      var card = badge.closest('.featured-card');
      if (!card) continue;
      var heading = card.querySelector(':scope > h4, :scope > div.flex h2, h2');
      if (!phone()) { restoreBadge(badge); continue; }
      if (heading) placeBadge(badge, heading);
    }
  }

  function quoteParagraphs() {
    return Array.prototype.filter.call(document.querySelectorAll('.card p'), function (p) {
      return /Summary of public Google reviews/.test(p.textContent || '');
    });
  }

  function unwrap(p) {
    var btn = p.querySelector(':scope > button.thp-read-more');
    if (btn) btn.remove();
    var span = p.querySelector(':scope > span.thp-quote-text');
    if (span) {
      while (span.firstChild) p.insertBefore(span.firstChild, span);
      span.remove();
    }
    p.classList.remove('thp-quote-open');
    delete p.dataset.thpQuote;
  }

  function setupQuote(p) {
    if (p.dataset.thpQuote === '1') return;
    var source = null;
    for (var i = 0; i < p.children.length; i++) {
      if (/Summary of public Google reviews/.test(p.children[i].textContent || '')) source = p.children[i];
    }
    var span = document.createElement('span');
    span.className = 'thp-quote-text';
    var nodes = [];
    for (var n = p.firstChild; n; n = n.nextSibling) if (n !== source) nodes.push(n);
    nodes.forEach(function (node) { span.appendChild(node); });
    p.insertBefore(span, source);
    p.dataset.thpQuote = '1';
    if (span.scrollHeight <= span.clientHeight + 2) return;
    seq += 1;
    span.id = span.id || ('thp-quote-' + seq);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'thp-read-more';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', span.id);
    btn.textContent = 'Read more';
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      p.classList.toggle('thp-quote-open', !open);
      btn.textContent = open ? 'Read more' : 'Read less';
    });
    p.appendChild(btn);
  }

  function apply() {
    scheduled = false;
    if (!phone()) {
      quoteParagraphs().forEach(unwrap);
      layoutBadges();
      return;
    }
    layoutBadges();
    quoteParagraphs().forEach(setupQuote);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    (window.requestAnimationFrame || function (cb) { setTimeout(cb, 16); })(apply);
  }

  function start() {
    apply();
    var obs = new MutationObserver(schedule);
    obs.observe(document.documentElement, { childList: true, subtree: true });
    if (mq.addEventListener) mq.addEventListener('change', schedule);
    else if (mq.addListener) mq.addListener(schedule);
    window.addEventListener('resize', schedule);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
