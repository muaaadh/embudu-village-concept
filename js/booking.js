/* Embudu Village concept: the booking panel (a demo).
   Self-contained: it builds its own DOM on first open, so pages stay light until someone asks.
   It stores nothing (no storage, no cookies) and sends nothing (no network calls).

   API    EV.book({ room: 'bungalow' | 'water-villa', opener })   opens the panel (always at step 1, Dates)
          EV.book.close()                                          closes it
   Hooks  any [data-book] element opens it; data-book="bungalow" | "water-villa" preselects the room
   Event  document 'ev:booking' { detail: { open: true | false } } on open and close */
(() => {
  'use strict';

  const EV = (window.EV = window.EV || {});
  if (EV.book && EV.book.__bk) return;

  const doc = document;
  const htmlEl = doc.documentElement;
  const EASE = 'cubic-bezier(.22,.8,.24,1)';
  const mqMobile = matchMedia('(max-width: 699px)');
  const mqHang = matchMedia('(min-width: 1000px)');
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mqReduce.matches || EV.reduced === true || htmlEl.classList.contains('reduced');

  /* ------------------------------------------------------------------ facts (content.json) */
  const STEPS = [
    { key: 'dates', name: 'Dates', title: 'When are you coming?' },
    { key: 'room', name: 'Room', title: 'Sand or sea?' },
    { key: 'guests', name: 'Guests', title: 'Who’s coming?' },
    { key: 'transfer', name: 'Transfer', title: 'Getting here' },
    { key: 'extras', name: 'Extras', title: 'A few extras' },
    { key: 'details', name: 'Details', title: 'Your details' },
    { key: 'done', name: 'Done', title: 'Your key tag is ready.' }
  ];
  const IMG = 'https://embuduvillage.eme-devops.com/2023/11/';
  const ROOMS = {
    bungalow: {
      name: 'Superior Beach Bungalow', size: '42 sqm', line: 'On the sand, under the palms.',
      src: IMG + 'superior-beach-hm-feat.jpg', pos: '42% 55%',
      alt: 'Bungalow bedroom under a white-beamed vaulted ceiling with a fan, doors open to sand and sea, and a dark wood bed below two coral-fan prints'
    },
    'water-villa': {
      name: 'Water Villa', size: '47 sqm', line: 'Over the lagoon, with a window in the floor.',
      src: IMG + 'water-bunglow-hm-feat.jpg', pos: '36% 64%',
      alt: 'Lamp-lit Water Villa bedroom with a pale wood four-poster bed, red-brown timber ceiling and a glass floor panel, sliding doors open to a balcony over the sea'
    }
  };
  const FARE = { adult: 98, child: 49, privatePerPerson: 500, privateMin: 2 };
  const EXTRAS = [
    { id: 'all-inclusive', label: 'All Inclusive plan', short: 'All Inclusive' },
    { id: 'private-dining', label: 'Private Dining', short: 'Private Dining' },
    { id: 'celebration', label: 'A celebration package', short: 'Celebration' },
    { id: 'spa', label: 'A Serena Spa treatment', short: 'Serena Spa' }
  ];
  const CELEBRATIONS = [
    { id: 'milestones', name: 'Milestones in Paradise' },
    { id: 'whispers', name: 'Whispers of Forever' },
    { id: 'renewal', name: 'Eternal Love Renewed' }
  ];
  const LIMIT_NOTE = 'Each room sleeps up to 3: three adults, or two adults and a child.';
  const MONTHS_AHEAD = 24;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  // ISO 3166-1 regions (uninhabited ones left out), named by the browser in English
  const REGIONS = ('AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ ' +
    'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
    'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
    'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS ' +
    'MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS ' +
    'RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW ' +
    'TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' ');

  /* ------------------------------------------------------------------ small helpers */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => 'US$' + n.toLocaleString('en-US');
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const pad2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  const sameDay = (a, b) => !!a && !!b && a.getTime() === b.getTime();
  const mon = (d) => MONTHS[d.getMonth()].slice(0, 3);
  const monthName = (d) => MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  const longDate = (d) => `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const shortDate = (d) => `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${mon(d)}`;
  const nightsBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const minView = () => monthStart(today());
  const maxDate = () => addDays(addMonths(minView(), MONTHS_AHEAD), -1);
  const monthsShown = () => (mqMobile.matches ? 1 : 2);
  const isOff = (d) => d < today() || d > maxDate();

  let COUNTRIES = null;
  function countries() {
    if (COUNTRIES) return COUNTRIES;
    try {
      const dn = new Intl.DisplayNames(['en'], { type: 'region' });
      COUNTRIES = [...new Set(REGIONS.map((c) => dn.of(c)).filter((n) => n && n.length > 2))].sort((a, b) => a.localeCompare(b, 'en'));
    } catch (e) { COUNTRIES = []; }
    return COUNTRIES;
  }

  /* ------------------------------------------------------------------ state (lives only while open) */
  let S = null;
  const fresh = (room) => ({
    step: 0, maxStep: 0,
    checkIn: null, checkOut: null, hover: null, focus: null, view: minView(),
    room: ROOMS[room] ? room : null,
    adults: 2, children: 0,
    transfer: null,
    extras: new Set(), celebration: null,
    details: { first: '', last: '', email: '', country: '', requests: '' },
    touched: {}, tried: false,
    ref: 'DEMO-' + (1000 + Math.floor(Math.random() * 9000))
  });
  const nights = () => (S.checkIn && S.checkOut ? nightsBetween(S.checkIn, S.checkOut) : 0);
  const guestsText = () => count(S.adults, 'adult', 'adults') + (S.children ? ', ' + count(S.children, 'child', 'children') : '');
  const rangeText = (a, b) => (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
    ? `${a.getDate()} to ${b.getDate()} ${mon(b)}` : `${a.getDate()} ${mon(a)} to ${b.getDate()} ${mon(b)}`);
  function transferQuote(kind) {
    const a = S.adults, c = S.children;
    if (kind === 'shared') {
      const total = a * FARE.adult + c * FARE.child;
      const math = `${count(a, 'adult', 'adults')} × ${money(FARE.adult)}` + (c ? ` + ${count(c, 'child', 'children')} × ${money(FARE.child)}` : '');
      return { total, math: `${math} = ${money(total)}, return` };
    }
    const people = a + c;
    const billed = Math.max(FARE.privateMin, people);
    const total = billed * FARE.privatePerPerson;
    const math = people < FARE.privateMin ? `Minimum two: 2 × ${money(FARE.privatePerPerson)} = ${money(total)}` : `${count(people, 'guest', 'guests')} × ${money(FARE.privatePerPerson)} = ${money(total)}`;
    return { total, math };
  }
  function extrasList(short) {
    return EXTRAS.filter((x) => S.extras.has(x.id)).map((x) => {
      if (x.id === 'celebration' && S.celebration) return CELEBRATIONS.find((c) => c.id === S.celebration).name;
      return short ? x.short : x.label;
    });
  }

  /* ------------------------------------------------------------------ DOM */
  let root, panel, body, titleEl, stepLabel, progress, reasonEl, backBtn, nextBtn, liveEl, mtag, mtagBtn, mtagRows;
  let isOpen = false, opener = null, closeTimer = 0, inerted = [], lockedVia = null, lastSig = null;

  function build() {
    root = doc.createElement('div');
    root.className = 'bk';
    root.id = 'ev-booking';
    root.hidden = true;
    root.setAttribute('data-lenis-prevent', '');
    root.innerHTML = `
      <div class="bk-scrim" data-bk-close></div>
      <div class="bk-hang" aria-hidden="true">
        <div class="bk-sway">
          <span class="bk-cord"></span>
          <svg class="bk-ring bk-ring--back" viewBox="0 0 40 70" width="40" height="70" focusable="false"><ellipse cx="20" cy="32" rx="9" ry="30"/><ellipse class="bk-ring__hi" cx="19.4" cy="31.4" rx="8.6" ry="29.4"/></svg>
          <div class="bk-flip">
            <div class="bk-card">
              <div class="bk-face bk-face--front">
                <p class="bk-tag__brand">Embudu Village</p>
                <span class="bk-tag__rule"></span>
                <dl class="bk-tag__list" data-tag-rows></dl>
              </div>
              <div class="bk-face bk-face--back">
                <p class="bk-tag__brand">Embudu Village</p>
                <span class="bk-tag__rule"></span>
                <div class="bk-tag__back" data-tag-back></div>
              </div>
            </div>
          </div>
          <svg class="bk-ring bk-ring--front" viewBox="0 0 40 70" width="40" height="70" focusable="false"><path d="M12.6 15.5 A9 30 0 0 0 11.9 45"/><path class="bk-ring__hi" d="M12.2 15.4 A8.6 29.4 0 0 0 11.5 44.2"/></svg>
        </div>
      </div>
      <section class="bk-panel" role="dialog" aria-modal="true" aria-labelledby="bk-label">
        <div class="bk-head" data-bk-drag>
          <span class="bk-grab" aria-hidden="true"></span>
          <div class="bk-head__row">
            <h2 class="bk-label" id="bk-label">Plan your stay</h2>
            <button type="button" class="bk-x" data-bk-close aria-label="Close booking"><span aria-hidden="true"></span></button>
          </div>
          <p class="bk-steplabel" aria-hidden="true"></p>
          <h3 class="bk-title" tabindex="-1"></h3>
          <div class="bk-progress" role="progressbar" aria-label="Booking progress" aria-valuemin="1" aria-valuemax="7">${'<span></span>'.repeat(7)}</div>
        </div>
        <div class="bk-mtag">
          <div class="bk-mtag__card">
            <div class="bk-mtag__face bk-mtag__face--front">
              <button type="button" class="bk-mtag__btn" aria-expanded="false" aria-controls="bk-mtag-rows">
                <span class="bk-vh">Your key tag: </span><span class="bk-mtag__sum"></span>
                <span class="bk-mtag__more"><span class="bk-mtag__moretext">Details</span><span class="bk-chev" aria-hidden="true"></span></span>
              </button>
              <dl class="bk-tag__list bk-mtag__rows" id="bk-mtag-rows" data-tag-rows hidden></dl>
            </div>
            <div class="bk-mtag__face bk-mtag__face--back" aria-hidden="true"></div>
          </div>
        </div>
        <div class="bk-body"></div>
        <div class="bk-foot">
          <p class="bk-reason" id="bk-reason"></p>
          <div class="bk-foot__btns">
            <button type="button" class="bk-btn bk-btn--ghost" data-bk-back>Back</button>
            <button type="button" class="bk-btn bk-btn--shell" data-bk-next aria-describedby="bk-reason">Continue</button>
          </div>
        </div>
        <p class="bk-vh" aria-live="polite" aria-atomic="true" data-bk-live></p>
      </section>`;
    doc.body.appendChild(root);

    panel = root.querySelector('.bk-panel');
    body = root.querySelector('.bk-body');
    titleEl = root.querySelector('.bk-title');
    stepLabel = root.querySelector('.bk-steplabel');
    progress = root.querySelector('.bk-progress');
    reasonEl = root.querySelector('.bk-reason');
    backBtn = root.querySelector('[data-bk-back]');
    nextBtn = root.querySelector('[data-bk-next]');
    liveEl = root.querySelector('[data-bk-live]');
    mtag = root.querySelector('.bk-mtag');
    mtagBtn = root.querySelector('.bk-mtag__btn');
    mtagRows = root.querySelector('.bk-mtag__rows');

    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    panel.addEventListener('mouseover', onOver);
    panel.addEventListener('mouseleave', onLeaveCal);
    panel.addEventListener('focusin', onFocusIn);
    panel.addEventListener('input', onInput);
    panel.addEventListener('change', onChange);
    panel.addEventListener('focusout', onFocusOut);
    panel.addEventListener('submit', (e) => { e.preventDefault(); next(); });
    initDrag();
    const onMq = () => { if (isOpen && S.step === 0) renderCal(); };
    window.addEventListener('resize', () => { if (isOpen) syncScrollable(); }, { passive: true });
    mqMobile.addEventListener ? mqMobile.addEventListener('change', onMq) : mqMobile.addListener(onMq);
  }

  const q = (sel) => panel.querySelector(sel);
  const qa = (sel, el) => Array.from((el || panel).querySelectorAll(sel));

  function announce(text) {
    liveEl.textContent = '';
    setTimeout(() => { if (liveEl) liveEl.textContent = text; }, 60);
  }

  /* ------------------------------------------------------------------ open / close */
  function open(opts) {
    opts = opts || {};
    if (!root) build();
    const room = ROOMS[opts.room] ? opts.room : null;
    if (isOpen) {
      if (room) { S.room = room; if (S.step === 1) renderStep(0); updateTag(); }
      return;
    }
    clearTimeout(closeTimer);
    S = fresh(room);
    S.focus = today();
    lastSig = null;
    opener = opts.opener || (doc.activeElement !== doc.body ? doc.activeElement : null);
    isOpen = true;
    root.hidden = false;
    root.classList.remove('is-closing', 'is-flipped', 'is-expanded');
    setExpanded(false);
    goTo(0, 0);
    void root.offsetWidth; // commit the closed position so the slide runs
    root.classList.add('is-open');
    lock();
    doc.dispatchEvent(new CustomEvent('ev:booking', { detail: { open: true } }));
    applyInert();
    requestAnimationFrame(applyInert); // in case another layer (the menu) restored inert on close
    doc.addEventListener('focusin', guardFocus, true);
    titleEl.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    closeMonthList(false);
    root.classList.remove('is-open');
    root.classList.add('is-closing');
    doc.removeEventListener('focusin', guardFocus, true);
    releaseInert();
    unlock();
    doc.dispatchEvent(new CustomEvent('ev:booking', { detail: { open: false } }));
    const back = opener; opener = null;
    const restore = () => { if (back && back.isConnected && typeof back.focus === 'function') back.focus({ preventScroll: true }); };
    restore();
    if (back && doc.activeElement !== back) requestAnimationFrame(restore);
    const finish = () => {
      if (isOpen) return;
      root.hidden = true;
      root.classList.remove('is-closing', 'is-flipped', 'is-expanded');
      body.replaceChildren();
      S = null; lastSig = null;
      liveEl.textContent = '';
      panel.style.transform = '';
    };
    clearTimeout(closeTimer);
    closeTimer = setTimeout(finish, reduced() ? 0 : 760);
  }

  function applyInert() {
    if (!isOpen) return;
    for (const el of Array.from(doc.body.children)) {
      if (el === root || el.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName)) continue;
      el.inert = true;
      inerted.push(el);
    }
  }
  function releaseInert() { inerted.forEach((el) => { el.inert = false; }); inerted = []; }

  function lock() {
    if (typeof EV.lockScroll === 'function') { EV.lockScroll(); lockedVia = 'ev'; return; }
    const gap = window.innerWidth - htmlEl.clientWidth;
    htmlEl.style.overflow = 'hidden';
    if (gap > 0) doc.body.style.paddingRight = gap + 'px';
    if (EV.lenis && EV.lenis.stop) EV.lenis.stop();
    lockedVia = 'self';
  }
  function unlock() {
    if (lockedVia === 'ev' && typeof EV.unlockScroll === 'function') EV.unlockScroll();
    else if (lockedVia === 'self') {
      htmlEl.style.overflow = '';
      doc.body.style.paddingRight = '';
      if (EV.lenis && EV.lenis.start) EV.lenis.start();
    }
    lockedVia = null;
  }

  function guardFocus(e) {
    if (isOpen && !root.contains(e.target)) titleEl.focus({ preventScroll: true });
  }

  function focusables() {
    return qa('a[href], button, input, select, textarea, [tabindex]').filter((el) =>
      !el.disabled && el.tabIndex >= 0 && !el.closest('[hidden]') && !el.closest('[inert]') && el.getClientRects().length > 0);
  }

  /* ------------------------------------------------------------------ steps */
  function goTo(step, dir) {
    closeMonthList(false);
    S.step = step;
    S.maxStep = Math.max(S.maxStep, step);
    if (step === 6) setExpanded(false);
    renderStep(dir);
    updateHead(dir);
    updateFoot();
    updateTag();
    body.scrollTop = 0;
    if (dir) titleEl.focus({ preventScroll: true });
  }

  function next() {
    if (S.step === 6) { close(); return; }
    const reason = reasonFor(S.step);
    if (reason) { nudge(reason); return; }
    goTo(S.step + 1, 1);
  }
  function back() { if (S.step > 0 && S.step < 6) goTo(S.step - 1, -1); }

  function nudge(reason) {
    announce(reason);
    reasonEl.classList.remove('is-flash');
    void reasonEl.offsetWidth;
    reasonEl.classList.add('is-flash');
    if (S.step === 5) {
      S.tried = true;
      validateAll(true);
      const bad = q('[aria-invalid="true"]');
      if (bad) bad.focus();
    }
  }

  function reasonFor(step) {
    if (step === 0) {
      if (!S.checkIn) return 'Choose a check-in date to continue.';
      if (!S.checkOut) return 'Now choose a check-out date.';
    }
    if (step === 1 && !S.room) return 'Choose a room to continue.';
    if (step === 3 && !S.transfer) return 'Choose a boat to continue.';
    if (step === 5) {
      const d = S.details;
      const miss = [];
      if (!d.first.trim()) miss.push('first name');
      if (!d.last.trim()) miss.push('last name');
      if (!d.email.trim()) miss.push('email');
      if (!d.country) miss.push('country');
      const badEmail = !!d.email.trim() && !emailOk(d.email);
      const list = miss.length > 1 ? miss.slice(0, -1).join(', ') + ' and ' + miss[miss.length - 1] : miss[0];
      if (miss.length && badEmail) return `Add your ${list}, and check the email address.`;
      if (miss.length) return `Add your ${list} to finish.`;
      if (badEmail) return 'Check the email address to finish.';
    }
    return '';
  }
  function statusFor(step) {
    if (step === 0 && S.checkIn && S.checkOut) return `${count(nights(), 'night', 'nights')}. Check-in 14:00, check-out 12:00.`;
    if (step === 4) return 'Optional. Skip it if you like.';
    return '';
  }

  function updateHead(dir) {
    const st = STEPS[S.step];
    stepLabel.textContent = `Step ${S.step + 1} of 7`;
    titleEl.textContent = st.title;
    progress.setAttribute('aria-valuenow', String(S.step + 1));
    progress.setAttribute('aria-valuetext', `Step ${S.step + 1} of 7: ${st.name}`);
    Array.from(progress.children).forEach((seg, i) => {
      seg.className = i < S.step ? 'is-done' : i === S.step ? 'is-current' : '';
    });
    if (dir && !reduced()) titleEl.animate([{ opacity: 0, transform: `translateX(${dir * 12}px)` }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
  }

  function updateFoot() {
    const st = S.step;
    backBtn.hidden = st === 0 || st === 6;
    nextBtn.textContent = st === 5 ? 'Finish' : st === 6 ? 'Close' : 'Continue';
    const reason = st === 6 ? '' : reasonFor(st);
    nextBtn.setAttribute('aria-disabled', reason ? 'true' : 'false');
    reasonEl.textContent = reason || statusFor(st);
    reasonEl.classList.toggle('is-ok', !reason);
    panel.classList.toggle('is-done', st === 6);
  }

  const builders = [stepDates, stepRoom, stepGuests, stepTransfer, stepExtras, stepDetails, stepDone];

  function renderStep(dir) {
    const el = doc.createElement('div');
    el.className = 'bk-step bk-step--' + STEPS[S.step].key;
    el.innerHTML = builders[S.step]();
    body.replaceChildren(el);
    if (S.step === 0) renderCal();
    if (S.step === 1) hookImages(el);
    if (S.step === 2) updateGuests();
    if (S.step === 3) updateTransfer();
    if (S.step === 5) fillCountries();
    if (dir && !reduced()) el.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
    requestAnimationFrame(syncScrollable);
  }

  // a scrolling body with nothing focusable in it (the last step) must still be reachable by keyboard
  function syncScrollable() {
    if (!body || !S) return;
    const scrolls = body.scrollHeight > body.clientHeight + 2;
    const hasFocusable = !!body.querySelector('a[href], button, input, select, textarea, [tabindex="0"]');
    if (scrolls && !hasFocusable) {
      body.tabIndex = 0;
      body.setAttribute('role', 'region');
      body.setAttribute('aria-label', STEPS[S.step].name + ' details');
    } else {
      body.removeAttribute('tabindex');
      body.removeAttribute('role');
      body.removeAttribute('aria-label');
    }
  }

  /* ---------- 1. Dates */
  function stepDates() {
    return `
      <div class="bk-cal">
        <div class="bk-cal__bar">
          <button type="button" class="bk-cal__pick" data-cal-pick aria-expanded="false" aria-controls="bk-monthlist"><span class="bk-cal__picktext" id="bk-m0"></span><span class="bk-chev" aria-hidden="true"></span></button>
          <div class="bk-cal__nav">
            <button type="button" class="bk-round bk-round--prev" data-cal="-1" aria-label="Previous month"><span class="bk-chev" aria-hidden="true"></span></button>
            <button type="button" class="bk-round bk-round--next" data-cal="1" aria-label="Next month"><span class="bk-chev" aria-hidden="true"></span></button>
          </div>
          <div class="bk-monthlist" id="bk-monthlist" role="group" aria-label="Choose a month" hidden></div>
        </div>
        <div class="bk-cal__months" data-cal-wrap></div>
        <p class="bk-vh" id="bk-cal-help">Arrow keys move by day and week, Page Up and Page Down by month. Enter or Space chooses a date.</p>
      </div>
      <div class="bk-stay">
        <p class="bk-stay__nights" data-stay-nights></p>
        <p class="bk-stay__range" data-stay-range></p>
        <p class="bk-stay__times">Check-in 14:00 · Check-out 12:00</p>
      </div>`;
  }

  function clampView(v) {
    const min = minView();
    const max = addMonths(min, MONTHS_AHEAD - monthsShown());
    return v < min ? min : v > max ? max : v;
  }

  function monthHTML(m0, i) {
    const y = m0.getFullYear(), m = m0.getMonth();
    const lead = (m0.getDay() + 6) % 7;
    const days = daysIn(y, m);
    let rows = '', cells = '', col = 0;
    for (let k = 0; k < lead; k++, col++) cells += '<td class="bk-c bk-c--pad"></td>';
    for (let day = 1; day <= days; day++) {
      cells += `<td class="bk-c" data-date="${ymd(new Date(y, m, day))}" data-col="${col}"${day === days ? ' data-last' : ''} tabindex="-1"><span class="bk-day">${day}</span></td>`;
      col++;
      if (col === 7) { rows += `<tr>${cells}</tr>`; cells = ''; col = 0; }
    }
    if (col) { for (; col < 7; col++) cells += '<td class="bk-c bk-c--pad"></td>'; rows += `<tr>${cells}</tr>`; }
    const head = WEEK.map((w) => `<th scope="col"><span class="bk-vh">${w}</span><span aria-hidden="true">${w.slice(0, 2)}</span></th>`).join('');
    const title = i === 0 ? '' : `<h4 class="bk-cal__title" id="bk-m${i}">${monthName(m0)}</h4>`;
    return `<div class="bk-cal__month">${title}<table class="bk-grid" role="grid" aria-labelledby="bk-m${i}" aria-describedby="bk-cal-help"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function renderCal() {
    const wrap = q('[data-cal-wrap]');
    if (!wrap) return;
    const n = monthsShown();
    S.view = clampView(S.view);
    let out = '';
    for (let i = 0; i < n; i++) out += monthHTML(addMonths(S.view, i), i);
    wrap.innerHTML = out;
    const pick = q('[data-cal-pick]');
    q('#bk-m0').textContent = monthName(S.view);
    pick.setAttribute('aria-label', monthName(S.view) + ', choose a month');
    setAria(q('[data-cal="-1"]'), S.view <= minView());
    setAria(q('[data-cal="1"]'), S.view >= addMonths(minView(), MONTHS_AHEAD - n));
    paintCal();
    updateStay();
  }

  function setAria(btn, off) { if (btn) btn.setAttribute('aria-disabled', off ? 'true' : 'false'); }

  function paintCal() {
    const wrap = q('[data-cal-wrap]');
    if (!wrap) return;
    const t = today();
    const a = S.checkIn, b = S.checkOut;
    const pEnd = !b && a && S.hover && S.hover > a ? S.hover : null;
    const end = b || pEnd;
    const fKey = S.focus ? ymd(S.focus) : '';
    let focusSet = false, firstOn = null;
    qa('td[data-date]', wrap).forEach((td) => {
      const d = parseYmd(td.dataset.date);
      const off = isOff(d);
      const isStart = sameDay(d, a), isEnd = sameDay(d, b), isPEnd = sameDay(d, pEnd);
      const inside = a && end && d > a && d < end;
      const band = a && end && (isStart || inside || sameDay(d, end));
      const col = +td.dataset.col;
      const cls = ['bk-c'];
      if (off) cls.push('bk-c--off');
      if (sameDay(d, t)) cls.push('bk-c--today');
      if (isStart) cls.push('bk-c--start');
      if (isEnd) cls.push('bk-c--end');
      if (isPEnd) cls.push('bk-c--pend');
      if (band) {
        cls.push('bk-c--band');
        if (!b) cls.push('bk-c--preview');
        if (!isStart && (col === 0 || d.getDate() === 1)) cls.push('bk-c--l');
        if (!sameDay(d, end) && (col === 6 || td.hasAttribute('data-last'))) cls.push('bk-c--r');
        if (sameDay(d, end)) cls.push('bk-c--tail');
      }
      td.className = cls.join(' ');
      let label = longDate(d);
      if (sameDay(d, t)) label += ', today';
      if (isStart) label += ', check-in';
      else if (isEnd) label += ', check-out';
      else if (b && inside) label += ', in your stay';
      if (off) label += ', unavailable';
      td.setAttribute('aria-label', label);
      td.setAttribute('aria-selected', isStart || isEnd || (b && inside) ? 'true' : 'false');
      if (off) td.setAttribute('aria-disabled', 'true'); else td.removeAttribute('aria-disabled');
      const isF = td.dataset.date === fKey;
      td.tabIndex = isF ? 0 : -1;
      if (isF) focusSet = true;
      if (!off && !firstOn) firstOn = td;
    });
    if (!focusSet && firstOn) { firstOn.tabIndex = 0; S.focus = parseYmd(firstOn.dataset.date); }
  }

  function updateStay() {
    const n = q('[data-stay-nights]'), r = q('[data-stay-range]');
    if (!n) return;
    if (S.checkIn && S.checkOut) {
      n.textContent = count(nights(), 'night', 'nights');
      r.textContent = `${shortDate(S.checkIn)} to ${shortDate(S.checkOut)}`;
    } else if (S.checkIn) {
      n.textContent = 'Check-in ' + shortDate(S.checkIn);
      r.textContent = 'Now choose your check-out date.';
    } else {
      n.textContent = 'Choose your dates';
      r.textContent = 'Check-in first, then check-out.';
    }
  }

  function selectDate(d) {
    if (isOff(d)) { announce('That date is not available.'); return; }
    const a = S.checkIn, b = S.checkOut;
    if (!a || b || d <= a) {
      S.checkIn = d; S.checkOut = null; S.hover = null;
      announce(`Check-in ${longDate(d)}. Now choose your check-out date.`);
    } else {
      S.checkOut = d; S.hover = null;
      announce(`Check-out ${longDate(d)}. ${count(nights(), 'night', 'nights')}.`);
      preloadRooms();
    }
    S.focus = d;
    paintCal();
    updateStay();
    updateFoot();
    updateTag();
  }

  function moveFocus(d) {
    const min = today(), max = maxDate();
    if (d < min) d = min;
    if (d > max) d = max;
    S.focus = d;
    if (S.checkIn && !S.checkOut) S.hover = d;
    const n = monthsShown();
    const m = monthStart(d);
    let v = S.view;
    if (m < v) v = m;
    else if (m > addMonths(v, n - 1)) v = addMonths(m, -(n - 1));
    if (v.getTime() !== S.view.getTime()) { S.view = v; renderCal(); } else paintCal();
    const td = q(`td[data-date="${ymd(d)}"]`);
    if (td) td.focus();
  }

  function calKey(e, td) {
    const d = parseYmd(td.dataset.date);
    const dow = (d.getDay() + 6) % 7;
    const monthsAway = (n) => { const t = addMonths(d, n); return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), daysIn(t.getFullYear(), t.getMonth()))); };
    let to = null;
    switch (e.key) {
      case 'ArrowLeft': to = addDays(d, -1); break;
      case 'ArrowRight': to = addDays(d, 1); break;
      case 'ArrowUp': to = addDays(d, -7); break;
      case 'ArrowDown': to = addDays(d, 7); break;
      case 'Home': to = addDays(d, -dow); break;
      case 'End': to = addDays(d, 6 - dow); break;
      case 'PageUp': to = monthsAway(e.shiftKey ? -12 : -1); break;
      case 'PageDown': to = monthsAway(e.shiftKey ? 12 : 1); break;
      case 'Enter': case ' ': e.preventDefault(); selectDate(d); return;
      default: return;
    }
    e.preventDefault();
    moveFocus(to);
  }

  function shiftView(n) {
    const v = clampView(addMonths(S.view, n));
    if (v.getTime() === S.view.getTime()) return;
    S.view = v;
    const last = addMonths(v, monthsShown());
    if (!S.focus || S.focus < v || S.focus >= last) S.focus = v < today() ? today() : v;
    renderCal();
  }

  function openMonthList() {
    const list = q('#bk-monthlist'), pick = q('[data-cal-pick]');
    if (!list) return;
    const min = minView();
    let html = '';
    for (let i = 0; i < MONTHS_AHEAD; i++) {
      const m = addMonths(min, i);
      const cur = m.getTime() === S.view.getTime();
      html += `<button type="button" data-month="${i}"${cur ? ' aria-current="true"' : ''}><span aria-hidden="true">${mon(m)} ${m.getFullYear()}</span><span class="bk-vh">${monthName(m)}</span></button>`;
    }
    list.innerHTML = html;
    list.hidden = false;
    pick.setAttribute('aria-expanded', 'true');
    const cur = list.querySelector('[aria-current="true"]') || list.firstElementChild;
    cur.focus();
  }
  function closeMonthList(refocus) {
    if (!panel) return false;
    const list = q('#bk-monthlist');
    if (!list || list.hidden) return false;
    list.hidden = true;
    const pick = q('[data-cal-pick]');
    pick.setAttribute('aria-expanded', 'false');
    if (refocus) pick.focus();
    return true;
  }
  function pickMonth(i) {
    const m = addMonths(minView(), i);
    closeMonthList(false);
    S.view = clampView(m);
    S.focus = m < today() ? today() : m;
    if (S.checkIn && !S.checkOut) S.hover = null;
    renderCal();
    const td = q('td[tabindex="0"]');
    if (td) td.focus();
  }

  /* ---------- 2. Room */
  function stepRoom() {
    return `<fieldset class="bk-rooms"><legend class="bk-vh">Choose a room</legend>${Object.keys(ROOMS).map((id) => {
      const r = ROOMS[id];
      return `
      <label class="bk-room">
        <input class="bk-hidden-input" type="radio" name="bk-room" value="${id}"${S.room === id ? ' checked' : ''} aria-labelledby="bk-room-${id}" aria-describedby="bk-room-${id}-d">
        <span class="bk-room__media"><img src="${r.src}" alt="${esc(r.alt)}" width="1200" height="850" decoding="async" style="object-position:${r.pos}"><span class="bk-room__failed" aria-hidden="true">${esc(r.alt)}</span></span>
        <span class="bk-room__text">
          <span class="bk-room__name" id="bk-room-${id}">${r.name}</span>
          <span class="bk-room__d" id="bk-room-${id}-d">
            <span class="bk-room__facts"><span class="bk-nw">${r.size}</span> · <span class="bk-nw">Sleeps up to 3</span></span>
            <span class="bk-room__line">${r.line}</span>
            <span class="bk-room__rate">Rates on request</span>
          </span>
        </span>
        <span class="bk-mark" aria-hidden="true"></span>
      </label>`;
    }).join('')}</fieldset>`;
  }
  function hookImages(el) {
    qa('img', el).forEach((img) => {
      const fail = () => img.parentElement.classList.add('is-failed');
      if (img.complete && img.naturalWidth === 0 && img.src) fail();
      else img.addEventListener('error', fail, { once: true });
    });
  }
  let preloaded = false;
  function preloadRooms() {
    if (preloaded) return;
    preloaded = true;
    Object.values(ROOMS).forEach((r) => { const i = new Image(); i.decoding = 'async'; i.src = r.src; });
  }

  /* ---------- 3. Guests */
  function stepGuests() {
    const row = (key, label, one) => `
      <div class="bk-counter" role="group" aria-labelledby="bk-${key}-l">
        <span class="bk-counter__label" id="bk-${key}-l">${label}</span>
        <span class="bk-counter__ctrl">
          <button type="button" class="bk-round bk-round--minus" data-count="${key}" data-delta="-1" aria-label="Remove ${one}"><span aria-hidden="true"></span></button>
          <output class="bk-counter__value" data-value="${key}" aria-live="polite"></output>
          <button type="button" class="bk-round bk-round--plus" data-count="${key}" data-delta="1" aria-label="Add ${one}"><span aria-hidden="true"></span></button>
        </span>
      </div>`;
    return `
      <div class="bk-counters">${row('adults', 'Adults', 'an adult')}${row('children', 'Children', 'a child')}</div>
      <p class="bk-limit" id="bk-limit">${LIMIT_NOTE}</p>`;
  }
  function guestLimits() {
    const total = S.adults + S.children;
    return {
      adultsMinus: S.adults <= 1,
      adultsPlus: S.adults >= 3 || total >= 3,
      childrenMinus: S.children <= 0,
      childrenPlus: S.children >= 1 || total >= 3
    };
  }
  function updateGuests() {
    const L = guestLimits();
    const set = (key, n, one, many) => {
      const out = q(`[data-value="${key}"]`);
      if (out) out.innerHTML = `<span aria-hidden="true">${n}</span><span class="bk-vh">${count(n, one, many)}</span>`;
    };
    set('adults', S.adults, 'adult', 'adults');
    set('children', S.children, 'child', 'children');
    const btn = (key, d) => q(`[data-count="${key}"][data-delta="${d}"]`);
    const limitHit = L.adultsPlus || L.childrenPlus;
    [['adults', -1, L.adultsMinus], ['adults', 1, L.adultsPlus], ['children', -1, L.childrenMinus], ['children', 1, L.childrenPlus]].forEach(([k, d, off]) => {
      const b = btn(k, d);
      if (!b) return;
      setAria(b, off);
      if (off && d > 0) b.setAttribute('aria-describedby', 'bk-limit'); else b.removeAttribute('aria-describedby');
    });
    const note = q('#bk-limit');
    if (note) note.classList.toggle('is-active', limitHit);
  }
  function changeCount(key, delta, btn) {
    if (btn.getAttribute('aria-disabled') === 'true') {
      announce(delta > 0 ? LIMIT_NOTE : key === 'adults' ? 'At least one adult stays in each room.' : 'No children added.');
      if (delta > 0) flash(q('#bk-limit'));
      return;
    }
    S[key] += delta;
    updateGuests();
    updateTag();
  }
  function flash(el) {
    if (!el) return;
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
  }

  /* ---------- 4. Transfer */
  function stepTransfer() {
    const opt = (id, name, fare) => `
      <label class="bk-option">
        <input class="bk-hidden-input" type="radio" name="bk-transfer" value="${id}"${S.transfer === id ? ' checked' : ''} aria-labelledby="bk-t-${id}" aria-describedby="bk-t-${id}-d">
        <span class="bk-mark bk-mark--radio" aria-hidden="true"></span>
        <span class="bk-option__top" id="bk-t-${id}"><span class="bk-option__name">${name}</span><span class="bk-option__price" data-price="${id}"></span></span>
        <span class="bk-option__d" id="bk-t-${id}-d"><span class="bk-option__fare">${fare}</span><span class="bk-option__math" data-math="${id}"></span></span>
      </label>`;
    return `
      <p class="bk-for">Priced for ${guestsText()}.</p>
      <fieldset class="bk-options"><legend class="bk-vh">Choose a transfer</legend>
        ${opt('shared', 'Shared speedboat', `${money(FARE.adult)} per adult, ${money(FARE.child)} per child, return`)}
        ${opt('private', 'Private speedboat', `${money(FARE.privatePerPerson)} per person, minimum two`)}
      </fieldset>
      <div class="bk-total" data-total aria-live="polite"></div>
      <p class="bk-note bk-note--strong">About 20 minutes from Velana International Airport. We meet you at Kaimoo booth A10.</p>
      <p class="bk-note">Transfers are mandatory and arranged through the resort. Fares from 1 Nov 2026.</p>`;
  }
  function updateTransfer() {
    ['shared', 'private'].forEach((k) => {
      const qt = transferQuote(k);
      const p = q(`[data-price="${k}"]`), m = q(`[data-math="${k}"]`);
      if (p) p.textContent = money(qt.total);
      if (m) m.textContent = qt.math;
    });
    const t = q('[data-total]');
    if (t) {
      if (S.transfer) {
        const qt = transferQuote(S.transfer);
        t.innerHTML = `<span class="bk-total__label">Transfer total</span><span class="bk-total__value">${money(qt.total)}</span>`;
        t.hidden = false;
      } else { t.innerHTML = ''; t.hidden = true; }
    }
  }

  /* ---------- 5. Extras */
  function stepExtras() {
    const chips = EXTRAS.map((x) => `<button type="button" class="bk-chip" data-extra="${x.id}" aria-pressed="${S.extras.has(x.id)}"><span class="bk-chip__tick" aria-hidden="true"></span>${x.label}</button>`).join('');
    const cels = CELEBRATIONS.map((c) => `<label class="bk-chip bk-chip--radio"><input class="bk-hidden-input" type="radio" name="bk-cel" value="${c.id}"${S.celebration === c.id ? ' checked' : ''}><span class="bk-chip__dot" aria-hidden="true"></span>${c.name}</label>`).join('');
    return `
      <div class="bk-chips" role="group" aria-label="Extras">${chips}</div>
      <div class="bk-cel" data-cel${S.extras.has('celebration') ? '' : ' hidden'}>
        <fieldset><legend class="bk-cel__legend">Which celebration?</legend><div class="bk-chips">${cels}</div></fieldset>
      </div>
      <p class="bk-note">Priced by reservations</p>`;
  }
  function toggleExtra(id, btn) {
    const on = !S.extras.has(id);
    if (on) S.extras.add(id); else S.extras.delete(id);
    btn.setAttribute('aria-pressed', String(on));
    if (id === 'celebration') {
      const box = q('[data-cel]');
      if (box) {
        box.hidden = !on;
        if (on && !reduced()) box.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
      }
      if (!on) S.celebration = null;
    }
    updateTag();
  }

  /* ---------- 6. Details */
  const FIELDS = {
    first: { msg: () => 'Add your first name.' },
    last: { msg: () => 'Add your last name.' },
    email: { msg: (v) => (v.trim() ? 'Check the email address, like name@example.com.' : 'Add an email address, like name@example.com.') },
    country: { msg: () => 'Choose your country.' }
  };
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const fieldOk = (k) => (k === 'email' ? emailOk(S.details.email) : !!S.details[k].trim());

  function stepDetails() {
    const d = S.details;
    const field = (k, label, attrs) => `
      <div class="bk-field">
        <label for="bk-${k}">${label}</label>
        <input class="bk-input" id="bk-${k}" name="${k}" ${attrs} value="${esc(d[k])}" aria-describedby="bk-${k}-err" required>
        <p class="bk-err" id="bk-${k}-err" hidden></p>
      </div>`;
    return `
      <form class="bk-form" novalidate>
        <div class="bk-two">
          ${field('first', 'First name', 'type="text" autocomplete="given-name" autocapitalize="words" spellcheck="false"')}
          ${field('last', 'Last name', 'type="text" autocomplete="family-name" autocapitalize="words" spellcheck="false"')}
        </div>
        ${field('email', 'Email', 'type="email" autocomplete="email" inputmode="email" spellcheck="false"')}
        <div class="bk-field">
          <label for="bk-country">Country</label>
          <span class="bk-select"><select class="bk-input" id="bk-country" name="country" autocomplete="country-name" aria-describedby="bk-country-err" required></select></span>
          <p class="bk-err" id="bk-country-err" hidden></p>
        </div>
        <div class="bk-field">
          <label for="bk-requests">Special requests <span class="bk-optional">(optional)</span></label>
          <textarea class="bk-input" id="bk-requests" name="requests" rows="3" maxlength="600">${esc(d.requests)}</textarea>
        </div>
        <p class="bk-note">Demo only: nothing you type here leaves this page.</p>
        <button type="submit" class="bk-vh" tabindex="-1" aria-hidden="true">Finish</button>
      </form>`;
  }
  function fillCountries() {
    const sel = q('#bk-country');
    if (!sel) return;
    const list = countries();
    if (!list.length) { // very old browser: fall back to a text field
      const input = doc.createElement('input');
      input.className = 'bk-input'; input.id = 'bk-country'; input.name = 'country'; input.type = 'text';
      input.autocomplete = 'country-name'; input.required = true; input.value = S.details.country;
      input.setAttribute('aria-describedby', 'bk-country-err');
      sel.parentElement.replaceWith(input);
      return;
    }
    sel.innerHTML = '<option value="">Choose a country</option>' + list.map((c) => `<option${c === S.details.country ? ' selected' : ''}>${esc(c)}</option>`).join('');
  }
  function showError(k, show) {
    const input = q('#bk-' + k), err = q(`#bk-${k}-err`);
    if (!input || !err) return;
    const bad = show && !fieldOk(k);
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    err.hidden = !bad;
    err.textContent = bad ? FIELDS[k].msg(S.details[k]) : '';
  }
  function validateAll(show) { Object.keys(FIELDS).forEach((k) => showError(k, show || S.touched[k])); }

  /* ---------- 7. Done */
  function stepDone() {
    const r = ROOMS[S.room];
    const tq = transferQuote(S.transfer);
    const extras = extrasList(false);
    const d = S.details;
    const row = (label, value, note) => `<div><dt>${label}</dt><dd>${value}${note ? `<span class="bk-summary__note">${note}</span>` : ''}</dd></div>`;
    return `
      <div class="bk-done">
        <p class="bk-ref"><span class="bk-ref__label">Reference</span><span class="bk-ref__value">${S.ref}</span></p>
        <p class="bk-demo">This is a demo. Nothing was booked or sent.</p>
        <dl class="bk-summary">
          ${row('Dates', `${shortDate(S.checkIn)} to ${shortDate(S.checkOut)} ${S.checkOut.getFullYear()}`, `${count(nights(), 'night', 'nights')}. Check-in 14:00, check-out 12:00.`)}
          ${row('Room', r.name, 'Rates on request')}
          ${row('Guests', guestsText())}
          ${row('Transfer', `${S.transfer === 'shared' ? 'Shared' : 'Private'} speedboat, ${money(tq.total)}`, esc(tq.math))}
          ${row('Extras', extras.length ? esc(extras.join(', ')) : 'None', extras.length ? 'Priced by reservations' : '')}
          ${row('Guest', esc(`${d.first.trim()} ${d.last.trim()}`), esc(`${d.email.trim()} · ${d.country}`))}
          ${d.requests.trim() ? row('Requests', esc(d.requests.trim())) : ''}
        </dl>
        <p class="bk-pitch">In production this connects to the booking engine Embudu chooses.</p>
      </div>`;
  }

  /* ------------------------------------------------------------------ the key tag */
  function tagRows() {
    const rows = [];
    let dates = null, sub = null;
    if (S.checkIn && S.checkOut) { dates = rangeText(S.checkIn, S.checkOut); sub = count(nights(), 'night', 'nights'); }
    else if (S.checkIn) { dates = `${S.checkIn.getDate()} ${mon(S.checkIn)} to`; }
    rows.push({ k: 'dates', label: 'Dates', value: dates, sub });
    rows.push({ k: 'room', label: 'Room', value: S.room ? ROOMS[S.room].name : null });
    rows.push({ k: 'guests', label: 'Guests', value: S.maxStep >= 2 ? guestsText() : null });
    rows.push({ k: 'transfer', label: 'Transfer', value: S.transfer ? (S.transfer === 'shared' ? 'Shared boat' : 'Private boat') : null, sub: S.transfer ? money(transferQuote(S.transfer).total) : null });
    const ex = extrasList(true);
    rows.push({ k: 'extras', label: 'Extras', value: ex.length ? ex.join(', ') : S.maxStep >= 5 ? 'None' : null });
    return rows;
  }
  const rowHTML = (r) => `<div class="bk-tag__row${r.value ? ' is-set' : ''}" data-k="${r.k}"><dt>${r.label}</dt><dd>${r.value
    ? `<span class="bk-tag__val">${esc(r.value)}</span>${r.sub ? `<span class="bk-tag__sub">${esc(r.sub)}</span>` : ''}`
    : '<span class="bk-tag__blank" aria-hidden="true"></span><span class="bk-vh">not chosen yet</span>'}</dd></div>`;

  function updateTag() {
    if (!S) return;
    const rows = tagRows();
    const sig = {};
    const changed = [];
    rows.forEach((r) => {
      sig[r.k] = (r.value || '') + '|' + (r.sub || '');
      if (lastSig && lastSig[r.k] !== sig[r.k] && r.value) changed.push(r.k);
    });
    const html = rows.map(rowHTML).join('');
    qa('[data-tag-rows]', root).forEach((dl) => {
      dl.innerHTML = html;
      if (!reduced()) changed.forEach((k) => { const el = dl.querySelector(`[data-k="${k}"]`); if (el) el.classList.add('is-new'); });
    });
    // compact summary line (tablet and phone)
    const parts = [];
    if (S.checkIn && S.checkOut) parts.push(rangeText(S.checkIn, S.checkOut), count(nights(), 'night', 'nights'));
    else if (S.checkIn) parts.push(`From ${S.checkIn.getDate()} ${mon(S.checkIn)}`);
    if (S.room) parts.push(ROOMS[S.room].name);
    if (S.maxStep >= 2) parts.push(guestsText());
    if (S.transfer) parts.push(`${S.transfer === 'shared' ? 'Shared' : 'Private'} boat ${money(transferQuote(S.transfer).total)}`);
    const ex = extrasList(true);
    if (ex.length) parts.push(ex.join(', '));
    root.querySelector('.bk-mtag__sum').textContent = parts.length ? parts.join(' · ') : 'Fills in as you choose';
    // back of the tag (shown on the last step)
    if (S.step === 6) {
      const back = `
        <p class="bk-tag__k">Reference</p>
        <p class="bk-tag__ref">${S.ref}</p>
        <p class="bk-tag__b">${esc(ROOMS[S.room].name)}</p>
        <p class="bk-tag__b">${rangeText(S.checkIn, S.checkOut)}</p>
        <p class="bk-tag__s">${count(nights(), 'night', 'nights')}</p>
        <p class="bk-tag__b">${guestsText()}</p>
        <p class="bk-tag__demo">Demo key</p>`;
      root.querySelector('[data-tag-back]').innerHTML = back;
      root.querySelector('.bk-mtag__face--back').innerHTML = `<span class="bk-mtag__ref">${S.ref}</span><span class="bk-mtag__backnote">${esc(ROOMS[S.room].name)} · ${count(nights(), 'night', 'nights')} · Demo key</span>`;
    }
    const flip = S.step === 6;
    root.classList.toggle('is-flipped', flip);
    mtagBtn.tabIndex = flip ? -1 : 0;
    root.querySelector('.bk-mtag__face--front').inert = flip;
    if (changed.length) sway();
    lastSig = sig;
  }

  function sway() {
    if (reduced() || !mqHang.matches) return;
    const el = root.querySelector('.bk-sway');
    if (!el.animate) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate([
      { transform: 'rotate(0deg)', easing: EASE },
      { transform: 'rotate(1.2deg)', offset: 0.24, easing: EASE },
      { transform: 'rotate(-0.6deg)', offset: 0.55, easing: EASE },
      { transform: 'rotate(0.22deg)', offset: 0.8, easing: EASE },
      { transform: 'rotate(0deg)' }
    ], { duration: 1800 });
  }

  function setExpanded(on) {
    if (!mtagBtn) return;
    mtagBtn.setAttribute('aria-expanded', String(on));
    mtagRows.hidden = !on;
    root.classList.toggle('is-expanded', on);
    root.querySelector('.bk-mtag__moretext').textContent = on ? 'Hide' : 'Details';
  }

  /* ------------------------------------------------------------------ events */
  function onClick(e) {
    const t = e.target;
    if (!S) return;
    const list = q('#bk-monthlist');
    if (list && !list.hidden && !t.closest('#bk-monthlist') && !t.closest('[data-cal-pick]')) closeMonthList(false);

    if (t.closest('[data-bk-close]')) { close(); return; }
    if (t.closest('[data-bk-back]')) { back(); return; }
    if (t.closest('[data-bk-next]')) { next(); return; }
    if (t.closest('.bk-mtag__btn')) { setExpanded(mtagBtn.getAttribute('aria-expanded') !== 'true'); return; }

    const td = t.closest('td[data-date]');
    if (td) { S.focus = parseYmd(td.dataset.date); selectDate(S.focus); td.focus({ preventScroll: true }); return; }
    const nav = t.closest('[data-cal]');
    if (nav) { if (nav.getAttribute('aria-disabled') !== 'true') shiftView(+nav.dataset.cal); return; }
    if (t.closest('[data-cal-pick]')) { if (list && list.hidden) openMonthList(); else closeMonthList(true); return; }
    const mb = t.closest('[data-month]');
    if (mb) { pickMonth(+mb.dataset.month); return; }
    const cb = t.closest('[data-count]');
    if (cb) { changeCount(cb.dataset.count, +cb.dataset.delta, cb); return; }
    const xb = t.closest('[data-extra]');
    if (xb) { toggleExtra(xb.dataset.extra, xb); }
  }

  function onKey(e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (closeMonthList(true)) return;
      close();
      return;
    }
    if (e.key === 'Tab') {
      e.stopPropagation(); // the panel owns Tab while open, even above another dialog
      const f = focusables();
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1], a = doc.activeElement;
      if (e.shiftKey && (a === first || a === titleEl || !panel.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !panel.contains(a))) { e.preventDefault(); first.focus(); }
      return;
    }
    const td = e.target.closest && e.target.closest('td[data-date]');
    if (td) { calKey(e, td); return; }
    const list = e.target.closest && e.target.closest('#bk-monthlist');
    if (list && /^Arrow/.test(e.key)) {
      const btns = qa('button', list);
      const i = btns.indexOf(e.target);
      const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' ? -3 : 3;
      const j = Math.max(0, Math.min(btns.length - 1, i + step));
      e.preventDefault();
      btns[j].focus();
    }
  }

  function onOver(e) {
    if (!S || S.step !== 0 || !S.checkIn || S.checkOut) return;
    const td = e.target.closest && e.target.closest('td[data-date]');
    if (!td) return;
    const d = parseYmd(td.dataset.date);
    if (sameDay(d, S.hover)) return;
    S.hover = isOff(d) ? null : d;
    paintCal();
  }
  function onLeaveCal() {
    if (!S || S.step !== 0 || !S.hover) return;
    S.hover = null;
    paintCal();
  }
  function onFocusIn(e) {
    // keyboard focus previews the range like the mouse does
    const td = e.target.closest && e.target.closest('td[data-date]');
    if (td && S && S.checkIn && !S.checkOut) {
      const d = parseYmd(td.dataset.date);
      if (!sameDay(d, S.hover) && !isOff(d)) { S.hover = d; paintCal(); }
    }
  }

  function onChange(e) {
    const t = e.target;
    if (t.name === 'bk-room') { S.room = t.value; updateFoot(); updateTag(); }
    else if (t.name === 'bk-transfer') { S.transfer = t.value; updateTransfer(); updateFoot(); updateTag(); announce(`${t.value === 'shared' ? 'Shared' : 'Private'} speedboat, ${transferQuote(t.value).math}.`); }
    else if (t.name === 'bk-cel') { S.celebration = t.value; updateTag(); }
    else if (t.id === 'bk-country') { S.details.country = t.value; S.touched.country = true; showError('country', true); updateFoot(); }
  }
  function onInput(e) {
    const t = e.target;
    const k = t.name;
    if (!S || S.step !== 5 || !(k in S.details)) return;
    S.details[k] = t.value;
    if (FIELDS[k] && (S.touched[k] || S.tried)) showError(k, true);
    updateFoot();
  }
  function onFocusOut(e) {
    const t = e.target;
    if (!S || S.step !== 5 || !FIELDS[t.name]) return;
    // empty fields only complain after a finish attempt; a half-typed email complains on leaving it
    if (t.value.trim() || S.tried) { S.touched[t.name] = true; showError(t.name, true); }
  }

  /* ---------- drag the sheet down to close (phones) */
  function initDrag() {
    const zone = root.querySelector('[data-bk-drag]');
    let y0 = 0, dy = 0, t0 = 0, dragging = false;
    zone.addEventListener('pointerdown', (e) => {
      if (!mqMobile.matches || e.pointerType === 'mouse' || e.target.closest('button')) return;
      dragging = true; y0 = e.clientY; dy = 0; t0 = performance.now();
      panel.style.transition = 'none';
      try { zone.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    });
    zone.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      dy = Math.max(0, e.clientY - y0);
      panel.style.transform = `translateY(${dy}px)`;
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      panel.style.transition = '';
      const fast = dy / Math.max(1, performance.now() - t0) > 0.6;
      if (dy > 120 || (fast && dy > 40)) { panel.style.transform = ''; close(); }
      else panel.style.transform = '';
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  /* ------------------------------------------------------------------ public */
  doc.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-book]');
    if (!t || (root && root.contains(t))) return;
    if (t.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return;
    e.preventDefault();
    open({ room: t.getAttribute('data-book'), opener: t });
  });

  // back/forward cache: never come back to a page with the panel still open
  window.addEventListener('pageshow', (e) => { if (e.persisted && isOpen) close(); });

  const api = (opts) => open(opts);
  api.close = close;
  api.isOpen = () => isOpen;
  api.__bk = true;
  EV.book = api;
})();
