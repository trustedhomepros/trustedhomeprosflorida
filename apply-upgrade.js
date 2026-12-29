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
  var THP_STRIPE_YEARLY_LINKS = {
    '1trade': 'https://buy.stripe.com/eVqaEP5ag3g17fc6oTawo0d',
    '2trades': 'https://buy.stripe.com/cNi14f5ag8AlbvsbJdawo0e',
    '3plus': 'https://buy.stripe.com/28EdR1cCIbMxeHEdRlawo0c'
  };
  var YEARLY_AMOUNTS = { '1trade': '$1,290', '2trades': '$1,790', '3plus': '$1,990' };
  var MONTHLY_AMOUNTS = { '1trade': '$129', '2trades': '$179', '3plus': '$199' };
  var PLAN_NAMES = { '1trade': '1 Trade', '2trades': '2 Trades', '3plus': '3+ Trades' };
  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  function isYearly() {
    var billing = document.getElementById('billing_period');
    var plan = document.getElementById('desired_plan');
    return !!billing && billing.value === 'yearly' && !!plan && plan.value !== 'free';
  }
  function updateBilling() {
    var billing = document.getElementById('billing_period');
    var choice = document.getElementById('billingChoice');
    var plan = document.getElementById('desired_plan');
    if (!billing || !choice || !plan) return;
    var free = plan.value === 'free';
    choice.style.display = free ? 'none' : '';
    billing.disabled = free;
    var yearly = isYearly();
    Array.prototype.forEach.call(plan.options, function (o) {
      var k = o.value;
      if (has(PLAN_NAMES, k)) {
        o.textContent = 'Featured: ' + PLAN_NAMES[k] + ' (' + (yearly ? YEARLY_AMOUNTS[k] + '/year' : MONTHLY_AMOUNTS[k] + '/month') + ')';
      }
    });
    var details = document.getElementById('billingDetails');
    var k = plan.value;
    if (details) {
      if (has(PLAN_NAMES, k)) {
        details.textContent = yearly
          ? 'Pay yearly: ' + YEARLY_AMOUNTS[k] + ' (2 months free). Renews automatically each year until you cancel.'
          : 'Or pay yearly: ' + YEARLY_AMOUNTS[k] + ' (2 months free).';
      } else {
        details.textContent = 'Or pay yearly: $1,290 for 1 Trade, $1,790 for 2 Trades, or $1,990 for 3+ Trades (2 months free).';
      }
    }
    var note = document.getElementById('checkoutNote');
    if (note) note.textContent = yearly
      ? 'This plan is billed yearly and renews automatically each year until you cancel.'
      : 'This plan is billed monthly and renews automatically each month until you cancel.';
  }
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
    if (status === 'pay' && isYearly()) q.push('billing=yearly');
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
    var links = isYearly() ? THP_STRIPE_YEARLY_LINKS : THP_STRIPE_LINKS;
    var base = (has(links, plan) ? links[plan] : '').trim();
    if (!base) return '';
    var nameEl = document.getElementById('business_name');
    var ref = [
      MARKET,
      plan,
      slugRef((company && company.name) || (nameEl && nameEl.value)),
      slugRef((trades || []).join('_'))
    ].filter(Boolean).join('_').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 200).replace(/[_-]+$/, '');
    if (isYearly()) {
      ref = ref.slice(0, 193).replace(/[_-]+$/, '') + '_yearly';
    }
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
      hint.innerHTML = 'Paid plans are monthly or yearly subscriptions, cancel anytime. You&rsquo;ll choose your trades below. See <a href="' + GET_LISTED_URL + '" class="text-[#0A524A] underline">plan details</a>.';
    }
  }

  function setBox(kind, text) {
    var box = document.getElementById('tradeCheck');
    box.hidden = false;
    box.className = 'rounded-2xl p-4 text-[#2B2E2A] ' + kind;
    box.textContent = text;
  }

  function evaluate() {
    updateBilling();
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
    if (FREE_MONTH_OFFER && needs.paid) {
      setBox('review', 'You came from our free month card. Submit this form and we will review your application. If your business is approved, we will send you a private free month checkout link. Nothing is charged now.');
      path.value = 'review';
      result.value = 'free_month_offer';
      next.value = thanksStatusUrl('review');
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
  var payRecordedKey = '';
  var PAY_TIMEOUT_MS = 15000;

  function formSignature(form) {
    try {
      var fd = new FormData(form);
      var parts = [];
      fd.forEach(function (value, key) {
        if (key === '_honey' || key === '_honeypot') return;
        parts.push(key + '=' + String(value));
      });
      return parts.join('&');
    } catch (_) {
      return '';
    }
  }

  function sha256Hex(text) {
    if (!text || !window.crypto || !window.crypto.subtle || typeof TextEncoder !== 'function') {
      return Promise.resolve('');
    }
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ('0' + b.toString(16)).slice(-2);
      }).join('');
    }, function () {
      return '';
    });
  }

  function ensurePayError() {
    var existing = document.getElementById('paySubmitError');
    if (existing) return existing;
    var btn = document.getElementById('payContinue');
    var el = document.createElement('p');
    el.id = 'paySubmitError';
    el.tabIndex = -1;
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'assertive');
    el.hidden = true;
    el.style.marginTop = '12px';
    el.style.padding = '12px 14px';
    el.style.border = '2px solid #8A1C1C';
    el.style.borderRadius = '12px';
    el.style.background = '#FDECEC';
    el.style.color = '#6E1515';
    el.style.fontWeight = '600';
    if (btn && btn.parentNode) btn.parentNode.insertBefore(el, btn.nextSibling);
    else document.getElementById('applyForm').appendChild(el);
    return el;
  }

  function showPayError(message) {
    var el = ensurePayError();
    el.textContent = message;
    el.hidden = false;
    try { el.focus(); } catch (_) {}
  }

  function clearPayError() {
    var el = document.getElementById('paySubmitError');
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  function setPayButtonBusy(busy) {
    var btn = document.getElementById('payContinue');
    if (!btn) return;
    btn.disabled = !!busy;
    if (busy) btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
  }

  function resetPayButton() {
    paySubmitting = false;
    setPayButtonBusy(false);
  }

  function formSubmitSucceeded(statusOk, data) {
    if (!statusOk || !data || typeof data !== 'object') return false;
    return data.success === true || data.success === 'true';
  }

  function onPay() {
    var form = document.getElementById('applyForm');
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var ev = evaluate();
    if (ev.mode !== 'pay') return;
    var url = buildStripeUrl(ev.plan, ev.company, ev.trades);
    if (!url) {
      if (isYearly()) {
        showPayError('Yearly checkout is not available right now. No charge was made.');
        return;
      }
      // REM-6 placeholder: no Stripe URL yet. Mark payment-ready and submit (no charge).
      form.submit();
      return;
    }
    if (paySubmitting) return;
    paySubmitting = true;
    sha256Hex(formSignature(form)).then(function (signature) {
    if (!payRecordedKey) {
      try { payRecordedKey = sessionStorage.getItem('thp_apply_recorded') || ''; } catch (_) {}
    }
    if (payRecordedKey && signature && payRecordedKey === signature) {
      paySubmitting = false;
      window.location.href = url;
      return;
    }
    setPayButtonBusy(true);
    clearPayError();

    var action = form.getAttribute('action') || '';
    var ajaxUrl = action.indexOf('https://formsubmit.co/') === 0 && action.indexOf('/ajax/') === -1
      ? action.replace('https://formsubmit.co/', 'https://formsubmit.co/ajax/')
      : action;
    if (!ajaxUrl || typeof fetch !== 'function') {
      resetPayButton();
      showPayError('We could not send your application. Your entries are still here. Please try Continue to payment again.');
      return;
    }

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      if (controller) controller.abort();
    }, PAY_TIMEOUT_MS);

    var opts = {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(form)
    };
    if (controller) opts.signal = controller.signal;

    fetch(ajaxUrl, opts).then(function (response) {
      return response.json().then(function (data) {
        return { ok: response.ok, status: response.status, data: data };
      }, function () {
        return { ok: false, status: response.status, data: null };
      });
    }).then(function (result) {
      clearTimeout(timer);
      if (timedOut) {
        resetPayButton();
        showPayError('Sending your application took too long. Your entries are still here. Please try Continue to payment again.');
        return;
      }
      if (!formSubmitSucceeded(result.ok, result.data)) {
        resetPayButton();
        showPayError('We could not record your application. Your entries are still here. Please try Continue to payment again.');
        return;
      }
      payRecordedKey = signature;
      if (signature) {
        try { sessionStorage.setItem('thp_apply_recorded', signature); } catch (_) {}
      }
      window.location.href = url;
    }, function () {
      clearTimeout(timer);
      resetPayButton();
      if (timedOut) {
        showPayError('Sending your application took too long. Your entries are still here. Please try Continue to payment again.');
      } else {
        showPayError('We could not record your application. Your entries are still here. Please try Continue to payment again.');
      }
    });
    }, function () {
      resetPayButton();
      showPayError('We could not record your application. Your entries are still here. Please try Continue to payment again.');
    });
  }

  window.addEventListener('pageshow', function () {
    resetPayButton();
    restoreTradeSelection();
    if (typeof evaluate === 'function') evaluate();
  });

  function saveTradeSelection() {
    try {
      var trades = selectedTrades();
      sessionStorage.setItem('thp_apply_trades', JSON.stringify(trades));
    } catch (_) {}
  }

  function restoreTradeSelection() {
    var saved = [];
    try { saved = JSON.parse(sessionStorage.getItem('thp_apply_trades') || '[]'); } catch (_) { saved = []; }
    if (!saved || !saved.length) return;
    Array.prototype.forEach.call(document.querySelectorAll('#tradeGrid input[type="checkbox"]'), function (cb) {
      if (saved.indexOf(cb.value) !== -1) cb.checked = true;
    });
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
      input.addEventListener('change', function () { saveTradeSelection(); evaluate(); });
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

  // Free month card: apply.html?offer=freemonth records the offer in the submission so we know the applicant came from the card.
  var FREE_MONTH_OFFER = (new URLSearchParams(location.search).get('offer') || '').toLowerCase() === 'freemonth';
  function setupFreeMonthOffer() {
    if (!FREE_MONTH_OFFER) return;
    var form = document.getElementById('applyForm');
    if (!form) return;
    var input = form.querySelector('input[name="offer"]');
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'offer';
      form.appendChild(input);
    }
    input.value = 'freemonth';
    var subject = form.querySelector('input[name="_subject"]');
    if (subject && subject.value.indexOf('free month') === -1) subject.value = subject.value + ' (free month card)';
  }

  function init() {
    setupFreeMonthOffer();
    var plan = new URLSearchParams(location.search).get('plan');
    var sel = document.getElementById('desired_plan');
    var billing = document.getElementById('billing_period');
    if (billing) {
      billing.value = new URLSearchParams(location.search).get('billing') === 'yearly' ? 'yearly' : 'monthly';
      billing.addEventListener('change', function () { clearPayError(); evaluate(); });
    }
    if (plan && sel && sel.querySelector('option[value="' + plan + '"]')) sel.value = plan;
    setHint();
    updateBilling();
    if (sel) sel.addEventListener('change', function () { clearPayError(); setHint(); evaluate(); });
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
        restoreTradeSelection();
        evaluate();
      })
      .catch(function () {
        renderTrades();
        restoreTradeSelection();
        evaluate();
      });
  }

  window.THPApply = { findCompany: findCompany, evaluate: evaluate, digits: digits, normName: normName, slugRef: slugRef, buildStripeUrl: buildStripeUrl, market: MARKET };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
