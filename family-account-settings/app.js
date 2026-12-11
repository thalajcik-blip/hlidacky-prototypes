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
    if (guardLeave(stack.concat(name))) return;
    stack.push(name);
    sync();
    var back = screens[name].querySelector('[data-back]');
    if (back) back.focus({ preventScroll: true });
  }

  // Leaving a screen whose form has unsaved changes asks first; `force`
  // skips the check once the user has chosen to save or discard.
  function back(force) {
    if (stack.length < 2) return;
    if (force !== true && guardLeave(stack.slice(0, -1))) return;
    var leaving = stack.pop();
    sync();
    var trigger = screens[top()].querySelector('[data-open="' + leaving + '"]');
    if (trigger) trigger.focus({ preventScroll: true });
  }

  function stackFromHash() {
    return ['account'].concat(location.hash.replace(/^#/, '').split('/').filter(function (n) {
      return screens[n] && n !== 'account';
    }));
  }

  function restoreFromHash(instant) {
    var next = stackFromHash();
    if (instant !== true) {
      // Browser back/forward or an edited URL: same unsaved-changes check
      // as the in-app back button. Put the URL back while the user decides.
      if (guardLeave(next)) { sync(); return; }
      stack = next;
      sync();
      return;
    }
    stack = next;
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
    if (pendingConfirmation && document.getElementById('confirmSheet').classList.contains('is-open')) {
      var c = confirmations[pendingConfirmation];
      pendingConfirmation = null;
      if (c.onDismiss) c.onDismiss();
    }
    phone.querySelectorAll('[data-sheet].is-open').forEach(function (sheet) {
      sheet.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      closed = true;
    });
    if (closed && lastFocus) lastFocus.focus({ preventScroll: true });
    return closed;
  }

  /* ---------- Unsaved changes ----------
     Each form is snapshotted when the page loads and after every save;
     a form differing from its snapshot is dirty. */
  var saved = {};

  function snapshot(form) {
    return Array.prototype.map.call(form.elements, function (el) {
      return el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value;
    });
  }

  function isDirty(form) {
    return JSON.stringify(snapshot(form)) !== JSON.stringify(saved[form.id]);
  }

  function restore(form) {
    var values = saved[form.id];
    Array.prototype.forEach.call(form.elements, function (el, i) {
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = values[i];
      else if (el.tagName !== 'BUTTON') el.value = values[i];
    });
    if (form.id === 'basicForm') {
      setLanguage(phone.querySelector('[data-language-input]').value);
      phoneInput.dispatchEvent(new Event('input'));
    }
  }

  function formOf(name) {
    return screens[name] && screens[name].querySelector('[data-save-form]');
  }

  // Returns true (and asks) when moving to `nextStack` would take the user
  // away from a screen with unsaved changes — closing it, or covering it
  // with another screen (e.g. Basic information → Account settings).
  var pendingLeave = null;

  function guardLeave(nextStack) {
    var nextTop = nextStack[nextStack.length - 1];
    var leaving = stack.filter(function (name) {
      return nextStack.indexOf(name) === -1 || (name === top() && name !== nextTop);
    });
    var dirty = leaving.map(formOf).filter(function (form) { return form && isDirty(form); });
    if (!dirty.length) return false;
    pendingLeave = { stack: nextStack, forms: dirty };
    confirm('leave');
    return true;
  }

  function finishLeave(save) {
    var leave = pendingLeave;
    pendingLeave = null;
    if (!leave) return;
    leave.forms.forEach(function (form) {
      if (save) form.requestSubmit();
      else restore(form);
    });
    stack = leave.stack;
    sync();
  }

  /* ---------- Confirmations ---------- */
  var confirmations = {
    logout: {
      title: 'Log out?',
      copy: 'You can log back in anytime with your e-mail or Google account.',
      action: 'Log out',
      doodle: 'logout',
      onAction: function () { stack = ['account']; sync(); showToast('You have been logged out'); }
    },
    delete: {
      title: 'Delete account?',
      copy: 'This permanently removes your profile, messages and saved information. It can’t be undone.',
      action: 'Delete account',
      doodle: 'logout',
      onAction: function () { stack = ['account']; sync(); showToast('Your account has been deleted'); }
    },
    leave: {
      title: 'Unsaved changes',
      copy: 'You’ve made changes that aren’t saved yet. Do you want to save them before leaving?',
      action: 'Save changes',
      secondary: 'Discard',
      doodle: 'leave',
      onAction: function () { finishLeave(true); },
      onSecondary: function () { finishLeave(false); },
      // Closing the sheet any other way keeps the user on the screen.
      onDismiss: function () { pendingLeave = null; }
    }
  };
  var pendingConfirmation = null;

  function confirm(kind) {
    var c = confirmations[kind];
    pendingConfirmation = kind;
    document.getElementById('confirmTitle').textContent = c.title;
    document.getElementById('confirmCopy').textContent = c.copy;
    document.getElementById('confirmAction').textContent = c.action;
    document.getElementById('confirmAction').classList.toggle('sheet-button--save', kind === 'leave');
    document.getElementById('confirmSecondary').textContent = c.secondary || 'Cancel';
    phone.querySelectorAll('[data-doodle]').forEach(function (d) { d.hidden = d.dataset.doodle !== c.doodle; });
    openSheet('confirmSheet');
  }

  function resolveConfirmation(handler) {
    var c = confirmations[pendingConfirmation];
    pendingConfirmation = null;
    closeSheets();
    if (c && c[handler]) c[handler]();
  }

  document.getElementById('confirmAction').addEventListener('click', function () { resolveConfirmation('onAction'); });
  document.getElementById('confirmSecondary').addEventListener('click', function () {
    resolveConfirmation(confirmations[pendingConfirmation] && confirmations[pendingConfirmation].onSecondary ? 'onSecondary' : 'onDismiss');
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

  function setLanguage(language) {
    phone.querySelectorAll('[data-language]').forEach(function (o) {
      var selected = o.dataset.language === language;
      o.classList.toggle('is-selected', selected);
      o.setAttribute('aria-selected', String(selected));
    });
    phone.querySelector('[data-language-value]').textContent = language;
    phone.querySelector('[data-language-input]').value = language;
  }

  phone.querySelectorAll('[data-language]').forEach(function (option) {
    option.addEventListener('click', function () {
      setLanguage(option.dataset.language);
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
      saved[form.id] = snapshot(form);
      showToast('Your configuration updates are saved');
    });
    saved[form.id] = snapshot(form);
  });

  // Leaving the page itself (reload, closing the tab, browser back — the
  // screen stack uses replaceState, so back exits the prototype) gets the
  // browser's own unsaved-changes prompt.
  window.addEventListener('beforeunload', function (event) {
    var dirty = Array.prototype.some.call(phone.querySelectorAll('[data-save-form]'), isDirty);
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = '';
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
