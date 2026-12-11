/* ==========================================================================
   Embudu Village (concept) · home.js · v2
   Home page behaviour on top of window.EV (js/main.js):
     1 hero slideshow (#opening): crossfade + Ken Burns, progress lines,
       prev/next, pause; pauses off-screen and in hidden tabs; no autoplay in
       reduced motion; gentle scroll parallax on desktop and mobile
     2 welcome statement (#welcome): words rise in sequence
     3 guest words (#reviews): one review at a time, buttons, swipe, keys
     4 getting here (#getting-here): the route draws on scroll, boat follows
   Everything is readable with no JS and in reduced motion.
   ========================================================================== */
(function () {
  'use strict';
  var d = document, w = window;
  if (!w.EV || typeof w.EV.ready !== 'function') return;
  var slice = function (l) { return Array.prototype.slice.call(l || []); };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

  /* 1. Hero slideshow ------------------------------------------------------- */
  EV.ready(function (EV) {
    var hero = d.getElementById('opening');
    if (!hero) return;
    var slides = slice(hero.querySelectorAll('[data-slide]'));
    var n = slides.length;
    if (!n) return;
    var segs = slice(hero.querySelectorAll('.hero__seg'));
    var now = hero.querySelector('[data-hero-now]');
    var status = hero.querySelector('[data-hero-status]');
    var toggle = hero.querySelector('[data-hero-toggle]');
    var prevBtn = hero.querySelector('[data-hero-prev]');
    var nextBtn = hero.querySelector('[data-hero-next]');
    var FADE = 1800;
    var auto = EV.motion && n > 1;
    var index = Math.max(0, slides.findIndex ? slides.findIndex(function (s) { return s.classList.contains('is-active'); }) : 0);
    var userPaused = false, offscreen = false, tabHidden = d.hidden, prevTimer = 0;

    // the other slides load right after the page, quietly, so a crossfade never shows a blank frame
    function warm() { slides.forEach(function (s) { var im = s.querySelector('img'); if (im && im.loading === 'lazy') im.loading = 'eager'; }); }
    if (d.readyState === 'complete') setTimeout(warm, 300); else w.addEventListener('load', function () { setTimeout(warm, 300); }, { once: true });

    function paint() {
      segs.forEach(function (s, k) { s.classList.toggle('is-active', k === index); s.classList.toggle('is-done', k < index); });
      if (now) now.textContent = pad2(index + 1);
    }
    function go(i, opts) {
      opts = opts || {};
      i = (i % n + n) % n;
      if (i === index) return;
      var old = slides[index], next = slides[i];
      clearTimeout(prevTimer);
      slides.forEach(function (s) { if (s !== old) s.classList.remove('is-prev'); });
      old.classList.remove('is-active');
      old.setAttribute('aria-hidden', 'true');
      if (EV.motion) old.classList.add('is-prev');
      next.removeAttribute('aria-hidden');
      next.classList.add('is-active');
      if (EV.motion) prevTimer = setTimeout(function () { old.classList.remove('is-prev'); }, FADE + 150);
      index = i;
      // restart the running progress line on the new slide
      segs.forEach(function (s) { s.classList.remove('is-active'); });
      void hero.offsetWidth;
      paint();
      if (opts.announce && status) status.textContent = 'Photo ' + (i + 1) + ' of ' + n;
    }

    function setPaused() {
      hero.classList.toggle('is-paused', !auto || userPaused || offscreen || tabHidden);
    }
    if (auto) {
      hero.classList.add('is-auto');
      // the progress line's CSS animation is the timer: when it ends, move on
      var segBox = hero.querySelector('[data-hero-segs]');
      if (segBox) segBox.addEventListener('animationend', function (e) {
        if (e.animationName !== 'home-progress' || e.target !== segs[index]) return;
        if (!hero.classList.contains('is-paused')) go(index + 1);
      });
      if ('IntersectionObserver' in w) {
        new IntersectionObserver(function (en) { offscreen = !en[en.length - 1].isIntersecting; setPaused(); }, { threshold: 0.05 }).observe(hero);
      }
      d.addEventListener('visibilitychange', function () { tabHidden = d.hidden; setPaused(); });
    } else if (toggle) {
      toggle.hidden = true; // nothing moves on its own, so there is nothing to pause
    }
    setPaused();

    if (toggle) toggle.addEventListener('click', function () {
      userPaused = !userPaused;
      toggle.classList.toggle('icon-btn--pause', !userPaused);
      toggle.classList.toggle('icon-btn--play', userPaused);
      toggle.setAttribute('aria-label', userPaused ? 'Play the slideshow' : 'Pause the slideshow');
      setPaused();
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { go(index - 1, { announce: true }); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1, { announce: true }); });

    // touch: swipe the photo
    var sx = 0, sy = 0, tracking = false;
    var stage = hero.querySelector('[data-hero-slides]');
    hero.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' || e.target.closest('a, button')) return; tracking = true; sx = e.clientX; sy = e.clientY; }, { passive: true });
    hero.addEventListener('pointerup', function (e) {
      if (!tracking) return; tracking = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) go(index + (dx < 0 ? 1 : -1), { announce: true });
    }, { passive: true });
    hero.addEventListener('pointercancel', function () { tracking = false; });
    paint();

    // scroll: the photo sinks a little and the title lifts away (motion only)
    if (!EV.motion || !EV.gsap || !EV.ScrollTrigger) return;
    var gsap = EV.gsap;
    var inner = hero.querySelector('.hero__inner');
    gsap.to(stage, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    if (inner) gsap.fromTo(inner, { y: 0, opacity: 1 }, { y: -60, opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: true } });
  });

  /* 2. Welcome statement: split into words, reveal in sequence --------------- */
  EV.ready(function (EV) {
    var el = d.querySelector('#welcome [data-split]');
    if (!el || !EV.motion) return;
    var i = 0;
    var walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (tn) {
      var frag = d.createDocumentFragment();
      tn.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
        var s = d.createElement('span');
        s.className = 'w';
        s.style.setProperty('--wi', i++);
        s.textContent = part;
        frag.appendChild(s);
      });
      tn.parentNode.replaceChild(frag, tn);
    });
    el.classList.add('is-split');
    EV.reveal(el, { type: 'words' });
  });

  /* 3. Guest words: one review at a time ------------------------------------- */
  EV.ready(function (EV) {
    var root = d.getElementById('reviews');
    if (!root) return;
    var items = slice(root.querySelectorAll('[data-review]'));
    var n = items.length;
    if (n < 2) return;
    var stage = root.querySelector('[data-reviews]');
    var nowEl = root.querySelector('[data-review-now]');
    var totalEl = root.querySelector('[data-review-total]');
    var status = root.querySelector('[data-review-status]');
    var index = 0;
    if (totalEl) totalEl.textContent = pad2(n);
    function show(k, announce) {
      k = (k % n + n) % n;
      if (k === index) return;
      items[index].classList.remove('is-active');
      items[k].classList.add('is-active');
      index = k;
      if (nowEl) nowEl.textContent = pad2(k + 1);
      if (announce && status) {
        var t = items[k].querySelector('.review__title'), by = items[k].querySelector('.review__name');
        status.textContent = 'Review ' + (k + 1) + ' of ' + n + ': ' + (t ? t.textContent : '') + (by ? ', ' + by.textContent : '');
      }
    }
    var prev = root.querySelector('[data-review-prev]'), next = root.querySelector('[data-review-next]');
    if (prev) prev.addEventListener('click', function () { show(index - 1, true); });
    if (next) next.addEventListener('click', function () { show(index + 1, true); });
    // swipe on touch
    var sx = 0, sy = 0, on = false;
    if (stage) {
      stage.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; on = true; sx = e.clientX; sy = e.clientY; }, { passive: true });
      stage.addEventListener('pointerup', function (e) {
        if (!on) return; on = false;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(index + (dx < 0 ? 1 : -1), true);
      }, { passive: true });
      stage.addEventListener('pointercancel', function () { on = false; });
    }
  });

  /* 4. Getting here: the route draws on scroll and the boat follows it ---------- */
  EV.ready(function (EV) {
    var root = d.getElementById('getting-here');
    if (!root) return;
    var card = root.querySelector('[data-route-map]');
    var route = root.querySelector('#map-route');
    var mask = root.querySelector('#map-route-mask-path');
    var boat = root.querySelector('#map-boat');
    if (!card || !route || !mask || !boat || !route.getTotalLength) return;
    // resting state (no JS, reduced motion): route drawn, boat docked at the island
    if (!EV.motion || !EV.gsap || !EV.ScrollTrigger) { card.classList.add('is-arrived'); return; }
    var len = route.getTotalLength();
    var maskLen = mask.getTotalLength();
    var DOCK = 24, travel = len - DOCK;
    function place(p) {
      var at = Math.max(0.5, Math.min(travel, p * travel));
      var a = route.getPointAtLength(at), b = route.getPointAtLength(Math.max(0, at - 1));
      var angle = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI;
      boat.setAttribute('transform', 'translate(' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) + ') rotate(' + angle.toFixed(2) + ')');
    }
    function draw(p) {
      mask.style.strokeDashoffset = String(maskLen * (1 - p));
      place(p);
      card.classList.toggle('is-arrived', p > 0.985);
    }
    mask.style.strokeDasharray = maskLen + ' ' + (maskLen + 40);
    var state = { p: 0 };
    draw(0);
    EV.gsap.to(state, {
      p: 1, ease: 'none',
      onUpdate: function () { draw(state.p); },
      scrollTrigger: {
        trigger: card, start: 'top 80%',
        end: function () { return w.innerWidth < 700 ? 'bottom 60%' : 'bottom 66%'; },
        scrub: 0.8, invalidateOnRefresh: true
      }
    });
  });
})();
