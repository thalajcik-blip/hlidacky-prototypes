// Shared by the hub (/) and the components page (/components/).
// Lists newest first, QR codes open on demand, every card has a
// copy-link button. On the hub, also: area filter pills and a fold for
// cards not updated in STALE_DAYS (pages without those elements skip them).
(function() {
  var PROD = 'https://hlidacky-prototypes.vercel.app';
  var STALE_DAYS = 90;
  var list = document.getElementById('card-list');
  var archive = document.getElementById('archive');
  var archiveList = document.getElementById('archive-list');
  var filters = document.querySelectorAll('[data-filter]');
  var cards = Array.prototype.slice.call(list.querySelectorAll('.card'));

  cards.sort(function(a, b) {
    return (b.dataset.updated || '').localeCompare(a.dataset.updated || '');
  });
  var cutoff = new Date(Date.now() - STALE_DAYS * 864e5).toISOString().slice(0, 10);
  cards.forEach(function(card) {
    var stale = archive && card.dataset.updated && card.dataset.updated < cutoff &&
      !card.hasAttribute('data-keep');
    (stale ? archiveList : list).appendChild(card);
  });

  if (filters.length) {
    filters.forEach(function(btn) {
      var area = btn.dataset.filter;
      var count = document.createElement('span');
      count.className = 'filter-count';
      count.textContent = cards.filter(function(c) {
        return area === 'all' || c.dataset.area === area;
      }).length;
      btn.appendChild(count);
      btn.addEventListener('click', function() {
        history.replaceState(null, '', area === 'all' ? location.pathname : '#' + area);
        applyFilter(area);
      });
    });
    window.addEventListener('hashchange', function() {
      applyFilter(location.hash.slice(1) || 'all');
    });
  }

  function applyFilter(area) {
    if (!document.querySelector('[data-filter="' + area + '"]')) area = 'all';
    filters.forEach(function(btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === area));
    });
    cards.forEach(function(card) {
      card.hidden = area !== 'all' && card.dataset.area !== area;
    });
    if (archive) {
      var archived = archiveList.querySelectorAll('.card:not([hidden])').length;
      archive.hidden = archived === 0;
      archive.querySelector('.archive-count').textContent = '(' + archived + ')';
    }
  }
  applyFilter(location.hash.slice(1) || 'all');

  document.addEventListener('click', function(e) {
    var qrBtn = e.target.closest('[data-qr-toggle]');
    if (qrBtn) {
      var panel = document.getElementById(qrBtn.getAttribute('aria-controls'));
      var open = panel.hidden;
      panel.hidden = !open;
      qrBtn.setAttribute('aria-expanded', String(open));
      qrBtn.textContent = open ? 'Hide QR code' : 'Show QR code';
      return;
    }
    var copyBtn = e.target.closest('[data-copy-link]');
    if (copyBtn) {
      var href = copyBtn.closest('.card').querySelector('.btn.primary').getAttribute('href');
      navigator.clipboard.writeText(PROD + href).then(function() {
        copyBtn.textContent = 'Copied';
      }, function() {
        copyBtn.textContent = 'Copy failed';
      }).then(function() {
        setTimeout(function() { copyBtn.textContent = 'Copy link'; }, 1500);
      });
    }
  });
})();
