// Prototype only: settings for switching between versions of the flow.
//
// Each version is its own page; <html data-version> names the one loaded.
// The dialog opens from the button beside the phone on desktop and from the
// "Prototype settings" link on the membership page (the only way on phones,
// where the phone fills the screen).
(function () {
  'use strict';

  var VERSIONS = [
    {
      id: 'v1',
      href: '/family-membership-cancellation/',
      name: 'v1 · Separate screens',
      text: 'Reason and counter-offer as modals, then the losses one step at a time and a recap.'
    },
    {
      id: 'v2',
      href: '/family-membership-cancellation/v2/',
      name: 'v2 · One wizard',
      text: 'Reason, counter-offer, losses and confirmation in one continuous wizard with a progress bar.'
    }
  ];
  var current = document.documentElement.dataset.version || 'v1';

  var options = VERSIONS.map(function (v) {
    return '<label class="setting-option">' +
      '<input type="radio" name="proto-version" value="' + v.id + '"' + (v.id === current ? ' checked autofocus' : '') + '>' +
      '<span><strong>' + v.name + '</strong><small>' + v.text + '</small></span>' +
      '</label>';
  }).join('');

  var dialog = document.createElement('dialog');
  dialog.className = 'proto-settings';
  dialog.setAttribute('aria-labelledby', 'proto-settings-title');
  dialog.innerHTML =
    '<form method="dialog">' +
      '<div class="proto-settings__head">' +
        '<h2 id="proto-settings-title">Prototype settings</h2>' +
        '<button class="proto-settings__close" value="cancel" aria-label="Close"><i class="fa-light fa-xmark" aria-hidden="true"></i></button>' +
      '</div>' +
      '<fieldset><legend>Version</legend>' + options + '</fieldset>' +
    '</form>';
  document.body.appendChild(dialog);

  var trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'proto-settings-trigger';
  trigger.setAttribute('data-settings', '');
  trigger.innerHTML = '<i class="fa-regular fa-gear" aria-hidden="true"></i><span>Prototype settings</span><b>' + current + '</b>';
  document.body.appendChild(trigger);

  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-settings]')) dialog.showModal();
  });
  // A click on the backdrop lands on the dialog element itself.
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('change', function (event) {
    var picked = VERSIONS.filter(function (v) { return v.id === event.target.value; })[0];
    if (picked && picked.id !== current) window.location.href = picked.href;
  });
})();
