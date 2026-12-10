// Shared by the hub (/) and the components page (/components/).
// Lists newest first, QR codes open on demand, every card has a
// copy-link button, and a search box ("/" focuses it, Escape clears it).
// On the hub, also: area filter pills and a fold for cards not updated
// in STALE_DAYS (pages without those elements skip them).
(function() {
  var PROD = 'https://hlidacky-prototypes.vercel.app';
  var STALE_DAYS = 90;
  var list = document.getElementById('card-list');
  var archive = document.getElementById('archive');
  var archiveList = document.getElementById('archive-list');
  var filters = document.querySelectorAll('[data-filter]');
  var search = document.getElementById('search');
  var empty = document.getElementById('empty');
  var area = 'all';
  var query = [];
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

  // Lowercase without diacritics, so "hlidacky" finds "Hlídačky".
  function fold(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  cards.forEach(function(card) {
    var text = ['.eyebrow', 'h2', 'p'].map(function(sel) {
      var el = card.querySelector(sel);
      return el ? el.textContent : '';
    }).join(' ');
    // Pad and split on non-letters so each query word can match a word start.
    card.dataset.search = ' ' + fold(text).replace(/[^a-z0-9]+/g, ' ') + ' ';
  });

  if (filters.length) {
    filters.forEach(function(btn) {
      var value = btn.dataset.filter;
      var count = document.createElement('span');
      count.className = 'filter-count';
      count.textContent = cards.filter(function(c) {
        return value === 'all' || c.dataset.area === value;
      }).length;
      btn.appendChild(count);
      btn.addEventListener('click', function() {
        history.replaceState(null, '', value === 'all' ? location.pathname + location.search : '#' + value);
        setArea(value);
      });
    });
    window.addEventListener('hashchange', function() {
      setArea(location.hash.slice(1) || 'all');
    });
  }

  function setArea(value) {
    area = document.querySelector('[data-filter="' + value + '"]') ? value : 'all';
    filters.forEach(function(btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === area));
    });
    update();
  }

  var archiveOpenedBySearch = false;
  function update() {
    var visible = 0;
    cards.forEach(function(card) {
      var show = (area === 'all' || card.dataset.area === area) &&
        query.every(function(word) { return card.dataset.search.indexOf(' ' + word) !== -1; });
      card.hidden = !show;
      if (show) visible++;
    });
    if (archive) {
      var archived = archiveList.querySelectorAll('.card:not([hidden])').length;
      archive.hidden = archived === 0;
      archive.querySelector('.archive-count').textContent = '(' + archived + ')';
      // Show search hits in the fold instead of hiding them behind it.
      if (query.length && archived && !archive.open) {
        archive.open = true;
        archiveOpenedBySearch = true;
      } else if (!query.length && archiveOpenedBySearch) {
        archive.open = false;
        archiveOpenedBySearch = false;
      }
    }
    if (empty) empty.hidden = visible > 0;
  }

  if (search) {
    search.addEventListener('input', function() {
      query = fold(search.value).split(/[^a-z0-9]+/).filter(Boolean);
      update();
    });
    search.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && search.value) {
        search.value = '';
        query = [];
        update();
      }
    });
    document.addEventListener('keydown', function(e) {
      var t = e.target;
      var typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        search.focus();
      }
    });
  }
  setArea(location.hash.slice(1) || 'all');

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
