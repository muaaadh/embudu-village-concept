/* ==========================================================================
   Embudu Village (concept) · main.js
   window.EV (SPEC §5), Lenis + ScrollTrigger, header, menu, sticky pill,
   reveals, image fallback, demo forms, sound toggle.
   Works without GSAP/Lenis and in reduced motion. Never defines EV.book.
   ========================================================================== */
(function () {
  'use strict';

  var w = window, d = document, root = d.documentElement;
  var shim = w.EV || {};
  var queue = Array.isArray(shim._q) ? shim._q.slice() : [];
  var EV = (w.EV = shim);
  delete EV._q;

  /* ---- motion flag ------------------------------------------------------- */
  var fallbackFired = root.classList.contains('ev-fallback'); // head safety net ran: stay static
  if (fallbackFired) { root.classList.remove('no-js'); root.classList.add('js'); }
  var prefersReduced = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var gsap = w.gsap || null;
  var ST = w.ScrollTrigger || null;
  var LenisCtor = w.Lenis || null;
  var motion = !prefersReduced && !!gsap && !!ST && !fallbackFired;
  root.classList.toggle('motion', motion);
  root.classList.toggle('reduced', !motion);

  EV.version = '1.0.0';
  EV.motion = motion;
  EV.reduced = !motion;
  EV.gsap = gsap;
  EV.ScrollTrigger = ST;
  EV.lenis = null;
  EV.ease = 'ev';
  EV.cssEase = 'cubic-bezier(.22,.8,.24,1)';
  EV.bp = { tablet: 700, desktop: 1100, wide: 1600 };
  EV.mq = {
    mobile: '(max-width: 699px)',
    tablet: '(min-width: 700px) and (max-width: 1099px)',
    desktop: '(min-width: 1100px)',
    wide: '(min-width: 1600px)',
    touch: '(pointer: coarse)'
  };

  var emit = function (name, detail) { d.dispatchEvent(new CustomEvent(name, { detail: detail })); };
  var runSafe = function (fn) { try { fn(EV); } catch (err) { console.error('[EV]', err); } };

  /* ---- the one easing curve: cubic-bezier(.22,.8,.24,1) as GSAP ease 'ev' -- */
  function cubicBezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    var X = function (t) { return ((ax * t + bx) * t + cx) * t; };
    var Y = function (t) { return ((ay * t + by) * t + cy) * t; };
    var dX = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x, i, e, s;
      for (i = 0; i < 8; i++) {           // Newton-Raphson
        e = X(t) - x;
        if (Math.abs(e) < 1e-6) return Y(t);
        s = dX(t);
        if (Math.abs(s) < 1e-6) break;
        t -= e / s;
      }
      var lo = 0, hi = 1; t = x;           // bisection fallback
      for (i = 0; i < 40; i++) {
        e = X(t);
        if (Math.abs(e - x) < 1e-6) break;
        if (e < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return Y(t);
    };
  }
  EV.bezier = cubicBezier;

  if (gsap) {
    try {
      if (ST) gsap.registerPlugin(ST);
      gsap.registerEase('ev', cubicBezier(0.22, 0.8, 0.24, 1));
      gsap.defaults({ ease: 'ev', duration: 0.9 });
      if (ST) ST.config({ ignoreMobileResize: true });
    } catch (err) { console.error('[EV] GSAP setup', err); }
  }

  /* ---- Lenis + ScrollTrigger --------------------------------------------- */
  if (motion && LenisCtor) {
    try {
      // anchors:true and CSS scroll-margin-top give the header offset; Lenis
      // subtracts scroll-margin itself, so an extra offset here would double it.
      var lenis = new LenisCtor({ autoRaf: false, lerp: 0.1, anchors: true });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
      EV.lenis = lenis;
    } catch (err) { console.error('[EV] Lenis', err); EV.lenis = null; }
  }

  EV.refresh = function () { if (ST) ST.refresh(); };

  EV.scrollTo = function (target, opts) {
    opts = opts || {};
    var el = target;
    if (typeof target === 'string') {
      el = target.charAt(0) === '#' ? d.getElementById(decodeURIComponent(target.slice(1))) : d.querySelector(target);
      if (!el) return;
    }
    var instant = !!opts.immediate || !motion;
    if (EV.lenis) {
      var o = { immediate: instant, force: true };
      if (opts.offset) o.offset = opts.offset;
      if (opts.duration) o.duration = opts.duration;
      if (opts.onComplete) o.onComplete = opts.onComplete;
      EV.lenis.scrollTo(el, o);
      return;
    }
    if (typeof el === 'number') { w.scrollTo({ top: el + (opts.offset || 0), behavior: instant ? 'auto' : 'smooth' }); return; }
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: instant ? 'auto' : 'smooth' });
  };

  /* ---- ready() ------------------------------------------------------------ */
  var isReady = false;
  EV.ready = function (fn) {
    if (typeof fn !== 'function') return;
    if (isReady) runSafe(fn); else queue.push(fn);
  };

  /* ---- scroll lock (ref-counted) ----------------------------------------- */
  var locks = 0;
  EV.lockScroll = function () {
    if (locks++ === 0) {
      if (EV.lenis) EV.lenis.stop();
      root.classList.add('is-locked');
    }
  };
  EV.unlockScroll = function () {
    if (locks === 0) return;
    if (--locks === 0) {
      root.classList.remove('is-locked');
      if (EV.lenis) EV.lenis.start();
    }
  };

  /* ---- dialog(): inert, focus trap, Esc, focus restore -------------------- */
  var FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, audio[controls], video[controls], summary, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';
  var stack = [];

  function focusables(scope) {
    return Array.prototype.filter.call(scope.querySelectorAll(FOCUSABLE), function (n) {
      if (n.closest('[inert]') || n.closest('[hidden]')) return false;
      if (!n.getClientRects().length) return false;
      return getComputedStyle(n).visibility !== 'hidden';
    });
  }

  function inertOthers(el) {
    var changed = [], node = el;
    while (node && node.parentElement && node !== d.body) {
      var sibs = node.parentElement.children;
      for (var i = 0; i < sibs.length; i++) {
        var s = sibs[i];
        if (s === node || s.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE|META|NOSCRIPT)$/.test(s.tagName) || s.hasAttribute('data-ev-keep')) continue;
        s.inert = true;
        changed.push(s);
      }
      node = node.parentElement;
    }
    return changed;
  }

  function settle(el, immediate) {
    return new Promise(function (resolve) {
      if (immediate || !el.getAnimations) { resolve(); return; }
      var anims = el.getAnimations({ subtree: true }).filter(function (a) {
        return (typeof CSSTransition === 'undefined' || a instanceof CSSTransition) && a.playState !== 'finished';
      });
      if (!anims.length) { resolve(); return; }
      var timer = setTimeout(resolve, 1600);
      Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); })).then(function () { clearTimeout(timer); resolve(); });
    });
  }

  function focusInto(el) {
    var auto = el.querySelector('[data-autofocus]');
    var list = focusables(el);
    var target = (auto && list.indexOf(auto) > -1) ? auto : (list[0] || el);
    try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
  }

  EV.dialog = function (el, opts) {
    if (!el) return null;
    opts = opts || {};
    for (var k = 0; k < stack.length; k++) if (stack[k].el === el) return stack[k];

    var opener = opts.opener || d.activeElement;
    var isNative = el.tagName === 'DIALOG';
    if (!isNative && !el.hasAttribute('role')) el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    if (opts.labelledby) el.setAttribute('aria-labelledby', opts.labelledby);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.setAttribute('data-lenis-prevent', '');
    el.classList.remove('is-closing');
    el.hidden = false;
    if (isNative && !el.open) el.show();
    el.classList.add('is-mounted');

    EV.lockScroll();
    var changed = inertOthers(el);
    var closed = false;

    var onClick = function (e) {
      var c = e.target.closest && e.target.closest('[data-close]');
      if (c && el.contains(c)) { e.preventDefault(); handle.close(); }
    };
    el.addEventListener('click', onClick);

    var handle = {
      el: el,
      opener: opener,
      get open() { return !closed; },
      close: function (o) {
        o = o || {};
        if (closed) return;
        closed = true;
        var i = stack.indexOf(handle);
        if (i > -1) stack.splice(i, 1);
        el.removeEventListener('click', onClick);
        changed.forEach(function (n) { n.inert = false; });
        el.classList.remove('is-open');
        el.classList.add('is-closing');
        EV.unlockScroll();
        if (opener && opener.hasAttribute && opener.hasAttribute('aria-expanded')) opener.setAttribute('aria-expanded', 'false');
        if (o.restoreFocus !== false && opener && opener.focus && d.contains(opener)) {
          try { opener.focus({ preventScroll: true }); } catch (e) { opener.focus(); }
        }
        if (!stack.length) root.classList.remove('has-dialog');
        settle(el, o.immediate).then(function () {
          if (stack.some(function (h) { return h.el === el; })) return; // reopened meanwhile
          el.classList.remove('is-closing', 'is-mounted');
          el.hidden = true;
          if (isNative && el.open) el.close();
        });
        emit('ev:dialog', { open: false, el: el });
        if (typeof opts.onClose === 'function') runSafe(function () { opts.onClose(o); });
      }
    };

    stack.push(handle);
    root.classList.add('has-dialog');
    if (opener && opener.hasAttribute && opener.hasAttribute('aria-expanded')) opener.setAttribute('aria-expanded', 'true');
    void el.offsetWidth; // render the closed state first so CSS transitions run
    requestAnimationFrame(function () { if (!closed) el.classList.add('is-open'); });
    focusInto(el);
    emit('ev:dialog', { open: true, el: el });
    return handle;
  };
  EV.closeDialogs = function () { stack.slice().reverse().forEach(function (h) { h.close({ restoreFocus: false, immediate: true }); }); };

  d.addEventListener('keydown', function (e) {
    var top = stack[stack.length - 1];
    if (!top) return;
    if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); top.close(); return; }
    if (e.key !== 'Tab') return;
    var list = focusables(top.el);
    if (!list.length) { e.preventDefault(); top.el.focus(); return; }
    var first = list[0], last = list[list.length - 1], a = d.activeElement;
    if (e.shiftKey && (a === first || a === top.el || !top.el.contains(a))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !top.el.contains(a))) { e.preventDefault(); first.focus(); }
  });

  // Back/forward cache: never come back to a page with a dialog still open.
  w.addEventListener('pageshow', function (e) { if (e.persisted) EV.closeDialogs(); });

  /* ---- tabs(): roving tabindex, arrow keys, Home/End ---------------------- */
  EV.tabs = function (list, opts) {
    if (!list) return null;
    if (list._evTabs) return list._evTabs;
    opts = opts || {};
    if (!list.hasAttribute('role')) list.setAttribute('role', 'tablist');
    var vertical = list.getAttribute('aria-orientation') === 'vertical';
    var all = function () { return Array.prototype.slice.call(list.querySelectorAll('[role="tab"]')); };

    function select(tab, o) {
      o = o || {};
      if (typeof tab === 'number') tab = all()[tab];
      if (!tab) return;
      all().forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var id = t.getAttribute('aria-controls');
        var panel = id && d.getElementById(id);
        if (panel && opts.panels !== false) panel.hidden = !on;
      });
      if (o.focus) tab.focus();
      if (o.emit !== false) list.dispatchEvent(new CustomEvent('ev:tab', { bubbles: true, detail: { tab: tab, index: all().indexOf(tab), id: tab.id } }));
    }

    list.addEventListener('click', function (e) {
      var t = e.target.closest('[role="tab"]');
      if (t && list.contains(t)) select(t);
    });
    list.addEventListener('keydown', function (e) {
      var tabs = all(), i = tabs.indexOf(d.activeElement);
      if (i < 0) return;
      var next = null;
      var fwd = vertical ? 'ArrowDown' : 'ArrowRight', back = vertical ? 'ArrowUp' : 'ArrowLeft';
      if (e.key === fwd) next = tabs[(i + 1) % tabs.length];
      else if (e.key === back) next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      select(next, { focus: true });
    });

    var initial = all().filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || all()[0];
    select(initial, { emit: false });
    list._evTabs = {
      select: function (t) { select(t); },
      get index() { var ts = all(); for (var i = 0; i < ts.length; i++) if (ts[i].getAttribute('aria-selected') === 'true') return i; return -1; }
    };
    return list._evTabs;
  };

  /* ---- reveal(): rounded mask grows on scroll ------------------------------ */
  EV.reveal = function (el, opts) {
    if (!el || el._evReveal) return null;
    el._evReveal = true;
    if (!motion) { el.style.clipPath = ''; return null; }
    opts = opts || {};
    var cs = getComputedStyle(el);
    var radius = opts.radius || el.getAttribute('data-reveal-radius') || cs.getPropertyValue('--reveal-r').trim() || cs.borderRadius || '24px';
    if (radius === '0px') radius = '24px';
    var from = opts.from || '12% 9% 12% 9%';
    var dur = opts.duration || 1.2;
    var tl = gsap.timeline({
      scrollTrigger: { trigger: el, start: opts.start || el.getAttribute('data-reveal-start') || 'top 88%', once: true },
      delay: opts.delay || parseFloat(el.getAttribute('data-reveal-delay')) || 0
    });
    tl.fromTo(el, { clipPath: 'inset(' + from + ' round ' + radius + ')' }, { clipPath: 'inset(0% 0% 0% 0% round ' + radius + ')', duration: dur, ease: 'ev' });
    var media = opts.scale === false || el.getAttribute('data-reveal-scale') === 'false' ? null : el.querySelector('img, video');
    if (media) tl.fromTo(media, { scale: 1.12 }, { scale: 1, duration: dur + 0.2, ease: 'ev' }, 0);
    return tl;
  };

  /* ---- toast() ------------------------------------------------------------- */
  var toastRegion = null;
  EV.toast = function (text, opts) {
    opts = opts || {};
    if (!toastRegion) {
      toastRegion = d.createElement('div');
      toastRegion.className = 'toast-region';
      toastRegion.setAttribute('role', 'status');
      toastRegion.setAttribute('aria-live', 'polite');
      toastRegion.setAttribute('data-ev-keep', '');
      d.body.appendChild(toastRegion);
    }
    var t = d.createElement('div');
    t.className = 'toast';
    t.textContent = String(text);
    toastRegion.appendChild(t);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('is-in'); }); });
    setTimeout(function () {
      t.classList.remove('is-in');
      setTimeout(function () { t.remove(); }, 700);
    }, opts.duration || 4200);
    return t;
  };

  /* ---- image fallback: rounded sand placeholder with the alt text ---------- */
  function markFailed(img) {
    var m = img.closest && img.closest('.media');
    if (!m) return;
    m.classList.add('is-failed');
    m.setAttribute('data-alt', img.getAttribute('alt') || '');
  }
  function watchImg(img) {
    if (img._evWatched) return;
    img._evWatched = true;
    if (img.complete && img.naturalWidth === 0 && (img.currentSrc || img.getAttribute('src'))) markFailed(img);
    img.addEventListener('load', function () { var m = img.closest('.media'); if (m) m.classList.remove('is-failed'); });
  }
  d.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG') markFailed(t); }, true);
  EV.watchImages = function (scope) { Array.prototype.forEach.call((scope || d).querySelectorAll('.media img'), watchImg); };

  /* ---- helpers --------------------------------------------------------------- */
  var pageKey = function (pathname) { var last = pathname.split('/').pop(); return last || 'index.html'; };
  var sameDoc = function (url) { return url.origin === location.origin && pageKey(url.pathname) === pageKey(location.pathname); };
  function focusTarget(t) {
    if (!t) return;
    if (!t.matches(FOCUSABLE)) { t.setAttribute('tabindex', '-1'); t.setAttribute('data-focus-target', ''); }
    try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
  }

  /* ---- header: hide on scroll down, back on scroll up ------------------------ */
  function initHeader() {
    var header = d.querySelector('header[data-header]');
    if (!header) return;
    var lastY = w.scrollY, ticking = false;
    var update = function () {
      ticking = false;
      var y = Math.max(0, w.scrollY);
      header.classList.toggle('is-scrolled', y > 8);
      if (locks > 0 || header.contains(d.activeElement)) { lastY = y; return; }
      var dy = y - lastY;
      if (y <= 120) { header.classList.remove('is-hidden'); lastY = y; }
      else if (dy > 8) { header.classList.add('is-hidden'); lastY = y; }
      else if (dy < -8) { header.classList.remove('is-hidden'); lastY = y; }
    };
    w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
    update();
  }

  /* ---- menu sheet ------------------------------------------------------------- */
  function initMenu() {
    var menu = d.querySelector('[data-menu]');
    if (!menu) return;
    var openers = Array.prototype.slice.call(d.querySelectorAll('[data-menu-open]'));
    var handle = null;

    Array.prototype.forEach.call(menu.querySelectorAll('[data-stagger]'), function (el, i) { el.style.setProperty('--i', i); });

    // current page (incl. hash-less matches: stay.html is current on stay.html#water-villa)
    var links = Array.prototype.slice.call(menu.querySelectorAll('a[href]'));
    function markCurrent() {
      links.forEach(function (a) {
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#') return;
        var u = new URL(href, location.href);
        a.removeAttribute('aria-current');
        a.classList.remove('is-here');
        if (!sameDoc(u)) return;
        if (!u.hash) a.setAttribute('aria-current', 'page');
        else if (u.hash === location.hash) a.setAttribute('aria-current', 'location');
        else a.classList.add('is-here');
      });
    }
    markCurrent();
    w.addEventListener('hashchange', markCurrent);
    w.addEventListener('popstate', markCurrent);

    // photo per top-level item (hover / focus); loads lazily, crossfades when ready
    var photos = {}, current = null, pending = null;
    Array.prototype.forEach.call(menu.querySelectorAll('.menu__photo img[data-key]'), function (img) { photos[img.getAttribute('data-key')] = img; });
    var items = Array.prototype.slice.call(menu.querySelectorAll('.menu__item[data-key]'));
    function show(key) {
      var img = photos[key];
      if (!img || img === current) return;
      pending = img;
      img.hidden = false;
      var swap = function () {
        if (pending !== img) return;
        img.classList.add('is-on');
        if (current && current !== img) current.classList.remove('is-on');
        current = img;
      };
      if (img.complete && img.naturalWidth) swap();
      else { img.addEventListener('load', swap, { once: true }); img.addEventListener('error', swap, { once: true }); }
    }
    function defaultKey() {
      for (var i = 0; i < items.length; i++) if (items[i].querySelector('[aria-current]')) return items[i].getAttribute('data-key');
      for (var j = 0; j < items.length; j++) if (items[j].querySelector('.menu__link.is-here')) return items[j].getAttribute('data-key');
      return 'home';
    }
    items.forEach(function (li) {
      var key = li.getAttribute('data-key');
      li.addEventListener('pointerenter', function () { show(key); });
      li.addEventListener('focusin', function () { show(key); });
    });

    function open(opener) {
      if (handle) return;
      handle = EV.dialog(menu, {
        opener: opener,
        onClose: function () {
          handle = null;
          openers.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
          emit('ev:menu', { open: false });
        }
      });
      openers.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
      show(defaultKey());
      emit('ev:menu', { open: true });
    }
    openers.forEach(function (b) { b.addEventListener('click', function () { open(b); }); });

    // links to this same page: close, then glide to the section
    menu.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !handle || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#') return;
      var url = new URL(href, location.href);
      if (!sameDoc(url)) return; // another page: let the browser go
      e.preventDefault();
      handle.close({ restoreFocus: false });
      var target = url.hash ? d.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
      if (target) {
        if (location.hash !== url.hash) history.pushState(null, '', url.hash);
        markCurrent();
        EV.scrollTo(target);
        focusTarget(target);
      } else {
        EV.scrollTo(0);
        focusTarget(d.getElementById('main'));
      }
    });
  }

  /* ---- sticky "Plan your stay" pill ------------------------------------------- */
  function initBookPill() {
    var pill = d.querySelector('.book-pill');
    if (!pill) return;
    var footerIn = false, menuOpen = false, bookingOpen = false, asideIn = 0;
    var update = function () { pill.classList.toggle('is-hidden', footerIn || menuOpen || bookingOpen || asideIn > 0); };
    var card = d.querySelector('.site-footer .footer-card') || d.querySelector('.site-footer');
    if (card && 'IntersectionObserver' in w) {
      new IntersectionObserver(function (entries) {
        footerIn = entries[entries.length - 1].isIntersecting;
        update();
      }, { rootMargin: '0px 0px -24px 0px' }).observe(card);
    }
    // sections with their own Sun "Plan your stay" pill hide the sticky one while on screen
    var asides = d.querySelectorAll('[data-hide-book-pill]');
    if (asides.length && 'IntersectionObserver' in w) {
      var seen = new Map();
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { seen.set(en.target, en.isIntersecting); });
        asideIn = 0; seen.forEach(function (v) { if (v) asideIn++; });
        update();
      }, { rootMargin: '0px 0px -30% 0px' });
      Array.prototype.forEach.call(asides, function (el) { io.observe(el); });
    }
    d.addEventListener('ev:menu', function (e) { menuOpen = !!(e.detail && e.detail.open); update(); });
    d.addEventListener('ev:booking', function (e) { bookingOpen = !!(e.detail && e.detail.open); update(); });
  }

  // [data-book] without booking.js: fall back to the enquiry form.
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-book]');
    if (!b || e.defaultPrevented || typeof EV.book === 'function') return;
    if (b.tagName === 'A' && b.getAttribute('href')) return;
    location.href = 'plan.html#contact';
  });

  /* ---- demo forms (newsletter, or any form[data-demo-form]) --------------------- */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function fieldLabel(f) {
    var l = f.labels && f.labels[0];
    var t;
    if (l) {
      var c = l.cloneNode(true); // drop "(required)" markers and hidden helpers from the message
      Array.prototype.forEach.call(c.querySelectorAll('.field__req, [aria-hidden="true"], .visually-hidden'), function (n) { n.remove(); });
      t = c.textContent;
    } else t = f.getAttribute('aria-label') || f.name || 'this field';
    return t.replace(/[*\s]+$/, '').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function fieldProblem(f) {
    var v = (f.value || '').trim();
    if (f.type === 'checkbox' || f.type === 'radio') return f.required && !f.checked ? 'Please tick the box to continue.' : '';
    if (f.required && !v) {
      if (f.type === 'email') return 'Please enter your email address.';
      if (f.tagName === 'SELECT') return 'Please choose a ' + fieldLabel(f) + '.';
      return 'Please fill in ' + fieldLabel(f) + '.';
    }
    if (f.type === 'email' && v && !EMAIL.test(v)) return 'Please enter a valid email address, like name@example.com.';
    if (f.checkValidity && !f.checkValidity()) return f.validationMessage || 'Please check ' + fieldLabel(f) + '.';
    return '';
  }
  function initDemoForms() {
    Array.prototype.forEach.call(d.querySelectorAll('form[data-demo-form]'), function (form) {
      form.setAttribute('novalidate', '');
      var status = form.querySelector('.form-status');
      if (!status) { status = d.createElement('p'); status.className = 'form-status'; form.appendChild(status); }
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      form.addEventListener('input', function (e) {
        var f = e.target;
        if (f.getAttribute && f.getAttribute('aria-invalid') === 'true') f.removeAttribute('aria-invalid');
        if (status.getAttribute('data-state') === 'error') { status.textContent = ''; status.removeAttribute('data-state'); }
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var fields = Array.prototype.filter.call(form.elements, function (f) { return f.willValidate; });
        var bad = null, msg = '';
        fields.forEach(function (f) { f.removeAttribute('aria-invalid'); });
        for (var i = 0; i < fields.length; i++) { msg = fieldProblem(fields[i]); if (msg) { bad = fields[i]; break; } }
        if (bad) {
          bad.setAttribute('aria-invalid', 'true');
          status.setAttribute('data-state', 'error');
          status.textContent = msg;
          bad.focus();
          return;
        }
        form.reset();
        status.setAttribute('data-state', 'ok');
        status.textContent = '';
        // re-set on the next frame so screen readers announce it even if the text repeats
        requestAnimationFrame(function () { status.textContent = form.getAttribute('data-notice') || 'Demo only: nothing is stored or sent.'; });
        form.dispatchEvent(new CustomEvent('ev:demo-submit', { bubbles: true }));
      });
    });
  }

  /* ---- sound toggle (SPEC §14) -------------------------------------------------- */
  function initSound() {
    var btn = d.querySelector('[data-sound]');
    if (!btn) return;
    var src = btn.getAttribute('data-sound');
    var LEVEL = 0.35, FADE = 0.8;
    var audio = null, ctx = null, gain = null, on = false, resumeOnShow = false, fadeTimer = 0, raf = 0;

    function ensure() {
      if (audio) return;
      audio = d.createElement('audio');
      audio.preload = 'none';
      audio.loop = true;
      audio.src = src;
      var AC = w.AudioContext || w.webkitAudioContext;
      if (AC) {
        try {
          ctx = new AC();
          var node = ctx.createMediaElementSource(audio);
          gain = ctx.createGain();
          gain.gain.value = 0;
          node.connect(gain);
          gain.connect(ctx.destination);
        } catch (err) { ctx = null; gain = null; }
      }
      if (!gain) audio.volume = 0; // element volume fallback (ignored on iOS, hence Web Audio first)
    }
    function fade(to, done) {
      clearTimeout(fadeTimer);
      cancelAnimationFrame(raf);
      if (gain && ctx) {
        var t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.linearRampToValueAtTime(to, t + FADE);
        if (done) fadeTimer = setTimeout(done, FADE * 1000 + 40);
        return;
      }
      var from = audio.volume, start = performance.now();
      var step = function (now) {
        var k = Math.min(1, (now - start) / (FADE * 1000));
        audio.volume = from + (to - from) * k;
        if (k < 1) raf = requestAnimationFrame(step); else if (done) done();
      };
      raf = requestAnimationFrame(step);
    }
    function silenceNow() {
      clearTimeout(fadeTimer);
      cancelAnimationFrame(raf);
      if (gain && ctx) { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(0, ctx.currentTime); }
      else if (audio) audio.volume = 0;
    }
    function pressed(v) { btn.setAttribute('aria-pressed', v ? 'true' : 'false'); }
    function play() {
      ensure();
      on = true;
      pressed(true);
      var resume = (ctx && ctx.state === 'suspended') ? ctx.resume() : Promise.resolve();
      resume.then(function () { return audio.play(); }).then(function () {
        if (!on) { audio.pause(); return; }
        fade(LEVEL);
      }).catch(function () { on = false; pressed(false); });
    }
    function stop() {
      on = false;
      pressed(false);
      if (!audio) return;
      fade(0, function () { if (!on) audio.pause(); });
    }
    btn.addEventListener('click', function () { if (on) stop(); else play(); });
    d.addEventListener('visibilitychange', function () {
      if (!audio) return;
      if (d.hidden) {
        if (on) { resumeOnShow = true; silenceNow(); audio.pause(); }
      } else if (resumeOnShow) {
        resumeOnShow = false;
        if (on) play();
      }
    });
  }

  /* ---- after load: re-scroll to the hash once pins have been measured ------------ */
  w.addEventListener('load', function () {
    var h = location.hash;
    if (!h || h.length < 2 || h === '#menu') return;
    var t = d.getElementById(decodeURIComponent(h.slice(1)));
    if (!t) return;
    var go = function () { EV.scrollTo(t, { immediate: true }); };
    if (ST && motion) requestAnimationFrame(function () { ST.refresh(); requestAnimationFrame(go); });
    else go();
  });
  if (motion && ST && d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ST.refresh(); });

  /* ---- init ------------------------------------------------------------------------ */
  function init() {
    EV.watchImages(d);
    [initHeader, initMenu, initBookPill, initDemoForms, initSound].forEach(function (fn) { runSafe(fn); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-tabs]'), function (el) { runSafe(function () { EV.tabs(el); }); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-reveal]'), function (el) { runSafe(function () { EV.reveal(el); }); });
    EV.ok = true;
    isReady = true;
    queue.splice(0).forEach(runSafe);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
