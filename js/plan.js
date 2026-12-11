/* ==========================================================================
   Embudu Village (concept) · plan.js
   plan.html only. Runs after main.js through EV.ready.
   1 Sticky pill sub-nav: scroll spy, sliding Lagoon thumb, stuck shadow
   2 Location map: click-to-load OpenStreetMap iframe (no third party until asked)
   3 Resort map: full-size view in an EV.dialog sheet
   4 Contact form: ?subject= pre-fill, inline validation, demo submit (no network)
   Everything here works the same in reduced motion; only easing changes.
   ========================================================================== */
EV.ready(function (EV) {
  var d = document, w = window;
  if (!d.body || d.body.getAttribute('data-page') !== 'plan') return;

  var OSM = 'https://www.openstreetmap.org/export/embed.html?bbox=73.455%2C4.060%2C73.585%2C4.215&layer=mapnik&marker=4.0839982%2C73.5123285';
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---- 1. sticky pill sub-nav ------------------------------------------------ */
  (function subnav() {
    var nav = d.querySelector('[data-subnav]');
    if (!nav) return;
    var track = nav.querySelector('.plan-subnav__track');
    var thumb = nav.querySelector('.plan-subnav__thumb');
    var sentinel = d.querySelector('.plan-subnav__sentinel');
    var links = Array.prototype.slice.call(nav.querySelectorAll('a.tab'));
    var sections = links.map(function (a) { return d.getElementById(decodeURIComponent(a.hash.slice(1))); });
    var current = -1, placed = false, lockUntil = 0, ticking = false, unlockTimer = 0;

    function place(animate) {
      if (current < 0) { nav.classList.remove('has-current'); return; }
      var a = links[current];
      var tr = track.getBoundingClientRect(), ar = a.getBoundingClientRect();
      var x = ar.left - tr.left - track.clientLeft + track.scrollLeft;
      var jump = !animate || !placed || !nav.classList.contains('has-current');
      if (jump) thumb.style.transition = 'none';
      thumb.style.setProperty('--x', x.toFixed(2) + 'px');
      thumb.style.setProperty('--w', ar.width.toFixed(2) + 'px');
      if (jump) { void thumb.offsetWidth; thumb.style.transition = ''; }
      placed = true;
      nav.classList.add('has-current');
    }
    // keep the current pill visible when the track scrolls sideways (narrow screens)
    function bringIntoView(a, smooth) {
      if (track.scrollWidth <= track.clientWidth + 1) return;
      var tr = track.getBoundingClientRect(), ar = a.getBoundingClientRect();
      var left = track.scrollLeft + (ar.left + ar.width / 2) - (tr.left + tr.width / 2);
      try { track.scrollTo({ left: left, behavior: smooth && EV.motion ? 'smooth' : 'auto' }); } catch (e) { track.scrollLeft = left; }
    }
    function set(i, smooth) {
      if (i === current) return;
      current = i;
      links.forEach(function (a, j) { if (j === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      place(true);
      if (i > -1) bringIntoView(links[i], smooth !== false);
    }
    function spy() {
      // the current section is the last one whose top has passed 40% of the viewport;
      // nothing is marked above #location or once the journal has scrolled away
      var line = Math.round(w.innerHeight * 0.4), i = -1;
      for (var k = 0; k < sections.length; k++) {
        if (sections[k] && sections[k].getBoundingClientRect().top <= line) i = k;
      }
      if (i === sections.length - 1 && sections[i].getBoundingClientRect().bottom < line * 0.5) i = -1;
      return i;
    }
    function update() {
      ticking = false;
      var stuck = sentinel ? sentinel.getBoundingClientRect().bottom < nav.getBoundingClientRect().top - 1 : false;
      nav.classList.toggle('is-stuck', stuck);
      if (Date.now() < lockUntil) return;
      set(spy());
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
      // while a sub-nav jump is travelling, wait for the scroll to settle before spying again
      if (Date.now() < lockUntil) {
        clearTimeout(unlockTimer);
        unlockTimer = setTimeout(function () { lockUntil = 0; update(); }, 180);
      }
    }
    w.addEventListener('scroll', onScroll, { passive: true });
    w.addEventListener('resize', function () { place(false); update(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { place(false); });

    // clicking a pill: move the thumb straight there (Lenis/anchor scrolling does the rest)
    nav.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.tab');
      if (!a) return;
      var i = links.indexOf(a);
      if (i < 0 || !sections[i]) return;
      lockUntil = Date.now() + 1600;
      set(i);
      clearTimeout(unlockTimer);
      unlockTimer = setTimeout(function () { lockUntil = 0; update(); }, 1600);
    });

    update();
    w.addEventListener('load', function () { setTimeout(update, 60); });
  })();

  /* ---- 2. click-to-load interactive map ------------------------------------------ */
  (function map() {
    var btn = d.querySelector('[data-map-toggle]');
    var frame = d.querySelector('[data-map-frame]');
    if (!btn || !frame) return;
    var canvas = frame.querySelector('[data-map-canvas]');
    var caption = frame.parentNode.querySelector('figcaption');
    var still = caption ? caption.textContent : '';
    var iframe = null, live = false;
    btn.addEventListener('click', function () {
      live = !live;
      if (live && !iframe) {
        iframe = d.createElement('iframe');
        iframe.className = 'plan-map__iframe';
        iframe.title = 'Interactive map of Embudu Village in South Malé Atoll (OpenStreetMap)';
        iframe.setAttribute('loading', 'lazy');
        iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        iframe.addEventListener('load', function () { frame.classList.add('is-loaded'); });
        iframe.src = OSM;
        frame.appendChild(iframe);
      }
      frame.classList.toggle('is-live', live);
      if (iframe) iframe.hidden = !live;
      if (canvas) canvas.hidden = live;
      btn.textContent = live ? 'Show illustrated map' : 'Show interactive map';
      if (caption) caption.textContent = live ? 'OpenStreetMap, with Embudu Village marked. Drag to move around.' : still;
    });
  })();

  /* ---- 3. resort map, full size ------------------------------------------------------- */
  (function zoom() {
    var link = d.querySelector('[data-zoom-open]');
    var sheet = d.getElementById('resort-map-zoom');
    if (!link || !sheet) return;
    var scroller = sheet.querySelector('[data-zoom-scroller]');
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-label', 'Resort map, view full size');
    link.addEventListener('click', function (e) {
      // modified clicks still open the file itself in a new tab
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      e.preventDefault();
      EV.dialog(sheet, { opener: link });
      // narrow screens show the map large and let you pan: start in the middle
      requestAnimationFrame(function () {
        if (!scroller) return;
        scroller.scrollLeft = Math.max(0, (scroller.scrollWidth - scroller.clientWidth) / 2);
        scroller.scrollTop = Math.max(0, (scroller.scrollHeight - scroller.clientHeight) / 2);
      });
    });
  })();

  /* ---- 4. contact form ------------------------------------------------------------- */
  (function contact() {
    var form = d.querySelector('[data-contact-form]');
    if (!form) return;
    form.noValidate = true;
    var el = form.elements;
    var subject = el.subject;
    var summary = form.querySelector('[data-form-summary]');
    var notice = form.querySelector('[data-form-notice]');
    var fields = [el.title, el.name, el.telephone, el.email, el.subject].filter(Boolean);
    var touched = {};

    // ?subject=… pre-fills Subject (celebration "Enquire" links). Never moves focus.
    try {
      var q = new URLSearchParams(w.location.search).get('subject');
      if (q) {
        q = q.replace(/\s+/g, ' ').trim().slice(0, 160);
        if (q && subject) subject.value = q;
      }
    } catch (err) { /* no URLSearchParams: leave Subject empty */ }

    // in-page links like "ask with the form" carry data-subject
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-subject]');
      if (!a || !subject) return;
      if (!subject.value.trim() || subject.getAttribute('data-auto') === 'true') {
        subject.value = a.getAttribute('data-subject');
        subject.setAttribute('data-auto', 'true');
        show(subject, '');
      }
    });
    if (subject) subject.addEventListener('input', function () { subject.removeAttribute('data-auto'); });

    function problem(f) {
      var v = (f.value || '').trim();
      switch (f.name) {
        case 'title': return v ? '' : 'Please choose a title.';
        case 'name': return v ? '' : 'Please fill in your full name.';
        case 'email':
          if (!v) return 'Please enter your email address.';
          return EMAIL.test(v) ? '' : 'Please enter a valid email address, like name@example.com.';
        case 'telephone':
          if (!v) return '';
          return /^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 6 ? '' : 'Please check the number. Digits, spaces and a leading + are fine.';
        case 'subject': return v ? '' : 'Please add a subject.';
      }
      return '';
    }
    function show(f, msg) {
      var err = d.getElementById(f.id + '-err');
      if (msg) {
        f.setAttribute('aria-invalid', 'true');
        if (err) { err.textContent = msg; err.hidden = false; }
      } else {
        f.removeAttribute('aria-invalid');
        if (err) { err.textContent = ''; err.hidden = true; }
      }
    }
    function check(f) { var m = problem(f); show(f, m); return !m; }
    function clearNotice() {
      if (notice && notice.firstChild) { notice.textContent = ''; notice.classList.remove('is-new'); }
    }

    // reward early, punish late: check a field when you leave it, re-check as you fix it
    fields.forEach(function (f) {
      f.addEventListener('input', function () {
        touched[f.name] = true;
        if (f.getAttribute('aria-invalid') === 'true') check(f);
        clearNotice();
      });
      f.addEventListener('change', function () { touched[f.name] = true; if (f.tagName === 'SELECT') check(f); });
      f.addEventListener('blur', function () { if (touched[f.name] || f.getAttribute('aria-invalid') === 'true') check(f); });
    });
    form.addEventListener('input', function () { if (summary && summary.textContent && !form.querySelector('[aria-invalid="true"]')) summary.textContent = ''; });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = fields.filter(function (f) { return !check(f); });
      clearNotice();
      if (bad.length) {
        summary.textContent = bad.length === 1 ? 'One field needs a look.' : bad.length + ' fields need a look.';
        bad[0].focus();
        return;
      }
      summary.textContent = '';
      form.reset();
      touched = {};
      fields.forEach(function (f) { show(f, ''); });
      if (subject) subject.removeAttribute('data-auto');
      // Demo only: nothing is sent, stored or requested.
      var t = d.createElement('p'); t.className = 'plan-notice__title'; t.textContent = 'Demo only: this form sends nothing.';
      var l = d.createElement('p'); l.className = 'plan-notice__line';
      l.appendChild(d.createTextNode('To reach the resort, write to '));
      var a = d.createElement('a'); a.href = 'mailto:sales@embuduvillage.com'; a.textContent = 'sales@embuduvillage.com';
      l.appendChild(a); l.appendChild(d.createTextNode(' or call +960 664 4776.'));
      requestAnimationFrame(function () {
        notice.appendChild(t); notice.appendChild(l);
        notice.classList.add('is-new');
      });
    });
  })();
});
