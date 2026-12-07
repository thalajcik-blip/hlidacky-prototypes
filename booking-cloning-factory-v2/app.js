// Booking Cloning Factory 2.0: repeat a past booking with the same sitter.
// The form opens as a copy of the last booking; "Add more dates" (or the
// date cell) opens one multi-select date sheet, and two or more dates are
// listed in the form, each with its own times. Before anything is sent,
// every date is checked against the sitter's usual hours and time off.
//
// Forked from /recurrent-bookings/ (app.js + v5.js, Variant 3): the time
// picker, the week strip, the month blocks, the sheets and the edit sheet
// come from there. All dates are local midnights; times are "HH:MM".

(() => {
  const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DOW_GRID = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MINUTE_STEPS = [0, 15, 30, 45];

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ---------- date + time helpers ----------

  const day = (y, m, d) => new Date(y, m, d);
  const addDays = (d, n) => day(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const sameDay = (a, b) => !!a && !!b && a.getTime() === b.getTime();
  const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
  const short = (d) => `${d.getDate()}.${d.getMonth() + 1}.`;
  const pad = (n) => String(n).padStart(2, '0');
  const toMinutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const fromMinutes = (n) => { const v = ((n % 1440) + 1440) % 1440; return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`; };
  const dayDiff = (a, b) => Math.round((b - a) / 86400000);
  const stamp = (date, time, base) => dayDiff(base, date) * 1440 + toMinutes(time);
  const key = (d) => d.getTime();
  const label = (d) => `${DOW_SHORT[d.getDay()]} ${short(d)}`;
  const longDate = (d) => `${DOW_LONG[d.getDay()]} ${d.getDate()}. ${d.getMonth() + 1}.`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  // ---------- demo data ----------
  // A fixed "today", so the sitter's time off stays in the future.

  const today = day(2026, 11, 7); // Mon 7.12.2026
  const SITTER = {
    first: 'Jolana',
    // Usual hours by weekday (0 = Sunday); no entry = doesn't usually work.
    hours: { 1: ['14:00', '19:00'], 2: ['14:00', '19:00'], 3: ['14:00', '19:00'], 4: ['14:00', '17:00'], 5: ['14:00', '19:00'] },
    timeOff: [day(2026, 11, 15), day(2026, 11, 19)], // 15–19 December
  };
  // The booking being cloned: Wed 2.12., 16:00–19:00, babysitting + tutoring.
  const CLONE = { date: day(2026, 11, 2), start: '16:00', end: '19:00', services: ['babysitting', 'tutoring'] };

  const SERVICES = {
    babysitting: { name: 'Babysitting', icon: 'fa-child-reaching' },
    cleaning: { name: 'Cleaning', icon: 'fa-broom' },
    pets: { name: 'Pet care', icon: 'fa-paw' },
    senior: { name: 'Senior care', icon: 'fa-person-walking-with-cane' },
    tutoring: { name: 'Tutoring', icon: 'fa-user-graduate' },
  };

  // ---------- state ----------

  const state = {
    mode: 'single', // 'single' (one day or overnight) | 'multi' (several days)
    startDate: null,
    startTime: CLONE.start,
    endDate: null, // multi mode only
    endTime: CLONE.end,
    items: [], // two or more dates: [{ date, start, end }], sorted
    services: new Set(CLONE.services),
    showIssues: false, // after "Review dates": conflicts marked in the list
  };
  const listed = () => state.mode === 'single' && state.items.length >= 2;

  const isOvernight = () => toMinutes(state.endTime) <= toMinutes(state.startTime);
  function effectiveEndDate() {
    if (state.mode === 'multi') return state.endDate;
    return isOvernight() ? addDays(state.startDate, 1) : state.startDate;
  }
  const durationMinutes = () => stamp(effectiveEndDate(), state.endTime, state.startDate) - toMinutes(state.startTime);

  const itemOvernight = (it) => toMinutes(it.end) <= toMinutes(it.start);
  const itemMinutes = (it) => (itemOvernight(it) ? 1440 : 0) + toMinutes(it.end) - toMinutes(it.start);
  const itemTimes = (it) => `${it.start}-${it.end}${itemOvernight(it) ? ' (next day)' : ''}`;
  const sortItems = () => state.items.sort((a, b) => a.date - b.date);

  // ---------- elements ----------

  const screen = $('[data-screen]');
  const bookingEl = $('[data-booking]');
  const footerEl = $('.booking__footer');
  const modeToggle = $('[data-mode-toggle]');
  const modeIcon = $('[data-mode-icon]');
  const whenError = $('[data-when-error]');
  const rateSelect = $('[data-rate]');
  const sendBtn = $('[data-send]');
  const toastEl = $('[data-toast]');
  const backdrop = $('[data-backdrop]');
  const addDatesLink = $('[data-add-dates]');
  const listEl = $('[data-list]');
  const listItems = $('[data-list-items]');
  const listAdd = $('[data-list-add]');
  const singleDateField = $('.when [data-date-field="start"]');

  const itemPrice = (it) => Math.round((itemMinutes(it) / 60) * Number(rateSelect.value));

  // ---------- availability ----------
  // 'ok' | 'hours' (outside her usual hours) | 'away' (her time off).

  // Prototype settings: which of her conflicts exist at all. On by
  // default; ?hours=off and/or ?timeoff=off in the URL turn them off.
  const params = new URLSearchParams(location.search);
  const settings = { hours: params.get('hours') !== 'off', timeOff: params.get('timeoff') !== 'off' };

  const isAway = (d) => settings.timeOff && d >= SITTER.timeOff[0] && d <= SITTER.timeOff[1];
  function issueOf(it) {
    if (isAway(it.date)) return 'away';
    if (!settings.hours) return 'ok';
    const hours = SITTER.hours[it.date.getDay()];
    if (!hours || itemOvernight(it)) return 'hours';
    return toMinutes(it.start) >= toMinutes(hours[0]) && toMinutes(it.end) <= toMinutes(hours[1]) ? 'ok' : 'hours';
  }
  const ISSUE_PILL = {
    ok: { cls: 'ok', icon: 'fa-check', text: 'Works' },
    hours: { cls: 'hours', icon: 'fa-clock', text: 'Outside usual hours' },
    away: { cls: 'away', icon: 'fa-calendar-xmark', text: `${SITTER.first} is away` },
  };
  function issuePill(issue) {
    const p = ISSUE_PILL[issue];
    const el = document.createElement('span');
    el.className = `issue-pill issue-pill--${p.cls}`;
    el.innerHTML = `<i class="fa-regular ${p.icon}" aria-hidden="true"></i>`;
    el.append(p.text);
    return el;
  }
  const timeOffLabel = (long) => {
    const [a, b] = SITTER.timeOff;
    return `${a.getDate()}–${b.getDate()} ${long ? MONTHS[b.getMonth()] : MONTHS[b.getMonth()].slice(0, 3)}`;
  };

  // ---------- form ----------

  function setText(sel, text) { $$(sel).forEach((el) => { el.textContent = text; }); }

  function renderServices() {
    const hero = $('[data-hero-services]');
    const picked = Object.keys(SERVICES).filter((s) => state.services.has(s));
    hero.replaceChildren(...picked.map((s) => {
      const i = document.createElement('i');
      i.className = `fa-solid ${SERVICES[s].icon} svc-${s}`;
      i.setAttribute('aria-hidden', 'true');
      return i;
    }));
    hero.setAttribute('aria-label', `Services: ${picked.map((s) => SERVICES[s].name).join(', ')}`);
  }

  // The CTA says what gets sent.
  function setSendLabel() {
    const main = sendBtn.querySelector('.cta__main');
    const sub = sendBtn.querySelector('.cta__sub');
    if (listed()) {
      main.textContent = `Send ${state.items.length} booking requests`;
      sub.textContent = `from ${label(state.items[0].date)} to ${label(state.items.at(-1).date)}`;
    } else if (state.mode === 'multi') {
      main.textContent = 'Send booking request';
      sub.textContent = `${label(state.startDate)} ${state.startTime} – ${label(effectiveEndDate())} ${state.endTime}`;
    } else {
      main.textContent = 'Send booking request';
      sub.textContent = `for ${label(state.startDate)}, ${state.startTime}–${state.endTime}${isOvernight() ? ' (next day)' : ''}`;
    }
  }

  function renderForm() {
    document.body.dataset.mode = state.mode;
    const end = effectiveEndDate();
    setText('[data-start-dow]', DOW_LONG[state.startDate.getDay()]);
    setText('[data-start-date]', short(state.startDate));
    setText('[data-start-dow-short]', `(${DOW_SHORT[state.startDate.getDay()]})`);
    setText('[data-end-date]', short(end));
    setText('[data-end-dow-short]', `(${DOW_SHORT[end.getDay()]})`);
    setText('[data-start-time]', state.startTime);
    setText('[data-end-time]', state.endTime);
    $$('[data-next-day]').forEach((b) => { b.hidden = !(state.mode === 'single' && isOvernight()); });

    const multi = state.mode === 'multi';
    const invalid = multi && durationMinutes() <= 0;
    whenError.hidden = !invalid;
    sendBtn.disabled = invalid;
    modeIcon.className = `fa-light ${multi ? 'fa-calendar-day' : 'fa-calendar-range'}`;
    modeToggle.setAttribute('aria-label', multi ? 'Book a single day instead' : 'Book several days instead');
    modeToggle.title = multi ? 'Single day' : 'Several days';

    $$('[data-date-field="start"]').forEach((b) => b.setAttribute('aria-label', `${multi ? 'Start date' : 'Date'}: ${DOW_LONG[state.startDate.getDay()]}, ${short(state.startDate)} Change`));
    $$('[data-date-field="end"]').forEach((b) => b.setAttribute('aria-label', `End date: ${DOW_LONG[end.getDay()]}, ${short(end)} Change`));
    $$('[data-time-field="start"]').forEach((b) => b.setAttribute('aria-label', `From ${state.startTime}. Change`));
    $$('[data-time-field="end"]').forEach((b) => b.setAttribute('aria-label', `To ${state.endTime}${!multi && isOvernight() ? ', next day' : ''}. Change`));

    // Two or more dates: the list takes the date / time row's place.
    const isListed = listed();
    if (!isListed) state.showIssues = false;
    document.body.toggleAttribute('data-listed', isListed);
    listEl.hidden = !isListed;
    addDatesLink.hidden = isListed;
    if (isListed) renderList();

    renderServices();
    setSendLabel();
    requestAnimationFrame(updateFooterEdge);
  }

  // The CTA is pinned to the bottom (CSS sticky); while the form scrolls
  // under it, it gets a top edge.
  function updateFooterEdge() {
    const under = bookingEl.scrollHeight - bookingEl.scrollTop - bookingEl.clientHeight > 1;
    footerEl.classList.toggle('is-stuck', under);
  }
  bookingEl.addEventListener('scroll', updateFooterEdge, { passive: true });
  window.addEventListener('resize', updateFooterEdge);

  function flash(el) {
    if (!el) return;
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
  }

  let toastTimer = null;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
  }

  // Moving the start keeps the length of the booking (the end moves with it).
  function moveStart(date, time) {
    const length = durationMinutes();
    state.startDate = date;
    state.startTime = time;
    if (state.mode === 'multi') {
      const endStamp = toMinutes(time) + (length > 0 ? length : 60);
      state.endDate = addDays(date, Math.floor(endStamp / 1440));
      state.endTime = fromMinutes(endStamp);
    } else if (length > 0 && length <= 1440) {
      state.endTime = fromMinutes(toMinutes(time) + length);
    }
  }

  // Several days is one long stay. A list of dates is kept aside and comes
  // back on switching back to a single day.
  let keptItems = [];
  function setMode(mode) {
    if (mode === state.mode) return;
    closeTimePicker({ refocus: false });
    if (mode === 'multi') {
      if (state.items.length >= 2) {
        keptItems = state.items;
        state.items = [];
        Object.assign(state, { startDate: keptItems[0].date, startTime: keptItems[0].start, endTime: keptItems[0].end });
      }
      state.endDate = effectiveEndDate();
    } else {
      if (keptItems.length) { state.items = keptItems; keptItems = []; }
      if (durationMinutes() > 1440 || durationMinutes() <= 0) toast('Shortened to one day.');
    }
    state.mode = mode;
    renderForm();
    flash(state.mode === 'multi' ? $('.span') : $('.when'));
  }
  modeToggle.addEventListener('click', () => setMode(state.mode === 'single' ? 'multi' : 'single'));

  // ---------- the bookings listed in the form ----------

  function renderList() {
    listItems.replaceChildren(...state.items.map((it, i) => {
      const li = document.createElement('li');
      li.className = 'confirm__item';
      li.innerHTML = `
        <span class="confirm__date"><strong></strong><span class="confirm__meta"><span class="confirm__times"></span><span class="price-pill"></span></span></span>
        <span class="confirm__actions">
          <button class="btn-small" type="button" data-edit>Edit time</button>
          <button class="icon-btn icon-btn--remove" type="button" data-remove><i class="fa-regular fa-xmark" aria-hidden="true"></i></button>
        </span>`;
      li.querySelector('strong').textContent = longDate(it.date);
      li.querySelector('.confirm__times').textContent = itemTimes(it);
      li.querySelector('.price-pill').textContent = `${itemPrice(it).toLocaleString('cs-CZ')} Kč`;
      const issue = issueOf(it);
      if (state.showIssues && issue !== 'ok') li.querySelector('.confirm__date').append(issuePill(issue));
      const edit = li.querySelector('[data-edit]');
      edit.setAttribute('aria-label', `Edit the time on ${longDate(it.date)}`);
      edit.addEventListener('click', () => openEditItem(it, edit, (draft) => {
        state.items[i] = draft;
        renderForm();
      }));
      const remove = li.querySelector('[data-remove]');
      remove.setAttribute('aria-label', `Remove the booking on ${longDate(it.date)}`);
      remove.addEventListener('click', () => removeItem(i));
      return li;
    }));
  }

  // Down to one booking, it goes back to the date / time row with its times.
  function backToOne(it) {
    Object.assign(state, { startDate: it.date, startTime: it.start, endTime: it.end, items: [] });
    renderForm();
    flash(singleDateField);
  }

  function removeItem(i) {
    state.items.splice(i, 1);
    if (state.items.length === 1) {
      backToOne(state.items[0]);
      singleDateField.focus({ preventScroll: true, focusVisible: false });
      return;
    }
    state.startDate = state.items[0].date;
    renderForm();
    listAdd.focus({ preventScroll: true, focusVisible: false });
  }

  listAdd.addEventListener('click', () => openSheet('many', listAdd));
  addDatesLink.addEventListener('click', () => openSheet('many', addDatesLink));
  // Remove all keeps the first date, with its times.
  $('[data-list-remove-all]').addEventListener('click', () => {
    backToOne(state.items[0]);
    addDatesLink.focus({ preventScroll: true });
  });
  rateSelect.addEventListener('change', () => { if (listed()) renderList(); });

  // ---------- time picker ----------
  // Two columns: an hour, then quarter-hour minutes. Picking an hour keeps
  // the picker open; picking the minutes sets the time and closes it.

  const timePicker = $('[data-time-picker]');
  const hoursEl = $('[data-hours]');
  const minutesEl = $('[data-minutes]');
  let timeTarget = null; // 'start' | 'end'
  let timeField = null;
  let pendingHour = null;
  const formTimes = { get: (target) => (target === 'start' ? state.startTime : state.endTime) };
  let timeSource = formTimes;

  function timeOption(text, value, selectedNow) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'time-option';
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(selectedNow));
    btn.dataset.value = String(value);
    btn.textContent = text;
    return btn;
  }

  function renderTimePicker() {
    const [h, m] = timeSource.get(timeTarget).split(':').map(Number);
    const hour = pendingHour ?? h;
    const minute = MINUTE_STEPS.filter((mm) => mm <= m).pop() ?? 0;
    hoursEl.replaceChildren(...Array.from({ length: 24 }, (_, i) => timeOption(pad(i), i, i === hour)));
    minutesEl.replaceChildren(...MINUTE_STEPS.map((mm) => timeOption(pad(mm), mm, mm === minute)));
  }

  // Below the field, or above it when the screen has no room below.
  function placeTimePicker() {
    const box = timePicker.parentElement.getBoundingClientRect();
    const field = timeField.getBoundingClientRect();
    const width = timePicker.offsetWidth;
    const height = timePicker.offsetHeight;
    let left = field.left - box.left;
    if (left + width > box.width - 20) left = field.right - box.left - width;
    timePicker.style.left = `${Math.max(20, left)}px`;
    const below = screen.getBoundingClientRect().bottom - field.bottom;
    timePicker.style.top = below >= height + 8 ? `${field.bottom - box.top}px` : `${field.top - box.top - height}px`;
  }

  function openTimePicker(target, field, source = formTimes) {
    if (timeTarget === target && timeField === field && !timePicker.hidden) {
      if (!commitPendingHour()) closeTimePicker();
      return;
    }
    closeTimePicker({ refocus: false });
    timeSource = source;
    const host = field.closest('[data-time-host]');
    if (host && timePicker.parentElement !== host) host.append(timePicker);
    timeTarget = target;
    timeField = field;
    pendingHour = null;
    renderTimePicker();
    timePicker.hidden = false;
    placeTimePicker();
    field.classList.add('is-open');
    field.setAttribute('aria-expanded', 'true');
    const sel = hoursEl.querySelector('[aria-selected="true"]');
    hoursEl.scrollTop = Math.max(0, sel.offsetTop - hoursEl.offsetTop - sel.offsetHeight - 6);
    sel.focus({ preventScroll: true });
  }

  function closeTimePicker({ refocus = true } = {}) {
    if (timePicker.hidden) return;
    timePicker.hidden = true;
    timeField?.classList.remove('is-open');
    timeField?.setAttribute('aria-expanded', 'false');
    if (refocus) timeField?.focus({ preventScroll: true });
    timeTarget = null;
    pendingHour = null;
  }

  function applyTime(time, { refocus = true } = {}) {
    const field = timeField;
    if (timeSource.set) {
      timeSource.set(timeTarget, time);
      closeTimePicker({ refocus });
      flash(field);
      return;
    }
    if (timeTarget === 'start') moveStart(state.startDate, time);
    else state.endTime = time;
    closeTimePicker({ refocus });
    renderForm();
    flash(field);
  }

  function commitPendingHour({ refocus = true } = {}) {
    if (timePicker.hidden || pendingHour === null) return false;
    const minute = Number(minutesEl.querySelector('[aria-selected="true"]')?.dataset.value ?? 0);
    applyTime(`${pad(pendingHour)}:${pad(minute)}`, { refocus });
    return true;
  }

  hoursEl.addEventListener('click', (e) => {
    const opt = e.target.closest('.time-option');
    if (!opt) return;
    pendingHour = Number(opt.dataset.value);
    const scroll = hoursEl.scrollTop;
    renderTimePicker();
    hoursEl.scrollTop = scroll;
    minutesEl.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
  });
  minutesEl.addEventListener('click', (e) => {
    const opt = e.target.closest('.time-option');
    if (!opt) return;
    const hour = pendingHour ?? Number(timeSource.get(timeTarget).split(':')[0]);
    applyTime(`${pad(hour)}:${pad(Number(opt.dataset.value))}`);
  });
  timePicker.addEventListener('keydown', (e) => {
    const list = e.target.closest('.time-picker__list');
    if (e.key === 'Escape') { e.stopPropagation(); closeTimePicker(); return; }
    if (!list || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const opts = [...list.children];
    const i = opts.indexOf(document.activeElement);
    const next = opts[Math.max(0, Math.min(opts.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    next.focus();
    next.scrollIntoView({ block: 'nearest' });
  });
  $$('[data-time-field]').forEach((field) => {
    field.addEventListener('click', () => openTimePicker(field.dataset.timeField, field));
  });
  document.addEventListener('pointerdown', (e) => {
    if (timePicker.hidden) return;
    if (timePicker.contains(e.target) || timeField.contains(e.target)) return;
    if (!commitPendingHour({ refocus: false })) closeTimePicker({ refocus: false });
  });
  bookingEl.addEventListener('scroll', () => { if (!timePicker.hidden) placeTimePicker(); }, { passive: true });

  // ---------- shared sheet plumbing ----------
  // All sheets share the backdrop, which counts the open ones (the date
  // sheet can sit on the edit sheet).

  let backdropTimer = null;
  let backdropCount = 0;
  function showBackdrop() {
    backdropCount += 1;
    clearTimeout(backdropTimer);
    backdrop.hidden = false;
    backdrop.getBoundingClientRect();
    backdrop.classList.add('is-open');
  }
  function hideBackdrop() {
    backdropCount = Math.max(0, backdropCount - 1);
    if (backdropCount) return;
    backdrop.classList.remove('is-open');
    backdropTimer = setTimeout(() => { backdrop.hidden = true; }, 420);
  }

  const closeTimers = new WeakMap();
  function showSheet(el) {
    clearTimeout(closeTimers.get(el));
    el.style.transform = '';
    showBackdrop();
    el.hidden = false;
    el.getBoundingClientRect();
    el.classList.add('is-open');
  }
  function hideSheet(el) {
    el.style.transform = '';
    el.classList.remove('is-open', 'is-dragging');
    hideBackdrop();
    closeTimers.set(el, setTimeout(() => { el.hidden = true; }, 420));
  }
  const isOpen = (el) => !el.hidden && el.classList.contains('is-open');

  // Drag a sheet's handle down to dismiss it.
  function draggable(el, handle, dismiss) {
    let drag = null;
    handle.addEventListener('pointerdown', (e) => {
      drag = { y: e.clientY, t: performance.now(), dy: 0 };
      handle.setPointerCapture(e.pointerId);
      el.classList.add('is-dragging');
    });
    handle.addEventListener('pointermove', (e) => {
      if (!drag) return;
      drag.dy = Math.max(0, e.clientY - drag.y);
      el.style.transform = `translateY(${drag.dy}px)`;
      backdrop.style.opacity = String(1 - Math.min(1, drag.dy / el.offsetHeight));
    });
    const end = () => {
      if (!drag) return;
      const velocity = drag.dy / Math.max(1, performance.now() - drag.t);
      const close = drag.dy > el.offsetHeight * 0.3 || (drag.dy > 24 && velocity > 0.5);
      drag = null;
      el.classList.remove('is-dragging');
      backdrop.style.opacity = '';
      if (close) dismiss(); else el.style.transform = '';
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  // ---------- date sheet: "Select booking dates" ----------
  // 'many': toggle any number of days (from the single-day form or the
  // list). 'one': pick the start or end of a several-days booking. Two
  // views: month blocks with "Show more weeks" (default) and a week strip.

  const sheet = $('[data-sheet]');
  const sheetTitle = $('[data-sheet-title]');
  const weekNav = $('[data-week-nav]');
  const weekEl = $('[data-week]');
  const mcalEl = $('[data-mcal]');
  const periodEl = $('[data-period]');
  const moreWeeksBtn = $('[data-more-weeks]');
  const toggleBtn = $('[data-toggle-view]');
  const useBtn = $('[data-use]');

  const INITIAL_WEEKS = 5;
  const MORE_WEEKS = 4;
  let pickMode = 'many'; // 'many' | 'one'
  let dateTarget = 'start'; // 'one' mode: 'start' | 'end'
  let opener = null;
  let selected = new Set();
  let view = 'month'; // the sheet opens on the month blocks
  let anchor = null; // Monday of the week under the strip's centre
  let weeksStart = null; // month view: Monday of the first shown week
  let weekCount = INITIAL_WEEKS;
  let shown = []; // month view: the tappable days

  const selectedDates = () => [...selected].sort((a, b) => a - b).map((t) => new Date(t));
  const isBlocked = (d) => d < today || (pickMode === 'one' && dateTarget === 'end' && d < state.startDate);
  const dayName = (d) => `${DOW_LONG[d.getDay()]}, ${short(d)}${sameDay(d, today) ? ' (today)' : ''}`;

  function tap(d) {
    if (isBlocked(d)) return;
    if (pickMode === 'one') selected = new Set([key(d)]);
    else if (selected.has(key(d))) selected.delete(key(d));
    else selected.add(key(d));
    updateSelection();
  }

  // Week strip, rendered STRIP_WEEKS either side and grown near the ends.
  const STRIP_WEEKS = 8;
  const EDGE_WEEKS = 2;
  let stripStart = null;
  let stripEnd = null;
  let navLock = null;

  function periodLabel() {
    const end = addDays(anchor, 6);
    if (anchor.getMonth() === end.getMonth()) return `${MONTHS[anchor.getMonth()]} ${anchor.getDate()}–${end.getDate()}`;
    return `${MONTHS[anchor.getMonth()].slice(0, 3)} ${anchor.getDate()} – ${MONTHS[end.getMonth()].slice(0, 3)} ${end.getDate()}`;
  }

  function dayCard(d) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'day';
    btn.classList.toggle('is-today', sameDay(d, today));
    btn.disabled = isBlocked(d);
    btn.setAttribute('aria-label', `${dayName(d)}${btn.disabled ? ', not available' : ''}`);
    btn.dataset.time = String(key(d));
    btn.innerHTML = `
      <span class="day__band">${sameDay(d, today) ? 'Today' : '–––'}</span>
      <span class="day__month">${MONTHS[d.getMonth()].slice(0, 3)}</span>
      <span class="day__num">${d.getDate()}</span>
      <span class="day__dow">${DOW_SHORT[d.getDay()]}</span>`;
    btn.addEventListener('click', () => tap(d));
    return btn;
  }
  function dayCards(from, to) {
    const cards = [];
    for (let d = from; d <= to; d = addDays(d, 1)) cards.push(dayCard(d));
    return cards;
  }
  function renderWeek() {
    stripStart = addDays(anchor, -7 * STRIP_WEEKS);
    stripEnd = addDays(anchor, 7 * STRIP_WEEKS + 6);
    weekEl.replaceChildren(...dayCards(stripStart, stripEnd));
  }
  const inStrip = (d) => !!stripStart && d >= stripStart && d <= stripEnd;
  function cardStep() {
    const first = weekEl.firstElementChild;
    return first ? first.offsetWidth + parseFloat(getComputedStyle(weekEl).columnGap || 0) : 64;
  }
  function extendStrip() {
    const edge = cardStep() * 7 * EDGE_WEEKS;
    if (weekEl.scrollLeft < edge) {
      const from = addDays(stripStart, -7 * STRIP_WEEKS);
      const ref = weekEl.firstElementChild;
      const onScreen = ref.offsetLeft - weekEl.scrollLeft;
      weekEl.prepend(...dayCards(from, addDays(stripStart, -1)));
      stripStart = from;
      weekEl.scrollLeft = ref.offsetLeft - onScreen;
      updateSelection();
    }
    if (weekEl.scrollLeft + weekEl.clientWidth > weekEl.scrollWidth - edge) {
      const to = addDays(stripEnd, 7 * STRIP_WEEKS);
      weekEl.append(...dayCards(addDays(stripEnd, 1), to));
      stripEnd = to;
      updateSelection();
    }
  }
  function centreDay() {
    const mid = weekEl.scrollLeft + weekEl.clientWidth / 2;
    const step = cardStep();
    const first = weekEl.firstElementChild;
    if (!first) return anchor;
    const firstLeft = first.offsetLeft - weekEl.offsetLeft;
    return addDays(stripStart, Math.max(0, Math.floor((mid - firstLeft + (step - first.offsetWidth) / 2) / step)));
  }
  function syncWeekLabel() {
    const monday = mondayOf(centreDay());
    if (sameDay(monday, anchor)) return;
    anchor = monday;
    periodEl.textContent = periodLabel();
  }
  function scrollStripTo(d, { centreOn = d, smooth = true } = {}) {
    if (!inStrip(addDays(d, -7 * EDGE_WEEKS)) || !inStrip(addDays(d, 7 * EDGE_WEEKS))) {
      anchor = mondayOf(d);
      renderWeek();
      updateSelection();
      smooth = false;
    }
    anchor = mondayOf(d);
    periodEl.textContent = periodLabel();
    const target = weekEl.querySelector(`[data-time="${key(centreOn)}"]`);
    if (!target) return;
    const left = target.offsetLeft - weekEl.offsetLeft - (weekEl.clientWidth - target.offsetWidth) / 2;
    if (Math.abs(weekEl.scrollLeft - left) < 1) return;
    clearTimeout(navLock);
    navLock = setTimeout(() => { navLock = null; }, 700);
    weekEl.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  }
  // Opens with today as the first whole card (a sliver of yesterday
  // peeking in), unless that leaves the first picked day off screen.
  function openStripAt(d) {
    scrollStripTo(d, { smooth: false });
    const first = weekEl.querySelector(`[data-time="${key(today)}"]`);
    const picked = weekEl.querySelector(`[data-time="${key(d)}"]`);
    if (!first || !picked || d < today) return;
    const left = first.offsetLeft - weekEl.offsetLeft - 30;
    if (picked.offsetLeft - weekEl.offsetLeft + picked.offsetWidth - left > weekEl.clientWidth) return;
    weekEl.scrollLeft = left;
    anchor = mondayOf(centreDay());
    periodEl.textContent = periodLabel();
  }
  weekEl.addEventListener('scroll', () => {
    if (view !== 'week' || sheet.hidden) return;
    extendStrip();
    if (navLock) {
      clearTimeout(navLock);
      navLock = setTimeout(() => { navLock = null; syncWeekLabel(); }, 150);
      return;
    }
    syncWeekLabel();
  }, { passive: true });
  $('[data-prev]').addEventListener('click', () => { const m = addDays(anchor, -7); scrollStripTo(m, { centreOn: addDays(m, 3) }); });
  $('[data-next]').addEventListener('click', () => { const m = addDays(anchor, 7); scrollStripTo(m, { centreOn: addDays(m, 3) }); });

  // Month blocks: a heading, the weekday row (tap one to pick every such
  // day shown, from today on), then the month's own weeks.
  const eligibleInColumn = (col) => shown.filter((d) => (d.getDay() + 6) % 7 === col && !isBlocked(d));
  function blankCell() {
    const el = document.createElement('span');
    el.className = 'mcell mcell--blank';
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function renderMonths() {
    const lastShown = addDays(weeksStart, weekCount * 7 - 1);
    const end = day(lastShown.getFullYear(), lastShown.getMonth() + 1, 0);
    shown = [];
    const blocks = [];
    for (let m = day(weeksStart.getFullYear(), weeksStart.getMonth(), 1); m <= end; m = day(m.getFullYear(), m.getMonth() + 1, 1)) {
      const monthEnd = day(m.getFullYear(), m.getMonth() + 1, 0);
      const first = m < weeksStart ? weeksStart : m;
      const block = document.createElement('section');
      block.className = 'mcal__block';
      block.setAttribute('aria-label', `${MONTHS[m.getMonth()]} ${m.getFullYear()}`);
      const head = document.createElement('div');
      head.className = 'mcal__mhead';
      head.textContent = `${MONTHS[m.getMonth()]} ${m.getFullYear()}`;
      const dows = document.createElement('div');
      dows.className = 'mcal__dows';
      DOW_GRID.forEach((name, col) => {
        const btn = document.createElement(pickMode === 'many' ? 'button' : 'span');
        btn.className = 'mcal__dow';
        btn.dataset.col = String(col);
        btn.textContent = name;
        if (pickMode === 'many') {
          btn.type = 'button';
          btn.addEventListener('click', () => toggleColumn(col));
        }
        dows.append(btn);
      });
      const days = document.createElement('div');
      days.className = 'mcal__days';
      for (let w = mondayOf(first); w <= monthEnd; w = addDays(w, 7)) {
        const week = document.createElement('div');
        week.className = 'mcal__week';
        for (let i = 0; i < 7; i++) {
          const d = addDays(w, i);
          if (d < first || d > monthEnd) { week.append(blankCell()); continue; }
          shown.push(d);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mcell';
          btn.dataset.time = String(key(d));
          btn.disabled = isBlocked(d);
          btn.classList.toggle('is-today', sameDay(d, today));
          btn.classList.toggle('is-past', d < today);
          btn.classList.toggle('is-weekend', i >= 5);
          btn.setAttribute('aria-label', `${dayName(d)}${btn.disabled ? ', not available' : ''}`);
          btn.innerHTML = `${sameDay(d, today) ? '<span class="mcell__today">Today</span>' : ''}${d.getDate()}`;
          btn.addEventListener('click', () => tap(d));
          week.append(btn);
        }
        days.append(week);
      }
      block.append(head, dows, days);
      blocks.push(block);
    }
    mcalEl.replaceChildren(...blocks);
    updateSelection();
  }
  function toggleColumn(col) {
    const eligible = eligibleInColumn(col);
    if (!eligible.length) return;
    const all = eligible.every((d) => selected.has(key(d)));
    eligible.forEach((d) => { if (all) selected.delete(key(d)); else selected.add(key(d)); });
    updateSelection();
  }
  moreWeeksBtn.addEventListener('click', () => { weekCount += MORE_WEEKS; renderMonths(); });

  // Selection states in place, so focus stays put; then the CTA.
  function updateSelection() {
    sheet.querySelectorAll('.day[data-time], .mcell[data-time]').forEach((btn) => {
      const on = selected.has(Number(btn.dataset.time));
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    mcalEl.querySelectorAll('button.mcal__dow').forEach((btn) => {
      const col = Number(btn.dataset.col);
      const eligible = eligibleInColumn(col);
      const all = eligible.length > 0 && eligible.every((d) => selected.has(key(d)));
      btn.setAttribute('aria-pressed', String(all));
      btn.setAttribute('aria-label', `${all ? 'Clear' : 'Select'} every ${DOW_LONG[(col + 1) % 7]}`);
    });
    const dates = selectedDates();
    const n = dates.length;
    const main = $('[data-use-main]');
    const sub = $('[data-use-sub]');
    if (pickMode === 'one') {
      main.textContent = `Use ${label(dates[0])}`;
      sub.textContent = dateTarget === 'end' ? 'as the end date' : 'as the start date';
    } else if (n >= 2) {
      main.textContent = `Select ${n} dates`;
      sub.textContent = `from ${label(dates[0])} to ${label(dates.at(-1))}`;
    } else if (n === 1) {
      main.textContent = 'Select 1 date';
      sub.textContent = `on ${label(dates[0])}`;
    } else {
      // No disabled buttons: with nothing picked it keeps what was there.
      main.textContent = listed() ? `Keep ${state.items.length} dates` : `Keep ${label(state.startDate)}`;
      sub.textContent = 'No dates picked';
    }
  }

  function setView(v) {
    view = v;
    weekNav.hidden = v !== 'week';
    weekEl.hidden = v !== 'week';
    mcalEl.hidden = v !== 'month';
    moreWeeksBtn.hidden = v !== 'month';
    toggleBtn.textContent = v === 'week' ? 'Show monthly view' : 'Show weekly view';
    const first = selectedDates()[0] || state.startDate;
    if (v === 'week') {
      anchor = mondayOf(first);
      renderWeek();
      updateSelection();
      openStripAt(first);
    } else {
      const last = selectedDates().at(-1) || first;
      weeksStart = mondayOf(today);
      weekCount = Math.max(INITIAL_WEEKS, Math.ceil((mondayOf(last) - weeksStart) / (7 * 86400000)) + 1);
      renderMonths();
    }
  }
  toggleBtn.addEventListener('click', () => setView(view === 'week' ? 'month' : 'week'));

  function openSheet(mode, field, target = 'start') {
    closeTimePicker({ refocus: false });
    pickMode = mode;
    dateTarget = target;
    opener = field;
    if (mode === 'one') {
      selected = new Set([key(target === 'end' ? effectiveEndDate() : state.startDate)]);
      sheetTitle.textContent = target === 'end' ? 'Pick the end date' : 'Pick the start date';
    } else {
      selected = new Set((listed() ? state.items.map((it) => it.date) : [state.startDate]).map(key));
      sheetTitle.textContent = 'Select booking dates';
    }
    sheet.hidden = false; // measurable before the strip scrolls
    setView(view);
    showSheet(sheet);
    (sheet.querySelector('.is-selected') || useBtn).focus({ preventScroll: true, focusVisible: false });
  }

  function closeSheet({ apply = false } = {}) {
    if (sheet.hidden) return;
    if (apply) applyDates();
    hideSheet(sheet);
    opener?.focus({ preventScroll: true, focusVisible: false });
  }

  function applyDates() {
    const dates = selectedDates();
    if (pickMode === 'one') {
      if (dateTarget === 'start') moveStart(dates[0], state.startTime);
      else state.endDate = dates[0];
      renderForm();
      flash(opener);
      return;
    }
    if (!dates.length) return; // keep what was there
    // Each date keeps its own times; new ones get the first booking's.
    const old = listed() ? state.items : [{ date: state.startDate, start: state.startTime, end: state.endTime }];
    const base = old[0];
    const items = dates.map((d) => old.find((it) => sameDay(it.date, d)) || { date: d, start: base.start, end: base.end });
    if (items.length === 1) {
      backToOne(items[0]);
      return;
    }
    state.items = items;
    sortItems();
    state.startDate = items[0].date;
    renderForm();
    flash(listEl.querySelector('.v3-list__items'));
    opener = listAdd;
  }

  $$('[data-date-field]').forEach((field) => {
    field.addEventListener('click', () => {
      if (state.mode === 'multi') openSheet('one', field, field.dataset.dateField);
      else openSheet('many', field);
    });
  });
  useBtn.addEventListener('click', () => closeSheet({ apply: true }));

  // ---------- edit one listed booking's times ----------

  const editSheet = $('[data-edit-sheet]');
  const editSave = $('[data-edit-save]');
  let editApply = null;
  let editDraft = null;
  let editOpener = null;

  const editTimes = {
    get: (target) => (target === 'start' ? editDraft.start : editDraft.end),
    set: (target, time) => {
      if (target === 'start') {
        const length = itemMinutes(editDraft) || 180;
        editDraft.start = time;
        editDraft.end = fromMinutes(toMinutes(time) + length);
      } else {
        editDraft.end = time;
      }
      renderEdit();
    },
  };
  function renderEdit() {
    $('[data-edit-start]').textContent = editDraft.start;
    $('[data-edit-end]').textContent = editDraft.end;
    $('[data-edit-next-day]').hidden = !itemOvernight(editDraft);
    editSave.textContent = `Use ${editDraft.start}–${editDraft.end}${itemOvernight(editDraft) ? ' (next day)' : ''}`;
  }
  function openEditItem(item, from, onApply) {
    editApply = onApply;
    editOpener = from;
    editDraft = { ...item };
    $('#edit-title').textContent = `Edit time · ${label(item.date)}`;
    renderEdit();
    showSheet(editSheet);
    $('[data-edit-time="start"]').focus({ preventScroll: true, focusVisible: false });
  }
  function closeEdit({ apply = false } = {}) {
    if (editSheet.hidden) return;
    closeTimePicker({ refocus: false });
    if (apply) editApply?.(editDraft);
    hideSheet(editSheet);
    if (!apply) editOpener?.focus({ preventScroll: true, focusVisible: false });
  }
  $$('[data-edit-time]').forEach((field) => {
    field.addEventListener('click', () => openTimePicker(field.dataset.editTime, field, editTimes));
  });
  editSave.addEventListener('click', () => closeEdit({ apply: true }));

  // ---------- services sheet ----------
  // Confirm with nothing picked shows the error instead of closing.

  const servicesSheet = $('[data-services-sheet]');
  const serviceInputs = [...servicesSheet.querySelectorAll('.tile input')];
  const servicesError = $('[data-services-error]');
  const editServicesBtn = $('[data-edit-services]');

  function openServices() {
    closeTimePicker({ refocus: false });
    serviceInputs.forEach((input) => { input.checked = state.services.has(input.value); });
    servicesError.hidden = true;
    showSheet(servicesSheet);
    (serviceInputs.find((i) => i.checked) || serviceInputs[0]).focus({ preventScroll: true, focusVisible: false });
  }
  function closeServices({ apply = false } = {}) {
    if (servicesSheet.hidden) return;
    if (apply) {
      const picked = serviceInputs.filter((i) => i.checked).map((i) => i.value);
      if (!picked.length) { servicesError.hidden = false; return; }
      state.services = new Set(picked);
      renderServices();
    }
    hideSheet(servicesSheet);
    editServicesBtn.focus({ preventScroll: true, focusVisible: false });
  }
  serviceInputs.forEach((input) => input.addEventListener('change', () => {
    if (serviceInputs.some((i) => i.checked)) servicesError.hidden = true;
  }));
  editServicesBtn.addEventListener('click', openServices);
  $('[data-services-confirm]').addEventListener('click', () => closeServices({ apply: true }));

  // ---------- pre-submission conflict check ----------
  // a) one date outside her usual hours, b) one date in her time off,
  // c) several dates, any of them with a conflict. No conflict: send.

  const conflictSheet = $('[data-conflict-sheet]');
  const conflictBody = $('[data-conflict-body]');
  const conflictFix = $('[data-conflict-fix]');
  let conflictFixAction = null;

  // The three-layer doodles from the Figma "Modal Header" (insets as there).
  const DOODLES = {
    hours: [['hours-2', '17.87% 9.74% 19.62% 13.27%'], ['hours-3', '17.94% 13.51% 12.31% 16.26%'], ['hours-1', '5.76% 7.93% 7.83% 8.71%', '-1.13% -1.17%']],
    away: [['away-2', '18.06% 9.94% 19.45% 13.08%'], ['away-3', '17.2% 14.17% 16.67% 13.75%'], ['away-1', '7.73% 7.24% 8.8% 8.61%', '-1.17% -1.16%']],
    dates: [['dates-2', '17.04% 9.25% 18% 9.24%'], ['dates-3', '17.83% 9.75% 15.42% 16.83%'], ['dates-1', '6.35% 6.43% 5.49% 5.31%', '-1.1%']],
  };
  // Each layer sits at its inset; Layer 1 bleeds 1% past its box.
  function renderDoodle(name) {
    $('[data-conflict-doodle]').replaceChildren(...DOODLES[name].map(([file, inset, bleed = '0']) => {
      const box = document.createElement('span');
      box.style.cssText = `position:absolute;inset:${inset}`;
      const img = document.createElement('img');
      img.src = `./assets/doodle-${file}.svg`;
      img.alt = '';
      img.style.cssText = `inset:${bleed};width:auto;height:auto`;
      box.append(img);
      return box;
    }));
  }

  const hoursText = (d) => {
    const h = SITTER.hours[d.getDay()];
    return h ? `${h[0]}–${h[1]}` : null;
  };

  // What would be sent, as single-day items (a several-days booking is one
  // item, checked for time off only).
  function pendingItems() {
    if (state.mode === 'multi') return [{ date: state.startDate, endDate: effectiveEndDate(), start: state.startTime, end: state.endTime }];
    if (listed()) return state.items.map((it) => ({ ...it }));
    return [{ date: state.startDate, start: state.startTime, end: state.endTime }];
  }
  function spanIssue(it) {
    for (let d = it.date; d <= it.endDate; d = addDays(d, 1)) if (isAway(d)) return 'away';
    return 'ok';
  }

  function openConflict(items) {
    const issues = items.map((it) => (it.endDate ? spanIssue(it) : issueOf(it)));
    if (issues.every((x) => x === 'ok')) { send(items); return; }
    closeTimePicker({ refocus: false });
    const title = $('[data-conflict-title]');
    const p = (html) => { const el = document.createElement('p'); el.className = 'conflict-text'; el.innerHTML = html; return el; };

    if (items.length === 1 && issues[0] === 'away') {
      renderDoodle('away');
      title.textContent = `${SITTER.first} is away on this date`;
      conflictBody.replaceChildren(p(`She has marked <strong>${timeOffLabel(true)}</strong> as time off, so she’ll most likely decline this booking.`));
      conflictFix.textContent = 'Change date';
      conflictFixAction = () => $(state.mode === 'multi' ? '.span [data-date-field="start"]' : '.when [data-date-field="start"]').click();
    } else if (items.length === 1) {
      const d = items[0].date;
      const h = hoursText(d);
      renderDoodle('hours');
      title.textContent = `${SITTER.first} is usually not available at this time`;
      conflictBody.replaceChildren(p(h
        ? `Her regular hours on ${DOW_LONG[d.getDay()]}s are <strong>${h}.</strong> Bookings outside these hours are often declined.`
        : `She doesn’t usually work on <strong>${DOW_LONG[d.getDay()]}s.</strong> Bookings outside her usual days are often declined.`));
      // On a day she doesn't work, no time fixes it: offer the date.
      conflictFix.textContent = h ? 'Change time' : 'Change date';
      conflictFixAction = () => $(h ? '.when [data-time-field="start"]' : '.when [data-date-field="start"]').click();
    } else {
      renderDoodle('dates');
      title.textContent = `Some dates & times may not work for ${SITTER.first}`;
      // One line per weekday with an hours conflict, then the time off.
      const lines = [];
      const seen = new Set();
      items.forEach((it, i) => {
        const dow = it.date.getDay();
        if (issues[i] !== 'hours' || seen.has(dow)) return;
        seen.add(dow);
        const h = hoursText(it.date);
        lines.push(h ? `– Her usual hours on ${DOW_SHORT[dow]}: <strong>${h}</strong>` : `– She doesn’t usually work on <strong>${DOW_SHORT[dow]}</strong>`);
      });
      if (issues.includes('away')) lines.push(`– Time off: <strong>${timeOffLabel(false)}</strong>`);
      const list = document.createElement('ul');
      list.className = 'conflict-list';
      list.replaceChildren(...items.map((it, i) => {
        const li = document.createElement('li');
        li.innerHTML = '<span><strong></strong><span class="times"></span></span>';
        li.querySelector('strong').textContent = longDate(it.date);
        li.querySelector('.times').textContent = itemTimes(it);
        li.append(issuePill(issues[i]));
        return li;
      }));
      conflictBody.replaceChildren(p(lines.join('<br>')), list);
      conflictFix.textContent = 'Review dates';
      conflictFixAction = () => {
        state.showIssues = true;
        renderForm();
        listEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        flash(listEl.querySelector('.v3-list__items'));
      };
    }
    $('[data-conflict-send]').onclick = () => { closeConflict(); send(items); };
    showSheet(conflictSheet);
    conflictFix.focus({ preventScroll: true, focusVisible: false });
  }
  function closeConflict() {
    if (conflictSheet.hidden) return;
    hideSheet(conflictSheet);
  }
  conflictFix.addEventListener('click', () => {
    closeConflict();
    // After the sheet's close starts, so the next sheet / picker stacks cleanly.
    setTimeout(() => conflictFixAction?.(), 50);
  });

  sendBtn.addEventListener('click', () => openConflict(pendingItems()));

  // ---------- bookings (placeholder) ----------

  const bookingsEl = $('[data-bookings]');
  const bookingsList = $('[data-bookings-list]');
  let sentItems = [];
  const spansDays = (it) => !!it.endDate && !sameDay(it.endDate, it.date);

  function send(items) {
    sentItems = [...sentItems, ...items].sort((a, b) => a.date - b.date || toMinutes(a.start) - toMinutes(b.start));
    bookingsList.replaceChildren(...sentItems.map((it) => {
      const li = document.createElement('li');
      li.className = 'confirm__item';
      li.innerHTML = `
        <span class="confirm__date"><strong></strong><span class="confirm__meta"><span class="confirm__times"></span></span></span>
        <span class="status-pill">Pending</span>`;
      li.querySelector('strong').textContent = spansDays(it)
        ? `${label(it.date)} ${it.start} – ${label(it.endDate)} ${it.end}`
        : longDate(it.date);
      li.querySelector('.confirm__times').textContent = spansDays(it) ? 'Jolana Novotná' : `${itemTimes(it)} · Jolana Novotná`;
      return li;
    }));
    document.body.dataset.view = 'bookings';
    bookingsEl.hidden = false;
    bookingsEl.querySelector('.bookings-page__scroll').scrollTop = 0;
    toast(`${plural(items.length, 'booking request', 'booking requests')} sent to Jolana (prototype).`);
  }

  $('[data-bookings-new]').addEventListener('click', () => {
    bookingsEl.hidden = true;
    delete document.body.dataset.view;
    resetForm();
    sendBtn.focus({ preventScroll: true, focusVisible: false });
  });

  // ---------- reset + global keys ----------

  // A fresh copy of the cloned booking, on the next same weekday.
  function resetForm() {
    const next = addDays(today, ((CLONE.date.getDay() - today.getDay() + 7) % 7) || 7);
    Object.assign(state, {
      mode: 'single', startDate: next, endDate: next, startTime: CLONE.start, endTime: CLONE.end,
      items: [], services: new Set(CLONE.services), showIssues: false,
    });
    keptItems = [];
    renderForm();
    bookingEl.scrollTop = 0;
  }

  // The backdrop and Esc close the topmost sheet only.
  function closeTopSheet() {
    if (isOpen(sheet)) { closeSheet(); return; }
    if (isOpen(conflictSheet)) { closeConflict(); sendBtn.focus({ preventScroll: true, focusVisible: false }); return; }
    if (isOpen(servicesSheet)) { closeServices(); return; }
    closeEdit();
  }
  draggable(sheet, $('[data-grip]'), () => closeSheet());
  draggable(editSheet, $('[data-edit-grip]'), () => closeEdit());
  draggable(servicesSheet, $('[data-services-grip]'), () => closeServices());
  draggable(conflictSheet, $('[data-conflict-grip]'), () => closeConflict());
  backdrop.addEventListener('click', closeTopSheet);
  screen.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTopSheet(); });

  // ---------- prototype settings ----------
  // The page card (desktop) and the pill + dialog (phones) share the
  // switches; they stay in sync and in the URL, so a link keeps them.

  const settingInputs = [...document.querySelectorAll('[data-setting]')];
  const settingsDialog = $('[data-settings-dialog]');

  function syncSettings() {
    settingInputs.forEach((input) => { input.checked = settings[input.dataset.setting]; });
    const url = new URL(location.href);
    if (settings.hours) url.searchParams.delete('hours'); else url.searchParams.set('hours', 'off');
    if (settings.timeOff) url.searchParams.delete('timeoff'); else url.searchParams.set('timeoff', 'off');
    history.replaceState(null, '', url);
  }
  settingInputs.forEach((input) => input.addEventListener('change', () => {
    settings[input.dataset.setting] = input.checked;
    syncSettings();
    if (listed()) renderList(); // conflict marks after "Review dates"
  }));
  $('[data-settings-pill]').addEventListener('click', () => settingsDialog.showModal());
  settingsDialog.addEventListener('click', (e) => { if (e.target === settingsDialog) settingsDialog.close(); });

  syncSettings();
  resetForm();
})();
