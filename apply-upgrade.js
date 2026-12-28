/* Trade check before payment on apply.html.
 * listed-trades.json is public directory data only (name, phone, trades).
 * 1-trade and 2-trade continue to Stripe Payment Links in THP_STRIPE_LINKS (same tab).
 * 3+ is approval-first: its link is stored for use after approval, not auto-charged here.
 * If a 1-trade or 2-trade URL is missing, the payment-ready placeholder submits the form (no charge).
 * Review confirmations are on-screen only (thanks.html?status=review).
 * Do not add a FormSubmit _autoresponse or any applicant auto-email here.
 */
(function () {
  var THP_STRIPE_LINKS = {
    '1trade': 'https://buy.stripe.com/00w9ALgSY7wh43028Dawo09',
    '2trades': 'https://buy.stripe.com/bJe00b46c7whczw14zawo0a',
    '3plus': 'https://buy.stripe.com/5kQ8wH6ekbMxczwaF9awo0b'
  };
  var THANKS = 'https://trustedhomeprosflorida.com/thanks.html';
  var MARKET = ((document.body && document.body.getAttribute('data-market')) || (location.pathname.indexOf('/ocala/') === 0 ? 'ocala' : 'villages')).toLowerCase();
  var IS_OCALA = MARKET === 'ocala';
  var GET_LISTED_URL = IS_OCALA ? '/ocala/get-listed.html' : 'get-listed.html';
  var LISTED_JSON_URL = IS_OCALA ? '/ocala/listed-trades.json' : 'listed-trades.json';
  var FREE_THANKS = IS_OCALA ? THANKS + '?market=ocala' : THANKS;
  var thanksStatusUrl = function(status, plan) {
    var q = ['status=' + encodeURIComponent(status)];
    if (IS_OCALA) q.push('market=ocala');
    if (plan) q.push('plan=' + encodeURIComponent(plan));
    return THANKS + '?' + q.join('&');
  };
  var FALLBACK_TRADES = [
    "AC Repair & HVAC",
    "Plumbing",
    "Electrical",
    "Roofing",
    "Flooring",
    "Pool Service & Repair",
    "Pest Control",
    "Solar Installation",
    "Handyman Services",
    "Garage Doors",
    "Lawn & Landscaping",
    "Gutters",
    "Generator Installation",
    "Appliance Repair",
    "Home Inspection",
    "Screen Enclosures & Lanai",
    "Kitchen & Bath Remodeling",
    "Blinds, Shades & Shutters",
    "Cabinets & Countertops",
    "Carpet, Tile & Grout Cleaning",
    "Closet & Garage Organization",
    "Dryer Vent & Air Duct Cleaning",
    "Drywall & Popcorn Ceiling Removal",
    "Fencing",
    "Garage Floor Coatings (Epoxy)",
    "Glass, Mirrors & Shower Doors",
    "Golf Cart Repair & Service",
    "Home Security & Cameras",
    "House Cleaning & Maids",
    "Insulation",
    "Irrigation & Sprinkler Repair",
    "Junk Removal",
    "Locksmith",
    "Mobility & Bath Safety",
    "Movers",
    "Painting",
    "Pavers, Concrete & Paver Sealing",
    "Pressure Washing & Soft Washing",
    "Tech Help & TV Mounting",
    "Tree Service",
    "Water Treatment & Softeners",
    "Window Cleaning",
    "Window Tinting"
  ];
  var data = { trades: FALLBACK_TRADES, companies: [] };

  function digits(s) {
    return String(s || '').replace(/\D/g, '').slice(-10);
  }
  function slugRef(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function buildStripeUrl(plan, company, trades) {
    var base = (THP_STRIPE_LINKS[plan] || '').trim();
    if (!base) return '';
    var nameEl = document.getElementById('business_name');
    var ref = [
      MARKET,
      plan,
      slugRef((company && company.name) || (nameEl && nameEl.value)),
      slugRef((trades || []).join('_'))
    ].filter(Boolean).join('_').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 200).replace(/[_-]+$/, '');
    var url = base + (base.indexOf('?') === -1 ? '?' : '&') + 'client_reference_id=' + encodeURIComponent(ref);
    var emailEl = document.getElementById('email');
    var emailVal = emailEl ? String(emailEl.value || '').trim() : '';
    if (emailEl && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      url += '&prefilled_email=' + encodeURIComponent(emailVal);
    }
    return url;
  }

  function normName(s) {
    return String(s || '').toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\b(llc|inc|incorporated|co|company|ltd|llp|pllc)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function findCompany(name, phone) {
    var d = digits(phone);
    var n = normName(name);
    var byPhone = [];
    var byName = [];
    data.companies.forEach(function (c) {
      if (d.length === 10 && digits(c.phone) === d) byPhone.push(c);
      if (n && normName(c.name) === n) byName.push(c);
    });
    if (d.length === 10 && byPhone.length) {
      if (n) {
        var both = byPhone.filter(function (c) { return normName(c.name) === n; });
        if (both.length === 1) return { company: both[0], kind: 'phone' };
        if (both.length > 1) return { company: null, kind: 'conflict' };
      }
      if (byPhone.length === 1) {
        if (byName.length === 1 && normName(byName[0].name) !== normName(byPhone[0].name)) {
          return { company: null, kind: 'conflict' };
        }
        return { company: byPhone[0], kind: 'phone' };
      }
      return { company: null, kind: 'conflict' };
    }
    if (n) {
      if (byName.length === 1) return { company: byName[0], kind: 'name' };
      if (byName.length > 1) return { company: null, kind: 'conflict' };
    }
    return { company: null, kind: 'none' };
  }

  function selectedTrades() {
    return Array.prototype.map.call(
      document.querySelectorAll('#tradeGrid input[type="checkbox"]:checked'),
      function (el) { return el.value; }
    );
  }

  function planNeeds() {
    var v = document.getElementById('desired_plan').value;
    if (v === '1trade') return { min: 1, max: 1, label: 'exactly one trade', paid: true, alwaysReview: false };
    if (v === '2trades') return { min: 2, max: 2, label: 'exactly two trades', paid: true, alwaysReview: false };
    if (v === '3plus') return { min: 3, max: 99, label: 'three or more trades', paid: true, alwaysReview: true };
    if (v === 'free') return { min: 1, max: 99, label: 'at least one trade', paid: false, alwaysReview: false };
    return null;
  }

  function setHint() {
    var hint = document.getElementById('planHint');
    var sel = document.getElementById('desired_plan');
    if (!hint || !sel) return;
    var v = sel.value;
    if (v === '3plus') {
      hint.innerHTML = 'The 3+ Trades plan is always subject to approval. We&rsquo;ll review your request before you pay. See <a href="' + GET_LISTED_URL + '" class="text-[#0A524A] underline">plan details</a>.';
    } else if (v === '1trade' || v === '2trades') {
      hint.innerHTML = 'Choose the trade' + (v === '2trades' ? 's' : '') + ' you want featured. If they match your current listing, you can continue to payment. See <a href="' + GET_LISTED_URL + '" class="text-[#0A524A] underline">plan details</a>.';
    } else if (v === 'free') {
      hint.innerHTML = 'Free listings are reviewed against our Listing Standards. Submitting this form does not charge you. See <a href="' + GET_LISTED_URL + '" class="text-[#0A524A] underline">plan details</a>.';
    } else {
      hint.innerHTML = 'Paid plans are monthly subscriptions, cancel anytime. You&rsquo;ll choose your trades below. See <a href="' + GET_LISTED_URL + '" class="text-[#0A524A] underline">plan details</a>.';
    }
  }

  function setBox(kind, text) {
    var box = document.getElementById('tradeCheck');
    box.hidden = false;
    box.className = 'rounded-2xl p-4 text-[#2B2E2A] ' + kind;
    box.textContent = text;
  }

  function evaluate() {
    var tradesEl = document.getElementById('trades');
    var planEl = document.getElementById('desired_plan');
    var reviewBtn = document.getElementById('reviewSubmit');
    var payBtn = document.getElementById('payContinue');
    var result = document.getElementById('trade_check_result');
    var matched = document.getElementById('matched_listing');
    var path = document.getElementById('request_path');
    var next = document.querySelector('#applyForm input[name="_next"]');
    var trades = selectedTrades();
    if (tradesEl) tradesEl.value = trades.join('; ');
    var needs = planNeeds();
    var match = findCompany(
      document.getElementById('business_name').value,
      document.getElementById('business_phone').value
    );
    var found = match.company;
    matched.value = found
      ? (found.name + (found.phone ? ' · ' + found.phone : '') + ': ' + found.trades.join(', '))
      : '';
    payBtn.hidden = true;
    if (document.getElementById('checkoutNote')) document.getElementById('checkoutNote').hidden = true;
    reviewBtn.hidden = false;
    reviewBtn.disabled = false;

    if (!needs) {
      setBox('warn', 'Select a plan, then choose the trades you want featured.');
      reviewBtn.disabled = true;
      path.value = '';
      result.value = 'incomplete';
      next.value = FREE_THANKS;
      return { mode: 'incomplete' };
    }
    if (trades.length < needs.min || trades.length > needs.max) {
      setBox('warn', 'The plan you selected needs ' + needs.label + '. You have selected ' + trades.length + '.');
      reviewBtn.disabled = true;
      path.value = '';
      result.value = 'wrong_count';
      next.value = FREE_THANKS;
      return { mode: 'incomplete' };
    }
    if (!needs.paid) {
      setBox('review', 'Your free listing request will be reviewed. Submitting this form does not charge you.');
      path.value = 'review';
      result.value = 'free';
      next.value = FREE_THANKS;
      return { mode: 'review' };
    }
    if (needs.alwaysReview) {
      setBox('review', 'The 3+ Trades plan is subject to approval. Submit this form and we will review your request before any payment is taken.');
      path.value = 'review';
      result.value = 'always_review_3plus';
      next.value = thanksStatusUrl('review');
      return { mode: 'review' };
    }
    if (match.kind === 'conflict' || !found) {
      setBox('review', !found
        ? 'We could not match this name or phone to a current listing. Submit this form and we will review your request before any payment is taken.'
        : 'We found more than one listing that could match this name or phone. Submit this form and we will review your request before any payment is taken.');
      path.value = 'review';
      result.value = match.kind === 'conflict' ? 'conflict' : 'not_found';
      next.value = thanksStatusUrl('review');
      return { mode: 'review' };
    }
    var listed = found.trades;
    var extra = trades.filter(function (t) { return listed.indexOf(t) === -1; });
    if (extra.length) {
      setBox('review', 'You selected a trade we do not have you listed under yet (' + extra.join(', ') + '). Submit this form and we will review your request before any payment is taken.');
      path.value = 'review';
      result.value = 'new_trade';
      next.value = thanksStatusUrl('review');
      return { mode: 'review' };
    }
    setBox('pay', 'These trades match your current listing (' + listed.join(', ') + '). You can continue to payment.');
    path.value = 'payment_ready';
    result.value = 'listed_match';
    next.value = thanksStatusUrl('pay', planEl.value);
    payBtn.hidden = false;
    if (document.getElementById('checkoutNote')) document.getElementById('checkoutNote').hidden = false;
    reviewBtn.hidden = true;
    return { mode: 'pay', company: found, trades: trades, plan: planEl.value };
  }

  var paySubmitting = false;
  function onPay() {
    var form = document.getElementById('applyForm');
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var ev = evaluate();
    if (ev.mode !== 'pay') return;
    var url = buildStripeUrl(ev.plan, ev.company, ev.trades);
    if (url) {
      if (paySubmitting) return;
      paySubmitting = true;
      var btn = document.getElementById('payContinue');
      if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
      var done = false;
      var go = function () {
        if (done) return;
        done = true;
        window.location.href = url;
      };
      var timer = setTimeout(go, 2500);
      try {
        var action = form.getAttribute('action') || '';
        var ajaxUrl = action.indexOf('https://formsubmit.co/') === 0 && action.indexOf('/ajax/') === -1
          ? action.replace('https://formsubmit.co/', 'https://formsubmit.co/ajax/')
          : action;
        if (ajaxUrl && typeof fetch === 'function') {
          var fd = new FormData(form);
          fetch(ajaxUrl, {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: fd,
            keepalive: true
          }).then(function () { clearTimeout(timer); go(); }, function () { clearTimeout(timer); go(); });
          return;
        }
      } catch (_) {}
      clearTimeout(timer);
      go();
      return;
    }
    // REM-6 placeholder: no Stripe URL yet. Mark payment-ready and submit (no charge).
    form.submit();
  }

  function renderTrades() {
    var grid = document.getElementById('tradeGrid');
    grid.innerHTML = '';
    data.trades.forEach(function (t, i) {
      var lab = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.value = t;
      input.id = 'trade_' + i;
      input.addEventListener('change', evaluate);
      var span = document.createElement('span');
      span.textContent = t;
      lab.appendChild(input);
      lab.appendChild(span);
      grid.appendChild(lab);
    });
    var dl = document.getElementById('business_names');
    if (dl) {
      dl.innerHTML = '';
      data.companies.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c.name;
        dl.appendChild(o);
      });
    }
  }

  function init() {
    var plan = new URLSearchParams(location.search).get('plan');
    var sel = document.getElementById('desired_plan');
    if (plan && sel && sel.querySelector('option[value="' + plan + '"]')) sel.value = plan;
    setHint();
    if (sel) sel.addEventListener('change', function () { setHint(); evaluate(); });
    document.getElementById('business_name').addEventListener('input', evaluate);
    document.getElementById('business_phone').addEventListener('input', evaluate);
    document.getElementById('payContinue').addEventListener('click', onPay);
    document.getElementById('applyForm').addEventListener('submit', function (e) {
      var ev = evaluate();
      if (ev.mode === 'incomplete') {
        e.preventDefault();
        document.getElementById('tradeCheck').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (ev.mode === 'pay') {
        e.preventDefault();
        onPay();
      }
    });
    fetch(LISTED_JSON_URL, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('missing')); })
      .then(function (j) {
        if (j && j.trades && j.trades.length) data.trades = j.trades;
        if (j && j.companies) data.companies = j.companies;
        renderTrades();
        evaluate();
      })
      .catch(function () {
        renderTrades();
        evaluate();
      });
  }

  window.THPApply = { findCompany: findCompany, evaluate: evaluate, digits: digits, normName: normName, slugRef: slugRef, buildStripeUrl: buildStripeUrl, market: MARKET };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
