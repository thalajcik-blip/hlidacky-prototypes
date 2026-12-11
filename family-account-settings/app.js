(function () {
  'use strict';

  var phone = document.getElementById('phone');
  var screens = {};
  phone.querySelectorAll('[data-screen]').forEach(function (el) {
    screens[el.dataset.screen] = el;
  });

  /* ---------- Navigation stack ----------
     Account is the root and stays open underneath; every other screen
     slides in over the previous one. The URL hash mirrors the top screen
     so a reload (or a link from the hub) lands on the same page. */
  var stack = ['account'];

  function top() { return stack[stack.length - 1]; }

  function sync() {
    Object.keys(screens).forEach(function (name) {
      var el = screens[name];
      var index = stack.indexOf(name);
      var open = index !== -1;
      el.classList.toggle('is-open', open);
      el.classList.toggle('is-covered', open && index < stack.length - 1);
      el.setAttribute('aria-hidden', String(name !== top()));
      el.inert = name !== top();
    });
    var hash = stack.length > 1 ? '#' + stack.slice(1).join('/') : ' ';
    history.replaceState(null, '', hash === ' ' ? location.pathname : hash);
  }

  function open(name) {
    if (!screens[name] || name === top()) return;
    closeSheets();
    stack.push(name);
    sync();
    var back = screens[name].querySelector('[data-back]');
    if (back) back.focus({ preventScroll: true });
  }

  function back() {
    if (stack.length < 2) return;
    var leaving = stack.pop();
    sync();
    var trigger = screens[top()].querySelector('[data-open="' + leaving + '"]');
    if (trigger) trigger.focus({ preventScroll: true });
  }

  function restoreFromHash(instant) {
    var names = location.hash.replace(/^#/, '').split('/').filter(function (n) {
      return screens[n] && n !== 'account';
    });
    stack = ['account'].concat(names);
    if (instant !== true) { sync(); return; }
    // First paint jumps straight to the linked screen without animating.
    phone.querySelectorAll('.screen').forEach(function (el) { el.style.transition = 'none'; });
    sync();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        phone.querySelectorAll('.screen').forEach(function (el) { el.style.transition = ''; });
      });
    });
  }

  /* ---------- Toast ---------- */
  var toast = document.getElementById('toast');
  var toastMessage = document.getElementById('toastMessage');
  var toastTimer = null;

  function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.add('is-visible');
    toast.setAttribute('aria-hidden', 'false');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 3200);
  }

  function hideToast() {
    toast.classList.remove('is-visible');
    toast.setAttribute('aria-hidden', 'true');
  }

  /* ---------- Bottom sheets ---------- */
  var lastFocus = null;

  function openSheet(id) {
    var sheet = document.getElementById(id);
    if (!sheet) return;
    lastFocus = document.activeElement;
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    var panel = sheet.querySelector('[role="dialog"], [role="alertdialog"]');
    if (panel) setTimeout(function () { panel.focus({ preventScroll: true }); }, 50);
  }

  function closeSheets() {
    var closed = false;
    phone.querySelectorAll('[data-sheet].is-open').forEach(function (sheet) {
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      closed = true;
    });
    if (closed && lastFocus) lastFocus.focus({ preventScroll: true });
    return closed;
  }

  /* ---------- Confirmations ---------- */
  var confirmations = {
    logout: {
      title: 'Log out?',
      copy: 'You can log back in anytime with your e-mail or Google account.',
      action: 'Log out',
      done: 'You have been logged out'
    },
    delete: {
      title: 'Delete account?',
      copy: 'This permanently removes your profile, messages and saved information. It can’t be undone.',
      action: 'Delete account',
      done: 'Your account has been deleted'
    }
  };
  var pendingConfirmation = null;

  function confirm(kind) {
    var c = confirmations[kind];
    pendingConfirmation = kind;
    document.getElementById('confirmTitle').textContent = c.title;
    document.getElementById('confirmCopy').textContent = c.copy;
    document.getElementById('confirmAction').textContent = c.action;
    openSheet('confirmSheet');
  }

  document.getElementById('confirmAction').addEventListener('click', function () {
    var c = confirmations[pendingConfirmation];
    closeSheets();
    if (!c) return;
    stack = ['account'];
    sync();
    showToast(c.done);
  });

  /* ---------- Basic information ---------- */
  var phoneField = document.getElementById('phoneField');
  var phoneInput = document.getElementById('phoneInput');
  var confirmedNumber = phoneInput.value.replace(/\s/g, '');

  // Changing the number drops the "confirmed" badge and offers SMS
  // confirmation instead (Figma 608:6706); restoring it brings it back.
  phoneInput.addEventListener('input', function () {
    phoneField.classList.toggle('is-unconfirmed', phoneInput.value.replace(/\s/g, '') !== confirmedNumber);
  });

  phone.querySelector('[data-confirm-phone]').addEventListener('click', function () {
    showToast('We’ve sent a confirmation code to +420 ' + phoneInput.value.trim());
  });

  var nameInput = phone.querySelector('[data-name-input]');
  phone.querySelector('[data-remove-photo]').addEventListener('click', function () {
    showToast('Profile photo removed');
  });

  phone.querySelectorAll('[data-language]').forEach(function (option) {
    option.addEventListener('click', function () {
      phone.querySelectorAll('[data-language]').forEach(function (o) {
        var selected = o === option;
        o.classList.toggle('is-selected', selected);
        o.setAttribute('aria-selected', String(selected));
      });
      phone.querySelector('[data-language-value]').textContent = option.dataset.language;
      closeSheets();
    });
  });

  phone.querySelectorAll('[data-save-form]').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (form.id === 'basicForm') {
        var name = nameInput.value.trim() || 'Eva Nováková';
        phone.querySelector('[data-user-name]').textContent = name;
        phone.querySelectorAll('[data-avatar]').forEach(function (img) { img.alt = name; });
      }
      showToast('Your configuration updates are saved');
    });
  });

  /* ---------- Delegated clicks ---------- */
  phone.addEventListener('click', function (event) {
    var el = event.target.closest('button');
    if (!el || el.disabled) return;
    if (el.dataset.open) open(el.dataset.open);
    else if (el.hasAttribute('data-back')) back();
    else if (el.dataset.openSheet) openSheet(el.dataset.openSheet);
    else if (el.hasAttribute('data-close-sheet')) closeSheets();
    else if (el.dataset.confirm) confirm(el.dataset.confirm);
    else if (el.dataset.share) { closeSheets(); showToast('Invite shared via ' + el.dataset.share); }
    else if (el.dataset.toast) showToast(el.dataset.toast);
    else if (el.hasAttribute('data-close-toast')) hideToast();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (!closeSheets()) back();
  });

  window.addEventListener('hashchange', function () { restoreFromHash(false); });
  restoreFromHash(true);
})();
