/* ==========================================================================
   Embudu Village (concept) · stay.js
   stay.html only. Runs after main.js (EV.ready).
   - Sticky pill sub-nav: highlights the current section, glides to it.
   - Photo strips: previous / next buttons that follow the scroll position.
   - The sticky "Plan your stay" pill steps aside while a room's own Sun pill
     is on screen (one Sun highlight per screen).
   - Motion only: the window in the floor zooms in as it passes; the bungalow
     photo drifts gently inside its rounded frame.
   Everything that matters works without motion, and the page is fully
   readable without JS.
   ========================================================================== */
(function () {
  'use strict';

  var w = window, d = document;
  if (!w.EV || typeof w.EV.ready !== 'function') return;

  var qs = function (sel, root) { return (root || d).querySelector(sel); };
  var qsa = function (sel, root) { return Array.prototype.slice.call((root || d).querySelectorAll(sel)); };
  var onFrame = function (fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  };

  /* ---- sub-nav ------------------------------------------------------------ */
  function initSubnav(EV) {
    var nav = qs('[data-stay-subnav]');
    if (!nav) return;
    var intro = qs('[data-stay-intro]');
    var track = qs('.stay-subnav__track', nav);
    var mark = qs('.stay-subnav__mark', nav);
    var links = qsa('a[href^="#"]', nav);
    var sections = links.map(function (a) { return d.getElementById(decodeURIComponent(a.hash.slice(1))); });
    var current = -1;

    function place(i, instant) {
      if (i < 0 || !links[i]) { nav.classList.remove('has-current'); return; }
      var tr = track.getBoundingClientRect();
      var r = links[i].getBoundingClientRect();
      var border = parseFloat(getComputedStyle(track).borderLeftWidth) || 0;
      if (instant) nav.classList.add('is-placing');
      mark.style.setProperty('--mark-x', (r.left - tr.left - border).toFixed(2) + 'px');
      mark.style.setProperty('--mark-w', r.width.toFixed(2) + 'px');
      nav.classList.add('has-current');
      if (instant) {
        void mark.offsetWidth;
        requestAnimationFrame(function () { nav.classList.remove('is-placing'); });
      }
    }

    function setCurrent(i) {
      if (i === current) return;
      var appearing = current === -1;
      current = i;
      links.forEach(function (a, k) {
        if (k === i) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      place(i, appearing);
    }

    function update() {
      var top = parseFloat(getComputedStyle(nav).top) || 0;
      if (intro) nav.classList.toggle('is-stuck', intro.getBoundingClientRect().bottom <= top + 0.5);
      // current = the last section whose top has passed 40% of the viewport
      var line = w.innerHeight * 0.4, idx = -1;
      sections.forEach(function (s, k) { if (s && s.getBoundingClientRect().top <= line) idx = k; });
      setCurrent(idx);
    }

    var schedule = onFrame(update);
    w.addEventListener('scroll', schedule, { passive: true });
    w.addEventListener('resize', onFrame(function () { update(); place(current, true); }));
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { place(current, true); });

    // glide to the section, keep the hash, and move focus there for keyboard users
    nav.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var target = d.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      e.stopPropagation(); // Lenis' own anchor handler would land it at the scroll-margin instead
      if (location.hash !== a.hash) {
        history.pushState(null, '', a.hash);
        try { w.dispatchEvent(new PopStateEvent('popstate', { state: null })); } catch (err) { /* menu marks the hash on next open */ }
      }
      // Land the section just under the sub-nav. Scrolling down hides the header
      // (the sub-nav rises to 12px); scrolling up brings it back.
      var navH = track.offsetHeight, gap = 18;
      var stuckTop = parseFloat(getComputedStyle(nav).top) || 0;
      var rectTop = target.getBoundingClientRect().top;
      var down = rectTop > 12 + navH + gap;
      var dest = rectTop + (w.scrollY || w.pageYOffset || 0) - ((down ? 12 : stuckTop) + navH + gap);
      EV.scrollTo(Math.max(0, Math.round(dest)));
      if (!target.hasAttribute('tabindex')) { target.setAttribute('tabindex', '-1'); target.setAttribute('data-focus-target', ''); }
      try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
    });

    update();
  }

  /* ---- photo strips ---------------------------------------------------------- */
  function initStrips(EV) {
    qsa('[data-stay-strip]').forEach(function (strip) {
      var scroller = qs('.stay-strip__scroller', strip);
      if (!scroller) return;
      var items = qsa('.stay-strip__item', scroller);
      var btns = qsa('[data-dir]', strip);

      var stepSize = function () {
        return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : scroller.clientWidth * 0.8;
      };
      var sync = function () {
        var max = scroller.scrollWidth - scroller.clientWidth;
        var x = scroller.scrollLeft;
        btns.forEach(function (b) {
          var back = Number(b.getAttribute('data-dir')) < 0;
          var off = max <= 2 || (back ? x <= 2 : x >= max - 2);
          b.setAttribute('aria-disabled', off ? 'true' : 'false');
        });
      };

      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-disabled') === 'true') return;
          scroller.scrollBy({ left: Number(b.getAttribute('data-dir')) * stepSize(), behavior: EV.motion ? 'smooth' : 'auto' });
        });
      });
      scroller.addEventListener('scroll', onFrame(sync), { passive: true });
      w.addEventListener('resize', onFrame(sync));
      sync();
    });
  }

  /* ---- the sticky pill steps aside for the room's own pill -------------------- */
  function initPillAside() {
    var pills = qsa('[data-stay-book]');
    if (!pills.length || !('IntersectionObserver' in w)) return;
    var seen = [];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = seen.indexOf(en.target);
        if (en.isIntersecting && i < 0) seen.push(en.target);
        else if (!en.isIntersecting && i > -1) seen.splice(i, 1);
      });
      d.body.classList.toggle('stay-pill-aside', seen.length > 0);
    }, { rootMargin: '0px 0px 48px 0px' });
    pills.forEach(function (p) { io.observe(p); });
  }

  /* ---- motion ------------------------------------------------------------------ */
  function initMotion(EV) {
    var gsap = EV.gsap;

    // the window in the floor: as the circle passes, the view leans in on the glass
    var win = qs('[data-stay-window] .stay-window__media');
    if (win) {
      gsap.fromTo(qs('img', win), { scale: 1.06 }, {
        scale: 1.46, ease: 'none',
        scrollTrigger: { trigger: win, start: 'top 90%', end: 'bottom 20%', scrub: 0.8, invalidateOnRefresh: true }
      });
    }

    // the bungalow photo drifts a little inside its rounded frame (image only, never text)
    var hero = qs('[data-stay-hero]');
    if (hero) {
      hero.classList.add('is-drifting');
      gsap.fromTo(qs('img', hero), { yPercent: -3.5 }, {
        yPercent: 3.5, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true }
      });
    }
  }

  w.EV.ready(function (EV) {
    if (!d.body || d.body.getAttribute('data-page') !== 'stay') return;
    initSubnav(EV);
    initStrips(EV);
    initPillAside();
    if (!EV.motion || !EV.gsap || !EV.ScrollTrigger) return;
    initMotion(EV);
  });
})();
