/* ==========================================================================
   Embudu Village (concept) · plan.js · v2
   plan.html only. Runs after main.js through EV.ready. The sticky sub-nav,
   reveals and the route drawing are handled by main.js / CSS.
   1 Location map: click-to-load OpenStreetMap iframe (no third party until asked)
   2 Resort map: full-size view in an EV.dialog, fit / zoom toggle, drag to pan
   3 Contact form: ?subject= pre-fill, inline validation, demo submit (no network)
   Everything works the same in reduced motion.
   ========================================================================== */
EV.ready(function (EV) {
  var d = document, w = window;
  if (!d.body || d.body.getAttribute('data-page') !== 'plan') return;

  var OSM = 'https://www.openstreetmap.org/export/embed.html?bbox=73.455%2C4.060%2C73.585%2C4.215&layer=mapnik&marker=4.0839982%2C73.5123285';
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---- 1. click-to-load interactive map ------------------------------------------ */
  (function map() {
    var btn = d.querySelector('[data-map-toggle]');
    var frame = d.querySelector('[data-map-frame]');
    if (!btn || !frame) return;
    var canvas = frame.querySelector('[data-map-canvas]');
    var caption = d.querySelector('[data-map-caption]');
    var still = caption ? caption.textContent : '';
    var iframe = null, live = false;
    btn.setAttribute('aria-pressed', 'false');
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
      frame.classList.add('is-in'); // never leave the card masked once it is in use
      frame.classList.toggle('is-live', live);
      if (iframe) iframe.hidden = !live;
      if (canvas) canvas.hidden = live;
      btn.setAttribute('aria-pressed', live ? 'true' : 'false');
      btn.textContent = live ? 'Show illustrated map' : 'Show interactive map';
      if (caption) caption.textContent = live ? 'OpenStreetMap, with Embudu Village marked. Drag to move around.' : still;
    });
  })();

  /* ---- 2. resort map, full size ------------------------------------------------------- */
  (function zoom() {
    var links = Array.prototype.slice.call(d.querySelectorAll('[data-zoom-open]'));
    var sheet = d.getElementById('resort-map-zoom');
    if (!links.length || !sheet) return;
    var scroller = sheet.querySelector('[data-zoom-scroller]');
    var toggle = sheet.querySelector('[data-zoom-toggle]');
    var toggleLabel = toggle && toggle.querySelector('.visually-hidden');
    var img = scroller && scroller.querySelector('img');
    var wide = w.matchMedia('(min-width: 1100px)');

    // with JS the links open a dialog, not a new tab
    links.forEach(function (a) {
      a.setAttribute('aria-haspopup', 'dialog');
      var nt = a.querySelector('[data-zoom-newtab]');
      if (nt) nt.remove();
    });

    function centre() {
      if (!scroller) return;
      scroller.scrollLeft = Math.max(0, (scroller.scrollWidth - scroller.clientWidth) / 2);
      scroller.scrollTop = Math.max(0, (scroller.scrollHeight - scroller.clientHeight) / 2);
    }
    function setZoom(on) {
      if (!scroller) return;
      scroller.classList.toggle('is-zoomed', on);
      if (toggle) toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (toggleLabel) toggleLabel.textContent = on ? 'Fit to screen' : 'Zoom in';
      requestAnimationFrame(centre);
    }
    if (toggle) toggle.addEventListener('click', function () { setZoom(toggle.getAttribute('aria-pressed') !== 'true'); });
    if (img) img.addEventListener('load', function () { requestAnimationFrame(centre); });

    // focus always returns to the visible text link (the photo link is aria-hidden and out of the tab order)
    var primary = links.filter(function (a) { return a.getAttribute('aria-hidden') !== 'true'; })[0] || links[0];
    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        // modified clicks still open the file itself in a new tab
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
        e.preventDefault();
        // phones and tablets start zoomed in (the labels are small); desktops start fitted
        setZoom(!wide.matches);
        EV.dialog(sheet, { opener: primary });
        requestAnimationFrame(centre);
      });
    });

    // mouse drag to pan while zoomed (touch scrolls natively)
    if (!scroller) return;
    var down = false, sx = 0, sy = 0, sl = 0, st = 0;
    scroller.addEventListener('dragstart', function (e) { e.preventDefault(); });
    scroller.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !scroller.classList.contains('is-zoomed')) return;
      down = true; sx = e.clientX; sy = e.clientY; sl = scroller.scrollLeft; st = scroller.scrollTop;
      scroller.classList.add('is-grabbing');
    });
    w.addEventListener('pointermove', function (e) {
      if (!down) return;
      scroller.scrollLeft = sl - (e.clientX - sx);
      scroller.scrollTop = st - (e.clientY - sy);
    });
    w.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      scroller.classList.remove('is-grabbing');
    });
  })();

  /* ---- 3. contact form ------------------------------------------------------------- */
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

    function prefill(v) {
      if (!subject) return;
      subject.value = v;
      subject.setAttribute('data-auto', 'true');
      subject.classList.add('is-prefilled');
      show(subject, '');
    }

    // ?subject=… pre-fills Subject (celebration "Enquire" links). Never moves focus.
    try {
      var q = new URLSearchParams(w.location.search).get('subject');
      if (q) {
        q = q.replace(/\s+/g, ' ').trim().slice(0, 160);
        if (q && subject) { subject.value = q; subject.classList.add('is-prefilled'); }
      }
    } catch (err) { /* no URLSearchParams: leave Subject empty */ }

    // in-page links like "ask with the form below" carry data-subject
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-subject]');
      if (!a || !subject) return;
      if (!subject.value.trim() || subject.getAttribute('data-auto') === 'true') prefill(a.getAttribute('data-subject'));
    });
    if (subject) subject.addEventListener('input', function () { subject.removeAttribute('data-auto'); subject.classList.remove('is-prefilled'); });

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

    // check a field when you leave it, re-check as you fix it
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
      if (subject) { subject.removeAttribute('data-auto'); subject.classList.remove('is-prefilled'); }
      // Demo only: nothing is sent, stored or requested.
      var t = d.createElement('p'); t.className = 'plan-notice__title'; t.textContent = 'Demo only: this form sends nothing.';
      var l = d.createElement('p'); l.className = 'plan-notice__line';
      l.appendChild(d.createTextNode('To reach the resort, write to '));
      var a = d.createElement('a'); a.href = 'mailto:sales@embuduvillage.com'; a.textContent = 'sales@embuduvillage.com';
      var tel = d.createElement('span'); tel.style.whiteSpace = 'nowrap'; tel.textContent = '+960 664 4776';
      l.appendChild(a); l.appendChild(d.createTextNode(' or call ')); l.appendChild(tel); l.appendChild(d.createTextNode('.'));
      requestAnimationFrame(function () {
        notice.appendChild(t); notice.appendChild(l);
        notice.classList.add('is-new');
      });
    });
  })();
});
