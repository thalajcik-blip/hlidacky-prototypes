// Family Membership Cancellation v2 — one continuous wizard.
//
//   membership ──Cancel membership──▶ wizard: reason ──Continue to cancel──▶
//   counter-offer ──accept──▶ membership (paused / switched / helped)
//   counter-offer ──Continue to cancel──▶ losses ──Cancel membership──▶ done
//
// "Something else" skips the counter-offer and goes straight to the losses.
// The wizard is one screen: its header and progress bar stay put while the
// step panels below them slide over each other.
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

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var open = false;      // is the wizard in front of the membership page?
  var step = 'reason';   // the wizard step showing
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
    shuffleReasons();
    Object.keys(steps).forEach(function (key) { steps[key].hidden = key !== 'reason'; });
    step = 'reason';
    setBar(steps.reason.dataset.progress, true);
    steps.reason.querySelector('.modal__body').scrollTop = 0;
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
    'paused-3m': { pill: 'Paused', cls: 'is-paused', text: 'Paused until 12 Apr 2027 · then 677 Kč / month', toast: 'Membership paused for 3 months' },
    paused: { pill: 'Paused', cls: 'is-paused', text: 'Paused until 14 Mar 2027 · then 677 Kč / month', toast: 'Membership paused until 14 Mar' },
    help: { pill: 'Active', cls: '', text: '1 month free · next payment on 12 Feb 2027', toast: 'We’ll contact you within 2 working days' },
    switched: { pill: 'Active', cls: '', plan: 'Quarterly', text: '349 Kč / month · starts on 12 Jan 2027', toast: 'You’ll switch to Quarterly on 12 Jan 2027' },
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
    phone.querySelectorAll('input[type=radio][name=reason], input[type=checkbox]').forEach(function (i) { i.checked = false; });
    phone.querySelectorAll('textarea').forEach(function (t) { t.value = ''; });
    phone.querySelector('input[name=plan][value=current]').checked = true;
    updatePlanCta();
    continueBtn.disabled = true;
  }

  // ---------- Reason ----------
  // The reasons come in a fresh random order each time the flow opens, so
  // none gets picked just for being first; "Something else" stays last.
  var reasonList = phone.querySelector('[role=radiogroup][aria-label="Main reason"]');
  function shuffleReasons() {
    var items = Array.prototype.slice.call(reasonList.children);
    var last = items.filter(function (el) { return el.querySelector('input[value=other]'); });
    var rest = items.filter(function (el) { return last.indexOf(el) === -1; });
    for (var i = rest.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = rest[i]; rest[i] = rest[j]; rest[j] = t;
    }
    rest.concat(last).forEach(function (el) { reasonList.appendChild(el); });
  }
  var continueBtn = phone.querySelector('[data-continue]');
  phone.querySelectorAll('input[name=reason]').forEach(function (input) {
    input.addEventListener('change', function () { continueBtn.disabled = false; });
  });
  continueBtn.addEventListener('click', function () {
    var picked = phone.querySelector('input[name=reason]:checked');
    if (picked) goTo(picked.value === 'other' ? 'losses' : picked.value);
  });

  // ---------- It's too expensive: CTA follows the selected plan ----------
  var planCta = phone.querySelector('[data-plan-cta]');
  function updatePlanCta() {
    var cheaper = phone.querySelector('input[name=plan]:checked').value === 'cheaper';
    planCta.textContent = cheaper ? 'Switch to Quarterly' : 'Pause until 14 Mar';
    planCta.dataset.accept = cheaper ? 'switched' : 'paused';
  }
  phone.querySelectorAll('input[name=plan]').forEach(function (input) {
    input.addEventListener('change', updatePlanCta);
  });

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
    } else if (el.hasAttribute('data-lose')) {
      goTo('losses');
    } else if (el.hasAttribute('data-cancel')) {
      cancelled = true;
      goTo('done');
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
