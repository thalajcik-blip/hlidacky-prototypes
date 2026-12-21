// Family Membership Cancellation v4 — v3 simplified after UX copy review.
//
//   membership ──Cancel membership──▶ wizard: personal step ──Continue to
//   cancel──▶ when will you need us again ──Continue to cancel──▶ losses
//   ──Cancel membership──▶ done
//
// The personal step depends on the family (Prototype settings → Family):
//   active  — has booked with us: what they achieved together
//   trying  — contacted sitters but never booked: you're close
//   barely  — nobody replied: our team gets back to them
// The only offers are a pause and help from our team. The reason is asked
// last, optionally, once the membership is already cancelled.
(function () {
  'use strict';

  var phone = document.getElementById('phone');
  var membership = phone.querySelector('[data-screen="membership"]');
  var wizard = phone.querySelector('[data-screen="wizard"]');
  var bar = wizard.querySelector('.progress');
  var steps = {};
  wizard.querySelectorAll('[data-step]').forEach(function (el) {
    steps[el.dataset.step] = el;
  });

  var FAMILIES = [
    { id: 'active', name: 'Active family', text: '8 months, 9 bookings. Sees what you have done together.' },
    { id: 'trying', name: 'Trying it out', text: 'Contacted sitters, never booked. Sees how close they are.' },
    { id: 'barely', name: 'Barely started', text: 'No sitter replied. Offered help from our team.' }
  ];
  var params = new URLSearchParams(window.location.search);
  var family = FAMILIES.some(function (f) { return f.id === params.get('family'); }) ? params.get('family') : 'active';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var open = false;      // is the wizard in front of the membership page?
  var step = family;     // the wizard step showing
  var cancelled = false; // reached "Your membership is cancelled"
  var busy = false;

  function setBar(value, instant) {
    if (instant) {
      // Apply without a transition, commit it, then re-enable the transition.
      bar.classList.add('is-instant');
      bar.style.setProperty('--progress', value);
      getComputedStyle(bar, '::before').transform;
      bar.classList.remove('is-instant');
    } else {
      bar.style.setProperty('--progress', value);
    }
  }

  // ---------- Opening and closing the wizard ----------
  function slideScreen(to, from, inFrom, outTo, inFront, done) {
    to.classList.add('is-open');
    to.setAttribute('aria-hidden', 'false');
    from.setAttribute('aria-hidden', 'true');
    to.style.zIndex = inFront ? 2 : 1;
    from.style.zIndex = inFront ? 1 : 2;
    function finish() {
      from.classList.remove('is-open');
      from.style.zIndex = to.style.zIndex = '';
      busy = false;
      if (done) done();
    }
    if (reduceMotion) { finish(); return; }
    busy = true;
    var opts = { duration: 380, easing: EASE };
    to.animate([{ transform: inFrom }, { transform: 'none' }], opts);
    from.animate([{ transform: 'none' }, { transform: outTo }], opts).onfinish = finish;
  }

  function openWizard() {
    if (busy || open) return;
    open = true;
    Object.keys(steps).forEach(function (key) { steps[key].hidden = key !== family; });
    step = family;
    setBar(steps[family].dataset.progress, true);
    steps[family].querySelector('.modal__body').scrollTop = 0;
    slideScreen(wizard, membership, 'translate3d(0, 100%, 0)', 'none', true);
  }

  function closeWizard(toast) {
    if (busy || !open) return;
    open = false;
    slideScreen(membership, wizard, 'none', 'translate3d(0, 100%, 0)', false);
    if (toast) setTimeout(function () { showToast(toast); }, reduceMotion ? 0 : 300);
  }

  // ---------- Moving between steps ----------
  function goTo(name) {
    if (busy || name === step) return;
    var from = steps[step];
    var to = steps[name];
    step = name;

    to.querySelector('.modal__body').scrollTop = 0;
    to.hidden = false;
    setBar(to.dataset.progress);

    function done() {
      from.hidden = true;
      to.style.zIndex = '';
      busy = false;
    }
    if (reduceMotion) { done(); return; }
    busy = true;
    to.style.zIndex = 1;
    var opts = { duration: 320, easing: EASE };
    to.animate([{ transform: 'translate3d(100%, 0, 0)' }, { transform: 'none' }], opts);
    from.animate([{ transform: 'none' }, { transform: 'translate3d(-24%, 0, 0)' }], opts).onfinish = done;
  }

  // ---------- Toast ----------
  var toast = document.getElementById('toast');
  var toastMessage = document.getElementById('toastMessage');
  var toastTimer = null;
  function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('is-visible');
    toast.setAttribute('aria-hidden', 'false');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
      toast.setAttribute('aria-hidden', 'true');
    }, 3200);
  }

  // ---------- Membership status ----------
  var pill = phone.querySelector('[data-status-pill]');
  var statusText = phone.querySelector('[data-status-text]');
  var openFlowLink = phone.querySelector('[data-open-flow]');
  var resetLink = phone.querySelector('[data-reset]');
  var planName = phone.querySelector('.plan-card__name');

  var OUTCOMES = {
    'paused-jan': { pill: 'Paused', cls: 'is-paused', text: 'Paused until 31 Jan 2027 · then 677 Kč / month', toast: 'Membership paused until 31 Jan 2027' },
    'paused-jun': { pill: 'Paused', cls: 'is-paused', text: 'Paused until 1 Jun 2027 · then 677 Kč / month', toast: 'Membership paused until 1 Jun 2027' },
    'paused-sep': { pill: 'Paused', cls: 'is-paused', text: 'Paused until 1 Sep 2027 · then 677 Kč / month', toast: 'Membership paused until 1 Sep 2027' },
    'paused-3m': { pill: 'Paused', cls: 'is-paused', text: 'Paused until 12 Apr 2027 · then 677 Kč / month', toast: 'Membership paused for 3 months' },
    help: { pill: 'Active', cls: '', text: '677 Kč / month · renews on 12 Jan 2027', toast: 'We’ll contact you within 2 working days' },
    cancelled: { pill: 'Cancelled', cls: 'is-cancelled', text: 'Active until 12 Jan 2027 · no further payments', toast: null }
  };

  function setStatus(key) {
    var o = OUTCOMES[key];
    pill.textContent = o.pill;
    pill.className = 'status-pill ' + o.cls;
    statusText.textContent = o.text;
    planName.textContent = o.plan || 'Monthly';
    openFlowLink.hidden = key === 'cancelled';
    resetLink.hidden = false;
  }

  function applyOutcome(key) {
    setStatus(key);
    closeWizard(OUTCOMES[key].toast);
  }

  function resetDemo() {
    cancelled = false;
    pill.textContent = 'Active';
    pill.className = 'status-pill';
    statusText.textContent = '677 Kč / month · renews on 12 Jan 2027';
    planName.textContent = 'Monthly';
    openFlowLink.hidden = false;
    resetLink.hidden = true;
    phone.querySelectorAll('input[type=radio]').forEach(function (i) { i.checked = false; });
    updateWhenOffer();
    updateReasonOffer();
  }

  // ---------- When will you need us again: the offer follows the answer ----------
  var WHEN_OFFERS = {
    soon: { title: 'Pause until 31 Jan 2027', text: 'No payments until then. Your sitters, chats and 400 Kč in credits stay.', cta: 'Pause until 31 Jan 2027', accept: 'paused-jan' },
    summer: { title: 'Pause until 1 Jun 2027', text: 'No payments until summer. We’ll remind you a week before it ends.', cta: 'Pause until 1 Jun 2027', accept: 'paused-jun' },
    school: { title: 'Pause until 1 Sep 2027', text: 'No payments until school starts. We’ll remind you a week before it ends.', cta: 'Pause until 1 Sep 2027', accept: 'paused-sep' },
    unsure: { title: 'Pause for 3 months', text: 'No payments until 12 Apr 2027. We’ll check in before it ends, and you can resume anytime.', cta: 'Pause for 3 months', accept: 'paused-3m' }
    // never: no offer, "Continue to cancel" is the way on
  };
  var whenOffer = phone.querySelector('[data-when-offer]');
  var whenTitle = phone.querySelector('[data-when-title]');
  var whenText = phone.querySelector('[data-when-text]');
  var whenCta = phone.querySelector('[data-when-cta]');

  function updateWhenOffer() {
    var picked = phone.querySelector('input[name=when]:checked');
    var offer = picked && WHEN_OFFERS[picked.value];
    var wasHidden = whenOffer.hidden;
    whenOffer.hidden = !offer;
    if (!offer) return;
    whenTitle.textContent = offer.title;
    whenText.textContent = offer.text;
    whenCta.textContent = offer.cta;
    whenCta.dataset.accept = offer.accept;
    if (wasHidden) {
      whenOffer.classList.remove('is-entering');
      void whenOffer.offsetWidth;
      whenOffer.classList.add('is-entering');
      // Bring the new card into view on short screens.
      var body = steps.when.querySelector('.modal__body');
      var overflow = whenOffer.offsetTop + whenOffer.offsetHeight - (body.scrollTop + body.clientHeight);
      if (overflow > 0) body.scrollBy({ top: overflow + 8, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }
  phone.querySelectorAll('input[name=when]').forEach(function (input) {
    input.addEventListener('change', updateWhenOffer);
  });

  // ---------- Done: an optional reason, help if no sitter fitted ----------
  // The chips come in a fresh random order each time; "Something else" last.
  var chipList = phone.querySelector('.chips');
  var reasonOffer = phone.querySelector('[data-reason-offer]');
  var contactBtn = phone.querySelector('[data-contact]');
  function shuffleReasons() {
    var items = Array.prototype.slice.call(chipList.children);
    var last = items.filter(function (el) { return el.querySelector('input[value=other]'); });
    var rest = items.filter(function (el) { return last.indexOf(el) === -1; });
    for (var i = rest.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = rest[i]; rest[i] = rest[j]; rest[j] = t;
    }
    rest.concat(last).forEach(function (el) { chipList.appendChild(el); });
  }
  function updateReasonOffer() {
    var picked = phone.querySelector('input[name=reason]:checked');
    var show = !!picked && picked.value === 'sitter';
    if (show && reasonOffer.hidden) {
      reasonOffer.classList.remove('is-entering');
      void reasonOffer.offsetWidth;
      reasonOffer.classList.add('is-entering');
    }
    reasonOffer.hidden = !show;
    contactBtn.disabled = false;
    contactBtn.textContent = 'Yes, contact me';
    if (show) {
      var body = steps.done.querySelector('.modal__body');
      var overflow = reasonOffer.offsetTop + reasonOffer.offsetHeight - (body.scrollTop + body.clientHeight);
      if (overflow > 0) body.scrollBy({ top: overflow + 8, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }
  phone.querySelectorAll('input[name=reason]').forEach(function (input) {
    input.addEventListener('change', updateReasonOffer);
  });

  // ---------- Family type, picked in Prototype settings ----------
  function setFamily(id) {
    family = id;
    var url = new URL(window.location.href);
    url.searchParams.set('family', id);
    window.history.replaceState(null, '', url);
    if (open) closeWizard(null);
  }
  window.PROTO_SETTINGS_EXTRA = [{
    name: 'family',
    legend: 'Family',
    options: FAMILIES,
    value: function () { return family; },
    badge: function () { return FAMILIES.filter(function (f) { return f.id === family; })[0].name; },
    onChange: setFamily
  }];

  // ---------- Generic actions ----------
  function close(withToast) {
    // Once cancelled, leaving the wizard lands on the cancelled status.
    if (cancelled) { setStatus('cancelled'); closeWizard(null); return; }
    closeWizard(withToast ? 'Your membership stays active' : null);
  }

  phone.addEventListener('click', function (event) {
    var el = event.target.closest('button');
    if (!el || el.disabled) return;

    if (el.hasAttribute('data-open-flow')) {
      openWizard();
    } else if (el.hasAttribute('data-close')) {
      close(el.textContent.trim() !== '');
    } else if (el.hasAttribute('data-next')) {
      goTo('when');
    } else if (el.hasAttribute('data-lose')) {
      goTo('losses');
    } else if (el.hasAttribute('data-cancel')) {
      cancelled = true;
      shuffleReasons();
      goTo('done');
    } else if (el.hasAttribute('data-contact')) {
      el.disabled = true;
      el.textContent = 'We’ll be in touch';
      showToast('We’ll contact you within 2 working days');
    } else if (el.dataset.accept) {
      applyOutcome(el.dataset.accept);
    } else if (el.hasAttribute('data-talk')) {
      showToast('Chat with our support isn’t part of this prototype');
    } else if (el.dataset.toast) {
      showToast(el.dataset.toast + ' — not part of this prototype');
    } else if (el.hasAttribute('data-reset')) {
      resetDemo();
      showToast('Demo restarted');
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && open && !document.querySelector('dialog[open]')) close(false);
  });
})();
