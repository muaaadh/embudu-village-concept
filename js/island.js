/* ==========================================================================
   Embudu Village (concept) · island.js
   island.html only: sticky pill sub-nav, gallery lightbox, page motion.
   Everything works without motion; motion only adds the zoom and reveals.
   ========================================================================== */
(function () {
  'use strict';
  var w = window, d = document;
  if (!w.EV || typeof w.EV.ready !== 'function') return;

  w.EV.ready(function (EV) {
    if (d.body.getAttribute('data-page') !== 'island') return;
    initSubnav(EV);
    initLightbox(EV);
    if (EV.motion) initMotion(EV);
  });

  function focusSection(t) {
    if (!t.hasAttribute('tabindex')) { t.setAttribute('tabindex', '-1'); t.setAttribute('data-focus-target', ''); }
    try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
  }

  /* ---- sticky pill sub-nav: scroll to a section, mark the current one ---- */
  function initSubnav(EV) {
    var nav = d.querySelector('[data-isl-nav]');
    if (!nav) return;
    var list = nav.querySelector('.isl-nav__list');
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var targets = links.map(function (a) { return d.getElementById(decodeURIComponent(a.hash.slice(1))); });
    var header = d.querySelector('header[data-header]');
    var intro = d.querySelector('.isl-intro');
    var current = -2, headerHidden = false, ticking = false, lockedTo = -1, lockTimer = 0;

    function centre(a) {
      if (!a || list.scrollWidth <= list.clientWidth + 1) return;
      var left = a.parentElement.offsetLeft - (list.clientWidth - a.offsetWidth) / 2;
      list.scrollTo({ left: Math.max(0, left), behavior: EV.motion ? 'smooth' : 'auto' });
    }
    function setActive(i) {
      if (i === current) return;
      current = i;
      links.forEach(function (a, j) {
        if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      centre(links[i]);
    }
    function update() {
      ticking = false;
      if (lockedTo < 0) {
        var line = w.innerHeight * 0.42, idx = -1;
        for (var i = 0; i < targets.length; i++) {
          if (targets[i] && targets[i].getBoundingClientRect().top <= line) idx = i;
        }
        setActive(idx);
      }
      // once stuck under the header, follow the header: up when it hides, down when it returns
      var top = parseFloat(getComputedStyle(nav).top) || 0;
      var stuck = intro ? intro.getBoundingClientRect().bottom - nav.offsetHeight / 2 <= top + 1 : true;
      nav.classList.toggle('is-up', stuck && headerHidden);
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

    w.addEventListener('scroll', request, { passive: true });
    w.addEventListener('resize', request);
    if (header && 'MutationObserver' in w) {
      var sync = function () { headerHidden = header.classList.contains('is-hidden'); request(); };
      new MutationObserver(sync).observe(header, { attributes: true, attributeFilter: ['class'] });
      sync();
    }

    function unlock() { clearTimeout(lockTimer); lockedTo = -1; request(); }
    nav.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var i = links.indexOf(a), t = targets[i];
      if (!t) return;
      e.preventDefault();
      e.stopPropagation(); // Lenis' own anchor handler would scroll a second time
      if (location.hash !== a.hash) history.pushState(null, '', a.hash);
      setActive(i);
      lockedTo = i; // keep the clicked pill lit while the page glides past the others
      clearTimeout(lockTimer);
      lockTimer = setTimeout(unlock, 2400);
      // if the page was scrolled natively a moment ago, Lenis may not have caught up yet
      var L = EV.lenis;
      if (L && !L.isScrolling && Math.abs((L.animatedScroll || 0) - w.scrollY) > 2) L.scrollTo(w.scrollY, { immediate: true, force: true });
      EV.scrollTo(t, { onComplete: unlock });
      if (!EV.lenis) setTimeout(unlock, 80);
      focusSection(t);
    });
    update();
  }

  /* ---- gallery lightbox -------------------------------------------------- */
  function initLightbox(EV) {
    var grid = d.querySelector('[data-isl-gallery]');
    var lb = d.querySelector('[data-isl-lightbox]');
    if (!grid || !lb) return;
    var items = Array.prototype.map.call(grid.querySelectorAll('a[data-isl-photo]'), function (a) {
      var im = a.querySelector('img');
      return {
        a: a, img: im, src: a.getAttribute('href'),
        w: parseInt(a.getAttribute('data-w'), 10) || 1200, h: parseInt(a.getAttribute('data-h'), 10) || 900,
        alt: im ? im.getAttribute('alt') || '' : ''
      };
    });
    var n = items.length;
    if (!n) return;

    var q = function (s) { return lb.querySelector(s); };
    var stage = q('[data-isl-lb-stage]'), frame = q('[data-isl-lb-frame]'), img = q('[data-isl-lb-img]');
    var caption = q('[data-isl-lb-caption]'), indexEl = q('[data-isl-lb-index]'), totalEl = q('[data-isl-lb-total]'), live = q('[data-isl-lb-live]');
    var prevBtn = q('[data-isl-lb-prev]'), nextBtn = q('[data-isl-lb-next]');
    var handle = null, index = 0, openedAt = 0, token = 0;
    var seen = {};
    totalEl.textContent = n;

    var wrap = function (i) { return ((i % n) + n) % n; };
    var cancel = function (el) { if (el.getAnimations) el.getAnimations().forEach(function (an) { an.cancel(); }); };
    function preload(i) {
      var it = items[wrap(i)];
      if (seen[it.src]) return;
      seen[it.src] = true;
      var im = new Image();
      im.decoding = 'async';
      im.src = it.src;
    }
    function loaded(el) {
      return new Promise(function (res) {
        if (el.complete && el.naturalWidth) { res(); return; }
        var done = function () { el.removeEventListener('load', done); el.removeEventListener('error', done); res(); };
        el.addEventListener('load', done);
        el.addEventListener('error', done);
      });
    }
    function paint(i) {
      var it = items[i];
      index = i;
      frame.style.setProperty('--lb-ar', (it.w / it.h).toFixed(4));
      // the square thumb sits in the centre of the frame while the large file loads
      var thumb = it.img ? (it.img.currentSrc || it.img.src) : '';
      frame.style.backgroundImage = thumb ? 'url("' + thumb + '")' : 'none';
      img.width = it.w;
      img.height = it.h;
      img.alt = it.alt;
      img.src = it.src;
      seen[it.src] = true;
      caption.textContent = it.alt;
      indexEl.textContent = i + 1;
      live.textContent = 'Photo ' + (i + 1) + ' of ' + n;
      preload(i + 1);
      preload(i - 1);
    }

    // FLIP between a thumb's rect and the frame: transform + rounded clip
    function flipFrames(it) {
      var t = (it.img || it.a).getBoundingClientRect(), f = frame.getBoundingClientRect();
      if (!t.width || !f.width) return null;
      var side = Math.min(f.width, f.height), k = t.width / side;
      var ix = (f.width - side) / 2, iy = (f.height - side) / 2;
      var dx = (t.left + t.width / 2) - (f.left + f.width / 2), dy = (t.top + t.height / 2) - (f.top + f.height / 2);
      var rT = parseFloat(getComputedStyle(it.a).borderTopLeftRadius) || 16;
      var R = parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 36;
      return [
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + k + ')', clipPath: 'inset(' + iy + 'px ' + ix + 'px round ' + (rT / k) + 'px)' },
        { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px round ' + R + 'px)' }
      ];
    }

    function open(i, opener) {
      if (handle) return;
      token++;
      openedAt = i;
      cancel(frame);
      cancel(img);
      paint(i);
      handle = EV.dialog(lb, { opener: opener, labelledby: 'isl-lb-title', onClose: onClose });
      d.addEventListener('keydown', onKey);
      if (EV.motion && frame.animate) {
        var kf = flipFrames(items[i]);
        if (kf) frame.animate(kf, { duration: 900, easing: EV.cssEase });
      }
    }

    function onClose() {
      d.removeEventListener('keydown', onKey);
      handle = null;
      token++;
      if (!EV.motion || !frame.animate) return;
      cancel(img);
      var it = items[index], r = it.a.getBoundingClientRect();
      var back = index === openedAt && r.bottom > 0 && r.top < w.innerHeight ? flipFrames(it) : null;
      cancel(frame);
      if (back) frame.animate([back[1], back[0]], { duration: 600, easing: EV.cssEase, fill: 'forwards' });
      else frame.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 420, easing: EV.cssEase, fill: 'forwards' });
    }

    function go(dir) {
      if (!handle) return;
      var i = wrap(index + dir), my = ++token;
      cancel(img);
      if (!EV.motion || !img.animate) { paint(i); return; }
      var out = img.animate([{ opacity: 1, transform: 'translateX(0px)' }, { opacity: 0, transform: 'translateX(' + (-dir * 28) + 'px)' }], { duration: 220, easing: EV.cssEase, fill: 'forwards' });
      out.finished.then(function () {
        if (my !== token) return null;
        paint(i);
        return loaded(img);
      }).then(function () {
        if (my !== token) return;
        cancel(img);
        img.animate([{ opacity: 0, transform: 'translateX(' + (dir * 28) + 'px)' }, { opacity: 1, transform: 'translateX(0px)' }], { duration: 650, easing: EV.cssEase });
      }).catch(function () { /* superseded by a newer step */ });
    }

    function onKey(e) {
      if (!handle || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    }

    grid.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-isl-photo]');
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      for (var i = 0; i < n; i++) if (items[i].a === a) { e.preventDefault(); open(i, a); return; }
    });
    prevBtn.addEventListener('click', function () { go(-1); });
    nextBtn.addEventListener('click', function () { go(1); });

    // swipe on touch and pen; a tap on the empty stage closes
    var sx = 0, sy = 0, tracking = false, swiped = false;
    stage.addEventListener('pointerdown', function (e) {
      swiped = false;
      if (e.pointerType === 'mouse') return;
      tracking = true; sx = e.clientX; sy = e.clientY;
    });
    stage.addEventListener('pointerup', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = true; go(dx < 0 ? 1 : -1); }
    });
    stage.addEventListener('pointercancel', function () { tracking = false; });
    stage.addEventListener('click', function (e) {
      if (swiped) { swiped = false; return; }
      if (handle && e.target === stage) handle.close();
    });
    img.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* ---- motion: opening frame, gentle drift, gallery reveals ----------------- */
  function initMotion(EV) {
    var gsap = EV.gsap;
    if (!gsap) return;
    var frame = d.querySelector('[data-isl-intro]');
    if (frame) {
      var pic = frame.querySelector('picture');
      var r = getComputedStyle(frame).borderTopLeftRadius || '36px';
      gsap.fromTo(frame, { clipPath: 'inset(7% 5% 0% 5% round ' + r + ')' }, { clipPath: 'inset(0% 0% 0% 0% round ' + r + ')', duration: 1.4, ease: 'ev', delay: 0.1 });
      if (pic) {
        gsap.fromTo(pic, { scale: 1.16 }, { scale: 1.08, duration: 1.8, ease: 'ev' });
        gsap.fromTo(pic, { yPercent: -3 }, {
          yPercent: 3, ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top top', end: 'bottom top', scrub: 0.8 }
        });
      }
    }

    Array.prototype.forEach.call(d.querySelectorAll('[data-isl-gallery] .isl-tile'), function (a, i) {
      var tl = EV.reveal(a, {
        radius: getComputedStyle(a).borderTopLeftRadius || '24px',
        start: 'top 94%', from: '10% 8% 10% 8%', duration: 1, delay: (i % 4) * 0.06
      });
      if (!tl) return;
      tl.eventCallback('onComplete', function () {
        a.style.clipPath = 'none';           // never clip the focus ring
        var im = a.querySelector('img');
        if (im) gsap.set(im, { clearProps: 'transform' });
        a.classList.add('is-in');
      });
    });
  }
})();
