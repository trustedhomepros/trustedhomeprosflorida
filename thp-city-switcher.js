/* Trusted Home Pros — City Switcher dropdown & subtle city preference hint (never auto-redirects bots or users) */
(function(){
  function init(){
    var wrap = document.querySelector('.thp-loc-wrap');
    if (!wrap) return;
    var btn = wrap.querySelector('.thp-loc-pill');
    var pop = wrap.querySelector('.thp-loc-pop');
    if (!btn || !pop) return;
    function setOpen(open){
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      pop.classList.toggle('open', open);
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
    var opts = pop.querySelectorAll('.thp-loc-opt[data-city]');
    opts.forEach(function(a){
      a.addEventListener('click', function(){
        try { localStorage.setItem('thp_city_pref', a.getAttribute('data-city')); } catch(_){}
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
})();
