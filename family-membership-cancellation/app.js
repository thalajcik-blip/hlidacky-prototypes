// Family Membership Cancellation — screen flow.
//
//   membership ──Cancel membership──▶ reason ──Continue──▶ counter-offer
//   counter-offer ──accept──▶ membership (paused / switched / helped)
//   counter-offer ──Cancel membership──▶ lose-credits ▶ lose-chats
//                 ▶ lose-insurance ▶ recap ──Cancel membership──▶ membership
//
// "Something else" skips the counter-offer and goes straight to the losses.
(function () {
  'use strict';

  var phone = document.getElementById('phone');
  var screens = {};
  phone.querySelectorAll('.screen').forEach(function (el) {
    screens[el.dataset.screen] = el;
  });

  // The losses wizard and its recap are one screen with a step panel each;
  // a step name stands for the wizard screen showing that panel.
  var wizard = screens.wizard;
  var wizardBar = wizard.querySelector('.progress');
  var steps = {};
  wizard.querySelectorAll('[data-step]').forEach(function (el) {
    steps[el.dataset.step] = el;
  });
  function screenOf(name) { return steps[name] ? wizard : screens[name]; }

  // Show one step panel at once, with no animation.
  function setStep(name) {
    Object.keys(steps).forEach(function (key) { steps[key].hidden = key !== name; });
    wizardBar.classList.add('is-instant');
    wizardBar.style.setProperty('--progress', steps[name].dataset.progress);
    getComputedStyle(wizardBar, '::before').transform; // commit before re-enabling the transition
    wizardBar.classList.remove('is-instant');
    steps[name].querySelector('.modal__body').scrollTop = 0;
  }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = 'membership';
  var busy = false;

  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var TRANSITIONS = {
    // The flow opens over the membership page like a full-screen modal.
    up: { inFrom: 'translate3d(0, 100%, 0)', outTo: 'translate3d(0, 0, 0)', inFront: true },
    down: { inFrom: 'translate3d(0, 0, 0)', outTo: 'translate3d(0, 100%, 0)', inFront: false },
    forward: { inFrom: 'translate3d(100%, 0, 0)', outTo: 'translate3d(-24%, 0, 0)', inFront: true }
  };

  function show(name, kind) {
    if (busy || name === current) return;
    if (steps[name] && steps[current]) { showStep(name); return; }
    var from = screenOf(current);
    var to = screenOf(name);
    var t = TRANSITIONS[kind];
    current = name;
    if (steps[name]) setStep(name);

    to.classList.add('is-open');
    to.setAttribute('aria-hidden', 'false');
    from.setAttribute('aria-hidden', 'true');
    to.style.zIndex = t.inFront ? 2 : 1;
    from.style.zIndex = t.inFront ? 1 : 2;
    var body = to.querySelector('.modal__body');
    if (body) body.scrollTop = 0;

    function done() {
      from.classList.remove('is-open');
      from.style.zIndex = to.style.zIndex = '';
      busy = false;
    }

    if (reduceMotion) { done(); return; }
    busy = true;
    var opts = { duration: kind === 'forward' ? 320 : 380, easing: EASE };
    to.animate([{ transform: t.inFrom }, { transform: 'none' }], opts);
    from.animate([{ transform: 'none' }, { transform: t.outTo }], opts).onfinish = done;
  }

  // Between two wizard steps the header and progress bar stay still: the
  // next panel slides in over the previous one, which drifts left, and the
  // bar fills up to the new step. Both panels live in the same visible
  // screen, so nothing is hidden, shown or made transparent mid-animation.
  function showStep(name) {
    var from = steps[current];
    var to = steps[name];
    current = name;

    to.querySelector('.modal__body').scrollTop = 0;
    to.hidden = false;
    wizardBar.style.setProperty('--progress', to.dataset.progress);

    function done() {
      from.hidden = true;
      to.style.zIndex = '';
      busy = false;
    }

    if (reduceMotion) { done(); return; }
    busy = true;
    to.style.zIndex = 1;
    var opts = { duration: 320, easing: EASE };
    to.animate([{ transform: TRANSITIONS.forward.inFrom }, { transform: 'none' }], opts);
    from.animate([{ transform: 'none' }, { transform: TRANSITIONS.forward.outTo }], opts).onfinish = done;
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
    'paused-3m': { pill: 'Paused', cls: 'is-paused', text: 'Paused until 16 Mar 2027 · then 677 Kč / month', toast: 'Membership paused for 3 months' },
    paused: { pill: 'Paused', cls: 'is-paused', text: 'Paused until 14 Mar 2027 · then 677 Kč / month', toast: 'Membership paused until 14 Mar' },
    help: { pill: 'Active', cls: '', text: '2 weeks free · next payment on 26 Jan 2027', toast: 'We’ll contact you within 2 working days' },
    switched: { pill: 'Active', cls: '', plan: 'Quarterly', text: '349 Kč / month · starts on 12 Jan 2027', toast: 'You’ll switch to Quarterly on 12 Jan 2027' },
    cancelled: { pill: 'Cancelled', cls: 'is-cancelled', text: 'Active until 12 Jan 2027 · no further payments', toast: 'Membership cancelled. It stays active until 12 Jan 2027.' }
  };

  function applyOutcome(key) {
    var o = OUTCOMES[key];
    pill.textContent = o.pill;
    pill.className = 'status-pill ' + o.cls;
    statusText.textContent = o.text;
    planName.textContent = o.plan || 'Monthly';
    openFlowLink.hidden = key === 'cancelled';
    resetLink.hidden = false;
    show('membership', 'down');
    setTimeout(function () { showToast(o.toast); }, reduceMotion ? 0 : 300);
  }

  function resetDemo() {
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
    if (!picked) return;
    show(picked.value === 'other' ? 'lose-credits' : picked.value, 'forward');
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
  phone.addEventListener('click', function (event) {
    var el = event.target.closest('button');
    if (!el || el.disabled) return;

    if (el.hasAttribute('data-open-flow')) {
      if (current === 'membership' && !busy) shuffleReasons();
      show('reason', 'up');
    } else if (el.hasAttribute('data-close')) {
      show('membership', 'down');
      if (current === 'membership' && el.textContent.trim() !== '') {
        setTimeout(function () { showToast('Your membership stays active'); }, reduceMotion ? 0 : 300);
      }
    } else if (el.hasAttribute('data-lose')) {
      show('lose-credits', 'forward');
    } else if (el.dataset.next) {
      show(el.dataset.next, 'forward');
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
    if (event.key === 'Escape' && current !== 'membership' && !document.querySelector('dialog[open]')) show('membership', 'down');
  });
})();
