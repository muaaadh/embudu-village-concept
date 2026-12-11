/* ==========================================================================
   Embudu Village (concept) · main.js · v2
   window.EV (SPEC §5): motion flags, Lenis + ScrollTrigger, ready(),
   lockScroll(), dialog(), tabs(), toast(), reveal(), parallax(), scrollTo(),
   lightbox(), slider(), subnav(). Chrome: header state machine, menu overlay,
   mobile booking bar. Also: image fallback, demo forms, "Hear the reef".
   Works without GSAP/Lenis and in reduced motion. Never defines EV.book.
   ========================================================================== */
(function () {
  'use strict';

  var w = window, d = document, root = d.documentElement;
  var shim = w.EV || {};
  var queue = Array.isArray(shim._q) ? shim._q.slice() : [];
  var EV = (w.EV = shim);
  delete EV._q;
  var slice = function (list) { return Array.prototype.slice.call(list || []); };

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

  EV.version = '2.0.0';
  EV.motion = motion;
  EV.reduced = !motion;
  EV.gsap = gsap;
  EV.ScrollTrigger = ST;
  EV.lenis = null;
  EV.ease = 'ev';
  EV.cssEase = 'cubic-bezier(.22,.8,.24,1)';
  EV.bp = { tablet: 700, bar: 900, desktop: 1100, wide: 1600 };
  EV.mq = {
    mobile: '(max-width: 699px)',
    tablet: '(min-width: 700px) and (max-width: 1099px)',
    desktop: '(min-width: 1100px)',
    wide: '(min-width: 1600px)',
    touch: '(pointer: coarse)'
  };

  var emit = function (name, detail) { d.dispatchEvent(new CustomEvent(name, { detail: detail })); };
  var runSafe = function (fn) { try { fn(EV); } catch (err) { console.error('[EV]', err); } };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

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
      for (i = 0; i < 8; i++) {
        e = X(t) - x;
        if (Math.abs(e) < 1e-6) return Y(t);
        s = dX(t);
        if (Math.abs(s) < 1e-6) break;
        t -= e / s;
      }
      var lo = 0, hi = 1; t = x;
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
      gsap.defaults({ ease: 'ev', duration: 1.1 });
      if (ST) ST.config({ ignoreMobileResize: true });
    } catch (err) { console.error('[EV] GSAP setup', err); }
  }

  /* ---- Lenis + ScrollTrigger --------------------------------------------- */
  if (motion && LenisCtor) {
    try {
      // anchors:true + CSS scroll-margin-top (var(--anchor-offset)) give the header offset;
      // Lenis subtracts scroll-margin itself, so no extra offset here.
      var lenis = new LenisCtor({ autoRaf: false, lerp: 0.09, anchors: true });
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
  EV.isLocked = function () { return locks > 0; };

  /* ---- dialog(): inert, focus trap, Esc, focus restore -------------------- */
  var FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, audio[controls], video[controls], summary, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';
  var stack = [];

  function focusables(scope) {
    return slice(scope.querySelectorAll(FOCUSABLE)).filter(function (n) {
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
  EV.topDialog = function () { return stack[stack.length - 1] || null; };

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
    var all = function () { return slice(list.querySelectorAll('[role="tab"]')); };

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

  /* ---- reveal(): [data-reveal="image|text|lines|fade|line"] ---------------
     CSS holds the hidden state under html.motion; this adds .is-in once the
     element enters the viewport. Images: clip-path inset from the bottom and
     an inner scale 1.12 -> 1. Text: rise 24px + fade. Lines: children
     staggered 80ms. data-reveal-delay="200" (ms) delays one element.       */
  var revealIO = null, revealPending = [];
  function revealIn(el) {
    el.classList.add('is-in');
    if (revealIO) revealIO.unobserve(el);
    var i = revealPending.indexOf(el);
    if (i > -1) revealPending.splice(i, 1);
  }
  EV.reveal = function (el, opts) {
    if (!el) return null;
    opts = opts || {};
    if (opts.type) el.setAttribute('data-reveal', opts.type);
    if (!el.getAttribute('data-reveal')) el.setAttribute('data-reveal', 'text');
    if (opts.delay != null) el.setAttribute('data-reveal-delay', String(opts.delay));
    if (el._evReveal) return el;
    el._evReveal = true;
    var type = el.getAttribute('data-reveal');
    var delay = parseFloat(el.getAttribute('data-reveal-delay')) || 0;
    if (type === 'lines') slice(el.children).forEach(function (c, i) { c.style.setProperty('--i', i); });
    if (delay) {
      el.style.transitionDelay = delay + 'ms';
      if (type === 'image') slice(el.querySelectorAll(':scope > img, :scope > picture, :scope > picture > img, :scope > video')).forEach(function (m) { m.style.transitionDelay = delay + 'ms'; });
      if (type === 'lines') slice(el.children).forEach(function (c, i) { c.style.transitionDelay = (delay + i * 80) + 'ms'; });
    }
    if (!motion || !('IntersectionObserver' in w)) { el.classList.add('is-in'); return el; }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) revealIn(en.target); });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    }
    revealPending.push(el);
    revealIO.observe(el);
    return el;
  };
  // at the very bottom of a page the -8% margin can never be met: reveal what is on screen
  function revealTail() {
    if (!revealPending.length) return;
    var docH = root.scrollHeight;
    if (w.scrollY + w.innerHeight < docH - 4) return;
    revealPending.slice().forEach(function (el) { if (el.getBoundingClientRect().top < w.innerHeight) revealIn(el); });
  }

  /* ---- parallax(): [data-parallax] images drift inside their mask ---------- */
  EV.parallax = function (scope) {
    if (!motion || !gsap || !ST) return;
    slice((scope || d).querySelectorAll('[data-parallax]')).forEach(function (img) {
      if (img._evPar) return;
      img._evPar = true;
      var amt = Math.min(8, Math.abs(parseFloat(img.getAttribute('data-parallax'))) || 8);
      var mask = img.closest('.media, .arch, [data-parallax-mask]') || img.parentElement;
      gsap.fromTo(img, { yPercent: -amt }, {
        yPercent: amt, ease: 'none',
        scrollTrigger: { trigger: mask, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
      });
    });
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

  /* ---- image fallback: calm placeholder with the alt text ------------------ */
  function markFailed(img) {
    var m = img.closest && img.closest('.media, .arch');
    if (!m) return;
    m.classList.add('is-failed');
    m.setAttribute('data-alt', img.getAttribute('alt') || '');
  }
  function watchImg(img) {
    if (img._evWatched) return;
    img._evWatched = true;
    if (img.complete && img.naturalWidth === 0 && (img.currentSrc || img.getAttribute('src'))) markFailed(img);
    img.addEventListener('load', function () { var m = img.closest('.media, .arch'); if (m) m.classList.remove('is-failed'); });
  }
  d.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG') markFailed(t); }, true);
  EV.watchImages = function (scope) { slice((scope || d).querySelectorAll('.media img, .arch img')).forEach(watchImg); };

  /* ---- helpers --------------------------------------------------------------- */
  var pageKey = function (pathname) { var last = pathname.split('/').pop(); return last || 'index.html'; };
  var sameDoc = function (url) { return url.origin === location.origin && pageKey(url.pathname) === pageKey(location.pathname); };
  function focusTarget(t) {
    if (!t) return;
    if (!t.matches(FOCUSABLE)) { t.setAttribute('tabindex', '-1'); t.setAttribute('data-focus-target', ''); }
    try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
  }
  function cssPx(name, fallback) {
    var v = parseFloat(getComputedStyle(root).getPropertyValue(name));
    return isNaN(v) ? fallback : v;
  }
  function onScroll(fn) {
    var ticking = false;
    w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; fn(); }); } }, { passive: true });
  }

  /* ---- header state machine ---------------------------------------------------
     top   : transparent over [data-hero], white logo, soft top scrim
     solid : white, hairline, full-colour logo, compact (after the hero, or
             always when body[data-header="solid"] or the page has no hero)
     hidden: slides up on scroll down, returns on scroll up
     Mirrors: html[data-header-state="top|solid"], html.header-hidden, event 'ev:header'. */
  function initHeader() {
    var header = d.querySelector('[data-header]');
    if (!header) return;
    var hero = d.querySelector('[data-hero]');
    var forceSolid = d.body.getAttribute('data-header') === 'solid' || !hero;
    var solidH = cssPx('--header-solid-h', 64);
    var lastY = w.scrollY, solid = null, hidden = false, menuOpen = false;
    w.addEventListener('resize', function () { solidH = cssPx('--header-solid-h', 64); update(); });

    function setSolid(v) {
      if (v === solid) return;
      solid = v;
      header.classList.toggle('is-solid', v);
      root.setAttribute('data-header-state', v ? 'solid' : 'top');
      emit('ev:header', { solid: v, hidden: hidden });
    }
    function setHidden(v) {
      if (v === hidden) return;
      hidden = v;
      header.classList.toggle('is-hidden', v);
      root.classList.toggle('header-hidden', v);
      emit('ev:header', { solid: solid, hidden: v });
    }
    function update() {
      var y = Math.max(0, w.scrollY);
      setSolid(forceSolid || hero.getBoundingClientRect().bottom <= solidH + 1);
      if (locks > 0 || menuOpen || header.contains(d.activeElement)) { lastY = y; return; }
      var dy = y - lastY;
      if (y <= 80) { setHidden(false); lastY = y; }
      else if (dy > 6) { setHidden(true); lastY = y; }
      else if (dy < -6) { setHidden(false); lastY = y; }
    }
    onScroll(update);
    header.addEventListener('focusin', function () { setHidden(false); });
    d.addEventListener('ev:menu', function (e) { menuOpen = !!(e.detail && e.detail.open); });
    EV.header = { el: header, show: function () { setHidden(false); }, get solid() { return solid; }, get hidden() { return hidden; } };
    update();
  }

  /* ---- menu overlay ------------------------------------------------------------ */
  function initMenu() {
    var menu = d.querySelector('[data-menu]');
    if (!menu) return;
    var openers = slice(d.querySelectorAll('[data-menu-open]'));
    var handle = null;

    slice(menu.querySelectorAll('[data-stagger]')).forEach(function (el, i) { el.style.setProperty('--i', i); });

    // current page (stay.html is current on stay.html#water-villa)
    var links = slice(menu.querySelectorAll('a[href]'));
    function markCurrent() {
      links.forEach(function (a) {
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#' || a.target === '_blank') return;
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

    // photo per top-level item; images load lazily (menu is display:none until opened)
    var photos = {}, currentImg = null, pendingImg = null;
    slice(menu.querySelectorAll('.menu__media img[data-key]')).forEach(function (img) { photos[img.getAttribute('data-key')] = img; });
    function showPhoto(key) {
      var img = photos[key];
      if (!img || img === currentImg) return;
      pendingImg = img;
      var swap = function () {
        if (pendingImg !== img) return;
        img.classList.add('is-on');
        if (currentImg && currentImg !== img) currentImg.classList.remove('is-on');
        currentImg = img;
      };
      if (img.complete && img.naturalWidth) swap();
      else { img.addEventListener('load', swap, { once: true }); img.addEventListener('error', swap, { once: true }); }
    }

    var items = slice(menu.querySelectorAll('.menu__item'));
    var activeLi = null, intent = 0;
    function setActive(li) {
      if (!li || li === activeLi) return;
      if (activeLi) activeLi.classList.remove('is-active');
      activeLi = li;
      li.classList.add('is-active');
      showPhoto(li.getAttribute('data-key'));
    }
    function currentItem() {
      for (var i = 0; i < items.length; i++) if (items[i].querySelector('[aria-current]')) return items[i];
      for (var j = 0; j < items.length; j++) if (items[j].querySelector('.is-here')) return items[j];
      return items[0];
    }
    items.forEach(function (li) {
      var link = li.querySelector('.menu__link');
      if (link) {
        link.addEventListener('pointerenter', function (e) {
          if (e.pointerType && e.pointerType !== 'mouse') return;
          clearTimeout(intent);
          intent = setTimeout(function () { setActive(li); }, 90);
        });
        link.addEventListener('pointerleave', function () { clearTimeout(intent); });
      }
      li.addEventListener('focusin', function () { clearTimeout(intent); setActive(li); });
      var toggle = li.querySelector('.menu__toggle');
      if (toggle) toggle.addEventListener('click', function () {
        var open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        li.classList.toggle('is-expanded', open);
      });
    });
    // small screens: open the current section's sub-items
    var cur = currentItem();
    var curToggle = cur && cur.querySelector('.menu__toggle');
    if (curToggle && cur.querySelector('.menu__sub [aria-current], .menu__sub .is-here')) { curToggle.setAttribute('aria-expanded', 'true'); cur.classList.add('is-expanded'); }

    function open(opener) {
      if (handle) return;
      setActive(currentItem());
      handle = EV.dialog(menu, {
        opener: opener,
        onClose: function () {
          handle = null;
          openers.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
          emit('ev:menu', { open: false });
        }
      });
      openers.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
      emit('ev:menu', { open: true });
    }
    openers.forEach(function (b) { b.addEventListener('click', function () { open(b); }); });
    EV.menu = { open: function () { open(openers[0]); }, close: function () { if (handle) handle.close(); }, get isOpen() { return !!handle; } };

    menu.addEventListener('click', function (e) {
      if (!handle || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      // "Book now" inside the menu: close the menu, then open booking from the header button
      var book = e.target.closest && e.target.closest('[data-book]');
      if (book) {
        e.preventDefault();
        e.stopPropagation();
        handle.close({ restoreFocus: false, immediate: true });
        var hb = d.querySelector('.site-header [data-book]');
        requestAnimationFrame(function () {
          if (hb) hb.click();
          else if (typeof EV.book === 'function') EV.book({});
        });
        return;
      }
      // links to this same page: close, then glide to the section
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank') return;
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
    }, true);
  }

  /* ---- mobile booking bar (< 900px) ---------------------------------------------
     Hidden near the top of hero pages (the header has "Book now"), while the footer
     is in view, and while the menu, booking panel or any EV.dialog is open.        */
  function initBookBar() {
    var bar = d.querySelector('[data-book-bar]');
    if (!bar) return;
    var footerIn = false, menuOpen = false, bookingOpen = false, nearTop = true;
    var hasHero = !!d.querySelector('[data-hero]');
    var update = function () { bar.classList.toggle('is-hidden', footerIn || menuOpen || bookingOpen || nearTop); };
    var footer = d.querySelector('[data-footer]');
    if (footer && 'IntersectionObserver' in w) {
      new IntersectionObserver(function (entries) {
        footerIn = entries[entries.length - 1].isIntersecting;
        update();
      }, { rootMargin: '0px 0px -40px 0px' }).observe(footer);
    }
    var checkTop = function () {
      var n = w.scrollY < (hasHero ? w.innerHeight * 0.55 : 160);
      if (n !== nearTop) { nearTop = n; update(); }
    };
    onScroll(checkTop);
    d.addEventListener('ev:menu', function (e) { menuOpen = !!(e.detail && e.detail.open); update(); });
    d.addEventListener('ev:booking', function (e) { bookingOpen = !!(e.detail && e.detail.open); update(); });
    nearTop = !(w.scrollY >= (hasHero ? w.innerHeight * 0.55 : 160));
    update();
  }

  // [data-book] without booking.js: fall back to the enquiry form.
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-book]');
    if (!b || e.defaultPrevented || typeof EV.book === 'function') return;
    if (b.tagName === 'A' && b.getAttribute('href')) return;
    location.href = 'plan.html#contact';
  });

  /* ---- lightbox(): shared photo viewer -----------------------------------------
     Markup hook: <a href="large.jpg" data-lightbox="group" data-caption="…"><img alt="…"></a>
     JS: EV.lightbox([{src, alt, caption}], index, {opener})                          */
  var lb = null;
  function buildLightbox() {
    if (lb) return lb;
    var el = d.createElement('div');
    el.className = 'lightbox';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Photo viewer');
    el.hidden = true;
    el.innerHTML =
      '<div class="lightbox__top"><p class="lightbox__count" aria-live="polite"></p>' +
      '<button type="button" class="icon-btn icon-btn--light icon-btn--close" data-close aria-label="Close photo viewer"></button></div>' +
      '<div class="lightbox__stage"><img class="lightbox__img" alt="" decoding="async">' +
      '<button type="button" class="icon-btn icon-btn--light icon-btn--prev lightbox__nav lightbox__nav--prev" aria-label="Previous photo"></button>' +
      '<button type="button" class="icon-btn icon-btn--light icon-btn--next lightbox__nav lightbox__nav--next" aria-label="Next photo"></button></div>' +
      '<p class="lightbox__caption"></p>';
    d.body.appendChild(el);
    var img = el.querySelector('.lightbox__img');
    var count = el.querySelector('.lightbox__count');
    var cap = el.querySelector('.lightbox__caption');
    var prev = el.querySelector('.lightbox__nav--prev');
    var next = el.querySelector('.lightbox__nav--next');
    var state = { items: [], index: 0, handle: null };
    function show(i) {
      var n = state.items.length;
      if (!n) return;
      state.index = (i + n) % n;
      var it = state.items[state.index];
      img.classList.remove('is-ready');
      img.onload = function () { img.classList.add('is-ready'); };
      img.onerror = function () { img.classList.add('is-ready'); };
      img.alt = it.alt || '';
      if (it.width && it.height) { img.width = it.width; img.height = it.height; } else { img.removeAttribute('width'); img.removeAttribute('height'); }
      img.src = it.src;
      if (img.complete && img.naturalWidth) img.classList.add('is-ready');
      count.textContent = n > 1 ? pad2(state.index + 1) + ' / ' + pad2(n) : '';
      cap.textContent = it.caption || '';
      prev.hidden = next.hidden = n < 2;
      [state.index - 1, state.index + 1].forEach(function (k) { var p = state.items[(k + n) % n]; if (p) { var pre = new Image(); pre.src = p.src; } });
    }
    prev.addEventListener('click', function () { show(state.index - 1); });
    next.addEventListener('click', function () { show(state.index + 1); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(state.index - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(state.index + 1); }
    });
    // swipe
    var sx = 0, sy = 0, tracking = false;
    el.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; tracking = true; sx = e.clientX; sy = e.clientY; });
    el.addEventListener('pointerup', function (e) {
      if (!tracking) return; tracking = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(state.index + (dx < 0 ? 1 : -1));
    });
    // click on the dark backdrop around the photo closes
    el.querySelector('.lightbox__stage').addEventListener('click', function (e) { if (e.target === e.currentTarget && state.handle) state.handle.close(); });
    lb = { el: el, state: state, show: show };
    return lb;
  }
  EV.lightbox = function (items, index, opts) {
    opts = opts || {};
    var box = buildLightbox();
    box.state.items = slice(items).map(function (it) {
      if (it && it.nodeType === 1) {
        var im = it.querySelector('img');
        return { src: it.getAttribute('href') || it.getAttribute('data-src') || (im && (im.currentSrc || im.src)), alt: (im && im.getAttribute('alt')) || it.getAttribute('aria-label') || '', caption: it.getAttribute('data-caption') || '', width: +it.getAttribute('data-width') || 0, height: +it.getAttribute('data-height') || 0 };
      }
      return it;
    }).filter(function (it) { return it && it.src; });
    if (!box.state.items.length) return null;
    box.show(index || 0);
    if (!box.state.handle) {
      box.state.handle = EV.dialog(box.el, { opener: opts.opener, onClose: function () { box.state.handle = null; emit('ev:lightbox', { open: false }); } });
      emit('ev:lightbox', { open: true });
    }
    return box.state.handle;
  };
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-lightbox]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    var group = a.getAttribute('data-lightbox');
    var all = group ? slice(d.querySelectorAll('a[data-lightbox="' + group.replace(/"/g, '\\"') + '"]')) : [a];
    EV.lightbox(all, Math.max(0, all.indexOf(a)), { opener: a });
  });

  /* ---- slider(): horizontal scroll-snap slider ------------------------------------
     <div class="slider" data-slider aria-label="…">
       <ul class="slider__track" data-slider-track>…</ul>
       <div class="slider__bar"><span class="slider__count" data-slider-count></span>
         <span class="slider__progress" data-slider-progress></span>
         <div class="slider__nav"><button class="icon-btn icon-btn--prev" data-slider-prev aria-label="Previous"></button>
         <button class="icon-btn icon-btn--next" data-slider-next aria-label="Next"></button></div></div></div> */
  EV.slider = function (rootEl) {
    if (!rootEl) return null;
    if (rootEl._evSlider) return rootEl._evSlider;
    var track = rootEl.querySelector('[data-slider-track]') || rootEl.querySelector('.slider__track');
    if (!track) return null;
    var prev = rootEl.querySelector('[data-slider-prev]'), next = rootEl.querySelector('[data-slider-next]');
    var progress = rootEl.querySelector('[data-slider-progress]'), count = rootEl.querySelector('[data-slider-count]');
    track.setAttribute('data-lenis-prevent-horizontal', '');
    if (!track.querySelector(FOCUSABLE)) {
      track.tabIndex = 0;
      if (!track.hasAttribute('role')) track.setAttribute('role', 'region');
      if (!track.hasAttribute('aria-label')) track.setAttribute('aria-label', rootEl.getAttribute('aria-label') || 'Slides');
    }
    var slides = function () { return slice(track.children); };
    var stepSize = function () { var s = slides(); return s.length > 1 ? s[1].offsetLeft - s[0].offsetLeft : track.clientWidth; };
    var setDis = function (b, v) { if (!b) return; if (v) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
    function nearest() {
      var s = slides(), padL = parseFloat(getComputedStyle(track).paddingLeft) || 0, best = 0, bestD = Infinity;
      var max = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft >= max - 2) return s.length - 1;
      s.forEach(function (el, i) { var dd = Math.abs(el.offsetLeft - padL - track.scrollLeft); if (dd < bestD) { bestD = dd; best = i; } });
      return best;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      setDis(prev, track.scrollLeft <= 2);
      setDis(next, track.scrollLeft >= max - 2);
      if (progress) {
        progress.style.setProperty('--progress', (max > 0 ? track.scrollLeft / max : 0).toFixed(4));
        progress.style.setProperty('--thumb', Math.min(1, track.clientWidth / Math.max(1, track.scrollWidth)).toFixed(4));
      }
      if (count) { var n = slides().length; count.textContent = pad2(nearest() + 1) + ' / ' + pad2(n); }
    }
    function go(dir) { track.scrollBy({ left: dir * stepSize(), behavior: motion ? 'smooth' : 'auto' }); }
    if (prev) prev.addEventListener('click', function () { if (prev.getAttribute('aria-disabled') !== 'true') go(-1); });
    if (next) next.addEventListener('click', function () { if (next.getAttribute('aria-disabled') !== 'true') go(1); });
    var raf = 0;
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    w.addEventListener('resize', update);
    // mouse drag (touch and trackpads scroll natively)
    var down = false, moved = false, sx = 0, sl = 0;
    track.classList.add('is-draggable');
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
    });
    w.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = sl - dx;
    });
    w.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      if (moved) {
        var target = Math.round(track.scrollLeft / stepSize()) * stepSize();
        track.classList.remove('is-dragging');
        track.scrollTo({ left: target, behavior: motion ? 'smooth' : 'auto' });
        setTimeout(function () { moved = false; }, 0);
      }
    });
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    update();
    rootEl._evSlider = { track: track, next: function () { go(1); }, prev: function () { go(-1); }, update: update };
    return rootEl._evSlider;
  };

  /* ---- subnav(): sticky in-page nav, marks the section in view ---------------------- */
  EV.subnav = function (nav) {
    if (!nav || nav._evSubnav) return;
    nav._evSubnav = true;
    var links = slice(nav.querySelectorAll('a[href^="#"]'));
    var pairs = links.map(function (a) { return { a: a, t: d.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))) }; }).filter(function (p) { return p.t; });
    if (!pairs.length) return;
    var list = nav.querySelector('.subnav__list') || nav;
    var active = null;
    function update() {
      var line = w.innerHeight * 0.36, cur = null;
      pairs.forEach(function (p) { if (p.t.getBoundingClientRect().top <= line) cur = p; });
      if (cur === active) return;
      if (active) { active.a.classList.remove('is-active'); active.a.removeAttribute('aria-current'); }
      active = cur;
      if (!cur) return;
      cur.a.classList.add('is-active');
      cur.a.setAttribute('aria-current', 'true');
      var a = cur.a, lr = list.getBoundingClientRect(), ar = a.getBoundingClientRect();
      if (ar.left < lr.left + 16 || ar.right > lr.right - 16) list.scrollTo({ left: list.scrollLeft + (ar.left - lr.left) - 24, behavior: motion ? 'smooth' : 'auto' });
    }
    onScroll(update);
    update();
  };

  /* ---- demo forms (newsletter, or any form[data-demo-form]) --------------------- */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function fieldLabel(f) {
    var l = f.labels && f.labels[0];
    var t;
    if (l) {
      var c = l.cloneNode(true);
      slice(c.querySelectorAll('.field__req, [aria-hidden="true"], .visually-hidden')).forEach(function (n) { n.remove(); });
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
    slice(d.querySelectorAll('form[data-demo-form]')).forEach(function (form) {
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
        var fields = slice(form.elements).filter(function (f) { return f.willValidate; });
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
        requestAnimationFrame(function () { status.textContent = form.getAttribute('data-notice') || 'Demo only: nothing is stored or sent.'; });
        form.dispatchEvent(new CustomEvent('ev:demo-submit', { bubbles: true }));
      });
    });
  }

  /* ---- "Hear the reef" (menu footer): off by default, fades in/out ------------------ */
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
      if (!gain) audio.volume = 0;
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
    [initHeader, initMenu, initBookBar, initDemoForms, initSound].forEach(function (fn) { runSafe(fn); });
    slice(d.querySelectorAll('[data-tabs]')).forEach(function (el) { runSafe(function () { EV.tabs(el); }); });
    slice(d.querySelectorAll('[data-slider]')).forEach(function (el) { runSafe(function () { EV.slider(el); }); });
    slice(d.querySelectorAll('[data-subnav]')).forEach(function (el) { runSafe(function () { EV.subnav(el); }); });
    slice(d.querySelectorAll('[data-reveal]')).forEach(function (el) { runSafe(function () { EV.reveal(el); }); });
    runSafe(function () { EV.parallax(d); });
    onScroll(revealTail);
    EV.ok = true;
    isReady = true;
    queue.splice(0).forEach(runSafe);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
