/* Home page sections. Assembled from section parts. */
/* ===== 01-opening.js ===== */
// 01 · Same island since 1979 (#opening). HOME-A.
// Pauses the CSS Ken Burns while the frame is off screen, and (motion only)
// scrubs --grow 0 to 1 so the frame widens to an 8px inset as you scroll.
EV.ready(() => {
  const root = document.getElementById('opening');
  if (!root) return;
  const frame = root.querySelector('[data-opening-frame]');
  if (!frame) return;

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      root.classList.toggle('is-off', !entries[entries.length - 1].isIntersecting);
    }).observe(frame);
  }

  if (!EV.motion) return;
  const { gsap } = EV;
  gsap.fromTo(root, { '--grow': 0 }, {
    '--grow': 1, ease: 'none',
    scrollTrigger: {
      trigger: root, start: 'top top',
      end: () => '+=' + Math.round(window.innerHeight * 0.6),
      scrub: 0.6, invalidateOnRefresh: true
    }
  });
});

/* ===== 02-porthole.js ===== */
// 02 · The window in the floor (#porthole). HOME-A.
// Motion only: pins the section for about 150vh. One scrubbed progress value
// drives the circle radius (clip-path circle()), the water-depth gradient
// rising from Sand to Reef, a tiny photo scale, the top scrim, the three facts
// (one at a time) and the headline switching to Shell once the water is deep.
// Reduced motion / no JS: the static composition from the CSS, nothing hidden.
EV.ready(() => {
  const root = document.getElementById('porthole');
  if (!root) return;
  if (!EV.motion) return;
  const { gsap, ScrollTrigger } = EV;
  const stage = root.querySelector('.porthole__stage');
  const ring = root.querySelector('.porthole__ring');
  const img = root.querySelector('.porthole__lens img');
  const head = root.querySelector('.porthole__head');
  const facts = Array.from(root.querySelectorAll('.porthole__fact'));
  if (!stage || !ring || !img || !head) return;

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const AT = [0.14, 0.28, 0.42]; // when each fact arrives
  const m = { r0: 150, rc: 900, t0: 0, gTop: 1 };
  const state = { p: 0 };
  let deep = null;

  function measure() {
    const s = stage.getBoundingClientRect();
    const r = ring.getBoundingClientRect();
    const x = r.left - s.left, y = r.top - s.top;
    const cx = x + r.width / 2, cy = y + r.height / 2;
    m.r0 = r.width / 2;
    m.rc = Math.hypot(Math.max(cx, s.width - cx), Math.max(cy, s.height - cy)) + 4;
    // gentle parallax: start with the photo's focal point (about 40% down) in the
    // circle, settle to 0 before the circle reaches the stage top (no gap shows)
    m.t0 = Math.max(0, Math.min(cy - 0.4 * s.height, cy - m.r0 - 8));
    m.gTop = Math.max(0.05, (cy - m.r0) / Math.max(1, m.rc - m.r0));
    const st = stage.style;
    st.setProperty('--lx', -x + 'px');
    st.setProperty('--ly', -y + 'px');
    st.setProperty('--sw', s.width + 'px');
    st.setProperty('--sh', s.height + 'px');
    st.setProperty('--cx', cx + 'px');
    st.setProperty('--cy', cy + 'px');
  }

  function render(p) {
    const g = clamp((p - 0.1) / 0.84);
    const grow = g * g;
    const sink = smooth(clamp((p - 0.03) / 0.62));
    const r = m.r0 + (m.rc - m.r0) * grow;
    const st = stage.style;
    st.setProperty('--r', r.toFixed(1) + 'px');
    st.setProperty('--sink', sink.toFixed(4));
    st.setProperty('--scrim', clamp(g * 1.6).toFixed(3));
    const t = m.t0 * clamp(1 - grow / m.gTop);
    img.style.transform = 'translate3d(0,' + t.toFixed(1) + 'px,0) scale(' + (1.06 - 0.06 * g).toFixed(4) + ')';
    facts.forEach((f, i) => f.classList.toggle('is-in', p >= AT[i]));
    const d = sink > 0.7 || grow > 0.5;
    if (d !== deep) { head.classList.toggle('on-reef', d); deep = d; }
  }

  const mm = gsap.matchMedia();
  mm.add('(min-height: 480px)', () => {
    root.classList.add('is-live');
    measure();
    render(0);

    gsap.to(state, {
      p: 1, ease: 'none',
      onUpdate: () => render(state.p),
      scrollTrigger: {
        trigger: root, start: 'top top',
        end: () => '+=' + Math.round(window.innerHeight * 1.5),
        pin: true, anticipatePin: 1, invalidateOnRefresh: true, scrub: 0.6,
        onRefresh: () => { measure(); render(state.p); }
      }
    });

    let raf = 0;
    const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { measure(); render(state.p); }); };
    const ro = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(ring);

    return () => {
      if (ro) ro.disconnect();
      cancelAnimationFrame(raf);
      root.classList.remove('is-live');
      head.classList.remove('on-reef');
      deep = null;
      facts.forEach((f) => f.classList.remove('is-in'));
      img.style.transform = '';
      ['--lx', '--ly', '--sw', '--sh', '--cx', '--cy', '--r', '--sink', '--scrim'].forEach((k) => stage.style.removeProperty(k));
    };
  });

  // images above may change height after load; keep pin positions right
  if (document.readyState !== 'complete') window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
});

/* ===== 03-wake.js ===== */
/* 03 · Two ways to wake up (#wake). HOME-B.
   Draggable split (pointer events with capture), slider keys, a segmented
   toggle that snaps, facts that swap to the room showing more (> 50%).
   Works in reduced motion (no tweening). Without JS: 50/50, both facts shown. */
EV.ready(function () {
  'use strict';
  var root = document.getElementById('wake');
  if (!root) return;
  var cmp = root.querySelector('[data-wake-compare]');
  var handle = root.querySelector('.wake__handle');
  var sw = root.querySelector('.wake__switch');
  if (!cmp || !handle || !sw) return;
  var opts = Array.prototype.slice.call(sw.querySelectorAll('.wake__opt'));
  var facts = Array.prototype.slice.call(root.querySelectorAll('.wake__fact'));
  var gsap = EV.motion ? EV.gsap : null;

  var SNAP = { bungalow: 84, villa: 16 };
  var state = { split: 50 };
  var room = 'bungalow';
  var tween = null;
  var touched = false;

  root.classList.add('is-live');

  var clamp = function (v) { return Math.max(0, Math.min(100, v)); };

  // sizes for the label check, kept fresh on resize
  var tags = root.querySelectorAll('.wake__tag');
  var cw = 1, tagB = 0, tagV = 0;
  function sizes() {
    cw = cmp.clientWidth || 1;
    tagB = (tags[0] ? tags[0].offsetWidth + tags[0].offsetLeft : 0) + 16;
    tagV = (tags[1] ? cw - tags[1].offsetLeft : 0) + 16;
  }
  sizes();
  if ('ResizeObserver' in window) new ResizeObserver(function () { sizes(); render(); }).observe(cmp);

  function setRoom(next) {
    if (next === room) return;
    room = next;
    sw.setAttribute('data-room', room);
    opts.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-room') === room ? 'true' : 'false'); });
    facts.forEach(function (f) { f.classList.toggle('is-active', f.getAttribute('data-room') === room); });
  }

  function render() {
    var s = state.split;
    var n = Math.round(s);
    cmp.style.setProperty('--split', s.toFixed(2));
    handle.setAttribute('aria-valuenow', String(n));
    handle.setAttribute('aria-valuetext', 'Beach Bungalow ' + n + '%, Water Villa ' + (100 - n) + '%');
    // a label hides once its side is narrower than the label itself
    cmp.classList.toggle('is-b-small', s / 100 * cw < tagB);
    cmp.classList.toggle('is-v-small', (100 - s) / 100 * cw < tagV);
    if (s > 50) setRoom('bungalow'); else if (s < 50) setRoom('villa');
  }

  function stop() { if (tween) { tween.kill(); tween = null; } }
  function set(v) { stop(); state.split = clamp(v); render(); }
  function go(v, dur) {
    v = clamp(v);
    if (!gsap) { set(v); return; }
    stop();
    tween = gsap.to(state, { split: v, duration: dur || 0.9, ease: EV.ease || 'ev', onUpdate: render, onComplete: function () { tween = null; } });
  }

  /* pointer: drag the handle anywhere; mouse can also press anywhere on the card.
     Touch on the photo only takes over once the move is clearly sideways, so the
     page still scrolls vertically (the card has touch-action: pan-y). */
  var drag = null;
  var pct = function (x) { var r = cmp.getBoundingClientRect(); return (x - r.left) / r.width * 100; };

  cmp.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || drag) return;
    touched = true;
    var onHandle = handle.contains(e.target);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, onHandle: onHandle, active: onHandle || e.pointerType === 'mouse', moved: false, type: e.pointerType };
    if (drag.active) {
      try { cmp.setPointerCapture(e.pointerId); } catch (err) {}
      cmp.classList.add('is-dragging');
      if (!onHandle) go(pct(e.clientX), 0.6);
      if (e.pointerType === 'mouse') e.preventDefault();
    }
    if (onHandle) { try { handle.focus({ preventScroll: true }); } catch (err) { handle.focus(); } }
  });
  cmp.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.active) {
      var dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
      if (dx < 8 || dx < dy * 1.2) return;
      drag.active = true;
      try { cmp.setPointerCapture(e.pointerId); } catch (err) {}
      cmp.classList.add('is-dragging');
    }
    drag.moved = true;
    set(pct(e.clientX));
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var tap = e.type === 'pointerup' && !drag.moved && !drag.onHandle && drag.type !== 'mouse';
    if (tap) go(pct(e.clientX), 0.6);
    try { if (cmp.hasPointerCapture(e.pointerId)) cmp.releasePointerCapture(e.pointerId); } catch (err) {}
    cmp.classList.remove('is-dragging');
    drag = null;
  }
  cmp.addEventListener('pointerup', end);
  cmp.addEventListener('pointercancel', end);
  cmp.addEventListener('lostpointercapture', function (e) { if (drag && drag.active && e.pointerId === drag.id) end(e); });

  /* keyboard: slider keys on the handle */
  handle.addEventListener('keydown', function (e) {
    var s = state.split, v = null;
    switch (e.key) {
      case 'ArrowLeft': case 'ArrowDown': v = s - (e.shiftKey ? 10 : 5); break;
      case 'ArrowRight': case 'ArrowUp': v = s + (e.shiftKey ? 10 : 5); break;
      case 'PageDown': v = s - 10; break;
      case 'PageUp': v = s + 10; break;
      case 'Home': v = 0; break;
      case 'End': v = 100; break;
      default: return;
    }
    e.preventDefault();
    touched = true;
    // arrows land on whole steps so values stay tidy after a drag
    if (/Arrow|Page/.test(e.key)) v = Math.round(v / 5) * 5;
    set(v);
  });

  /* segmented toggle: snaps the split towards one room */
  sw.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.wake__opt');
    if (!b) return;
    touched = true;
    go(SNAP[b.getAttribute('data-room')] || 50, 0.9);
  });

  render();

  /* one quiet nudge the first time the card comes into view, so the split reads
     as something you can move. Skipped in reduced motion or once touched. */
  if (!EV.motion || !EV.ScrollTrigger) return;
  var ST = EV.ScrollTrigger;
  ST.create({
    trigger: cmp, start: 'top 62%', once: true,
    onEnter: function () {
      if (touched || state.split !== 50) return;
      tween = gsap.timeline({ delay: 0.35, onComplete: function () { tween = null; } })
        .to(state, { split: 58, duration: 0.9, ease: 'ev', onUpdate: render })
        .to(state, { split: 50, duration: 1.1, ease: 'ev', onUpdate: render });
    }
  });
  // rounded mask reveal for the card; both photos scale together so they stay aligned
  var layers = cmp.querySelector('.wake__layers');
  gsap.timeline({ scrollTrigger: { trigger: cmp, start: 'top 88%', once: true } })
    .fromTo(cmp, { clipPath: 'inset(10% 7% 10% 7% round 36px)' }, { clipPath: 'inset(0% 0% 0% 0% round 36px)', duration: 1.2, ease: 'ev', clearProps: 'clipPath' }, 0)
    .fromTo(layers, { scale: 1.1 }, { scale: 1, duration: 1.4, ease: 'ev', clearProps: 'transform' }, 0);
});

/* ===== 04-sun.js ===== */
/* 04 · The sun's route (#dining-route). HOME-B.
   Motion only: pins the band for a day's worth of scroll, moves a Sun dot along
   the arc (cos/sin of progress, no MotionPathPlugin), draws the arc behind it,
   blends the band colour from morning to night (tokens mixed in OKLab, solid
   colour, no gradients) and raises one card per stop from the horizon.
   Reduced motion / no JS: nothing runs; the static arc and card grid stay. */
EV.ready(function () {
  'use strict';
  var root = document.getElementById('dining-route');
  if (!root || !EV.motion || !EV.gsap || !EV.ScrollTrigger) return;
  var gsap = EV.gsap, ST = EV.ScrollTrigger;

  var band = root.querySelector('.sun__band');
  var dome = root.querySelector('.sun__dome');
  var svg = root.querySelector('.sun__arc');
  var guide = svg.querySelector('.sun__guide');
  var trail = svg.querySelector('.sun__trail');
  var horizon = svg.querySelector('.sun__horizon');
  var dot = root.querySelector('.sun__dot');
  var marks = Array.prototype.slice.call(root.querySelectorAll('.sun__mark'));
  var stops = Array.prototype.slice.call(root.querySelectorAll('.sun__stop'));
  var imgs = stops.map(function (s) { return s.querySelector('img'); });
  var U = stops.map(function (s) { return parseFloat(s.getAttribute('data-u')) || 0; });
  var N = stops.length;

  /* ---- colour: palette tokens mixed in OKLab (same maths as CSS color-mix) ---- */
  var css = getComputedStyle(document.documentElement);
  function hex(name) {
    var h = css.getPropertyValue('--' + name).trim().replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; });
  }
  var lin = function (c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  var gam = function (c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
  function toLab(rgb) {
    var r = lin(rgb[0]), g = lin(rgb[1]), b = lin(rgb[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function toCss(lab) {
    var l = Math.pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3);
    var m = Math.pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3);
    var s = Math.pow(lab[0] - 0.0894841775 * lab[1] - 1.2914855480 * lab[2], 3);
    var rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
    return 'rgb(' + rgb.map(function (c) { return Math.round(Math.max(0, Math.min(1, gam(c))) * 255); }).join(' ') + ')';
  }
  var mix = function (a, b, p) { return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p]; };
  var T = { shell: toLab(hex('shell')), sand: toLab(hex('sand')), sun: toLab(hex('sun')), drift: toLab(hex('driftwood')), reef: toLab(hex('reef')) };
  // morning Shell, a warmer noon, late-afternoon sand, golden hour, blue hour, night Reef
  var SKY = [
    { u: U[0], c: T.shell },
    { u: U[1], c: mix(T.sand, T.sun, 0.10) },
    { u: U[2], c: mix(T.sand, T.sun, 0.26) },
    { u: U[3], c: mix(T.sand, T.sun, 0.46) },
    { u: U[3] + (U[4] - U[3]) * 0.55, c: mix(T.drift, T.reef, 0.55) },
    { u: U[4], c: T.reef }
  ];
  function sky(u) {
    for (var i = 1; i < SKY.length; i++) {
      if (u <= SKY[i].u || i === SKY.length - 1) {
        var a = SKY[i - 1], b = SKY[i];
        var k = Math.max(0, Math.min(1, (u - a.u) / ((b.u - a.u) || 1)));
        return mix(a.c, b.c, k);
      }
    }
    return SKY[0].c;
  }

  /* ---- scroll progress -> position on the arc, with a pause at every stop ---- */
  var DWELL = 0.09, TRAVEL = 0.55, segs = [], total = 0;
  for (var i = 0; i < N; i++) {
    segs.push({ p0: total, p1: total + DWELL, u0: U[i], u1: U[i] }); total += DWELL;
    if (i < N - 1) { var len = (U[i + 1] - U[i]) * TRAVEL; segs.push({ p0: total, p1: total + len, u0: U[i], u1: U[i + 1] }); total += len; }
  }
  function uAt(p) {
    var x = Math.max(0, Math.min(1, p)) * total;
    for (var j = 0; j < segs.length; j++) {
      var s = segs[j];
      if (x <= s.p1 || j === segs.length - 1) {
        var k = Math.max(0, Math.min(1, (x - s.p0) / ((s.p1 - s.p0) || 1)));
        k = 0.5 - 0.5 * Math.cos(Math.PI * k); // settle softly into each stop
        return s.u0 + (s.u1 - s.u0) * k;
      }
    }
    return 1;
  }

  /* ---- geometry (px), measured on every refresh ---- */
  var W = 0, H = 0, L = 1;
  function measure() {
    W = dome.clientWidth; H = dome.clientHeight;
    if (!W || !H) return;
    var r = W / 2;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var d = 'M0 ' + H + ' A' + r + ' ' + H + ' 0 0 1 ' + W + ' ' + H;
    guide.setAttribute('d', d);
    trail.setAttribute('d', d);
    horizon.setAttribute('d', 'M-24 ' + H + ' H' + (W + 24));
    L = trail.getTotalLength() || Math.PI * r;
    trail.style.strokeDasharray = L + ' ' + L;
  }

  /* ---- cards ---- */
  var HIDE = 'inset(100% 0% 0% 0% round 24px)', SHOW = 'inset(0% 0% 0% 0% round 24px)';
  var active = -1, awake = false;
  function setActive(n) {
    if (n === active) return;
    var prev = active;
    active = n;
    marks.forEach(function (m, j) { m.classList.toggle('is-here', j === n); });
    if (prev > -1) {
      var img = imgs[prev];
      gsap.to(stops[prev], { clipPath: HIDE, y: 16, duration: 0.7, ease: 'ev', overwrite: true, onComplete: function () { if (img) gsap.set(img, { scale: 1.08 }); } });
    }
    if (n > -1) {
      gsap.to(stops[n], { clipPath: SHOW, y: 0, duration: 1, ease: 'ev', overwrite: true });
      if (imgs[n]) gsap.to(imgs[n], { scale: 1, duration: 1.3, ease: 'ev', overwrite: true });
    }
  }

  /* ---- one frame of the day ---- */
  var lastNight = null, lastP = -1, jumpRaf = 0;
  function render(p) {
    var u = uAt(p);
    // big jumps (anchor links, scrollIntoView) switch colours at once, no fade
    if (lastP > -1 && Math.abs(p - lastP) > 0.12) {
      band.classList.add('is-jump');
      cancelAnimationFrame(jumpRaf);
      jumpRaf = requestAnimationFrame(function () { jumpRaf = requestAnimationFrame(function () { band.classList.remove('is-jump'); }); });
    }
    lastP = p;
    var a = Math.PI * u;
    var x = W / 2 - (W / 2) * Math.cos(a), y = H - H * Math.sin(a);
    dot.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    trail.style.strokeDashoffset = (L * (1 - u)).toFixed(1);
    var lab = sky(u), col = toCss(lab);
    band.style.backgroundColor = col;
    band.style.setProperty('--sun-bg', col);
    var night = lab[0] < 0.62;
    if (night !== lastNight) { band.classList.toggle('on-reef', night); lastNight = night; }
    var n = 0;
    for (var j = 0; j < N; j++) { var at = u >= U[j] - 0.015; marks[j].classList.toggle('is-passed', at); if (at) n = j; }
    if (awake) setActive(n);
  }

  var mm = gsap.matchMedia();
  mm.add('(min-height: 600px)', function () {
    root.classList.add('is-live');
    gsap.set(stops, { clipPath: HIDE, y: 24 });
    gsap.set(imgs, { scale: 1.08 });
    active = -1; awake = false; lastNight = null;
    measure();

    var pin = ST.create({
      trigger: root,
      start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * (W >= 600 ? 1.8 : 1.6)); },
      pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      onRefreshInit: function () { measure(); },
      onRefresh: function (self) { measure(); render(self.progress); },
      onUpdate: function (self) { render(self.progress); }
    });
    // the first card rises as the band arrives; all sink if you scroll back above it
    ST.create({
      trigger: root, start: 'top 60%', end: 'max',
      onEnter: function () { awake = true; render(pin.progress); },
      onEnterBack: function () { awake = true; render(pin.progress); },
      onLeaveBack: function () { awake = false; setActive(-1); }
    });
    // the faint guide draws itself once when the band comes into view
    guide.setAttribute('pathLength', '1');
    gsap.fromTo(guide, { strokeDasharray: '1 1', strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 1.6, ease: 'ev', scrollTrigger: { trigger: root, start: 'top 85%', once: true } });

    render(pin.progress);
    var onResize = function () { measure(); render(pin.progress); };
    var ro = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(dome);

    return function () {
      if (ro) ro.disconnect();
      root.classList.remove('is-live');
      band.classList.remove('on-reef');
      band.style.backgroundColor = '';
      band.style.removeProperty('--sun-bg');
      trail.style.strokeDasharray = ''; trail.style.strokeDashoffset = '';
      dot.style.transform = '';
      svg.setAttribute('viewBox', '0 0 200 100');
      guide.setAttribute('d', 'M0 100 A100 100 0 0 1 200 100');
      trail.setAttribute('d', 'M0 100 A100 100 0 0 1 200 100');
      horizon.setAttribute('d', 'M-6 100 H206');
      guide.removeAttribute('pathLength');
      marks.forEach(function (m) { m.classList.remove('is-passed', 'is-here'); });
      active = -1; awake = false; lastP = -1;
      band.classList.remove('is-jump');
    };
  });
});

/* ===== 05-postcards.js ===== */
/* 05 · Five things to do (#postcards). HOME-C.
   Always: cards and pill tabs open one shared sheet (EV.dialog) filled from
   the matching <template>. Arrow keys on the tabs pick a card (lift it, and
   scroll the row to it below 1100px); click, Enter or Space opens the sheet.
   Motion, from 1100px: the row starts as a rotated stack in the middle and
   is dealt out by scroll (scrubbed). Reduced motion: dealt from the start. */
EV.ready(function () {
  'use strict';
  var root = document.getElementById('postcards');
  if (!root) return;
  var deck = root.querySelector('[data-pc-deck]');
  var items = Array.prototype.slice.call(root.querySelectorAll('.pc__item'));
  var cards = items.map(function (li) { return li.querySelector('.pc__card'); });
  var ids = cards.map(function (c) { return c.getAttribute('data-pc'); });
  var list = root.querySelector('.pc__tabs');
  var sheet = document.getElementById('pc-sheet');
  var body = sheet && sheet.querySelector('[data-pc-body]');
  if (!deck || !sheet || !body) return;

  // a fixed sheet must not sit inside anything transformed or pinned
  (document.getElementById('main') || document.body).appendChild(sheet);

  var tabs = list && EV.tabs ? EV.tabs(list, { panels: false }) : null;

  function pick(i, scroll) {
    items.forEach(function (li, k) { li.classList.toggle('is-picked', k === i); });
    if (!scroll || deck.scrollWidth <= deck.clientWidth + 2) return;
    var pad = parseFloat(getComputedStyle(deck).scrollPaddingLeft) || 0;
    deck.scrollTo({ left: items[i].offsetLeft - pad, behavior: EV.motion ? 'smooth' : 'auto' });
  }

  function open(id, opener) {
    var tpl = root.querySelector('template[data-pc-tpl="' + id + '"]');
    if (!tpl) return;
    body.textContent = '';
    body.appendChild(tpl.content.cloneNode(true));
    EV.dialog(sheet, { opener: opener, labelledby: 'pc-sheet-title' });
  }

  cards.forEach(function (card, i) {
    card.addEventListener('click', function () {
      if (tabs) tabs.select(i);
      open(ids[i], card);
    });
  });
  if (list) {
    list.addEventListener('click', function (e) {
      var t = e.target.closest('[role="tab"]');
      if (t && list.contains(t)) open(t.getAttribute('data-pc'), t);
    });
    list.addEventListener('ev:tab', function (e) {
      var i = ids.indexOf(e.detail && e.detail.tab ? e.detail.tab.getAttribute('data-pc') : '');
      if (i > -1) pick(i, true);
    });
  }
  items.forEach(function (li) {
    li.addEventListener('pointerleave', function () { li.classList.remove('is-picked'); });
  });

  if (!EV.motion || !EV.gsap || !EV.ScrollTrigger) return;
  var gsap = EV.gsap;

  // where each card sits in the stack: a little rotated, alternating 2-4 degrees
  var STACK_ROT = [-2, 3, -4, 2.5, -3.5];
  var STACK_Y = [0, -6, 4, -3, 6];
  var REST = [-2, 1.5, -1, 2, -1.5]; // matches --rot in the css (applied on the card)
  var REST_Y = [0, 18, -6, 12, 2];

  gsap.matchMedia().add('(min-width: 1100px)', function () {
    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: deck,
        start: 'top 88%',
        end: 'center 52%',
        scrub: 0.8,
        invalidateOnRefresh: true
      }
    });
    tl.from(items, {
      x: function (i) {
        var li = items[i];
        return deck.clientWidth / 2 - (li.offsetLeft + li.offsetWidth / 2);
      },
      y: function (i) { return STACK_Y[i] - REST_Y[i]; },
      rotation: function (i) { return STACK_ROT[i] - REST[i]; },
      stagger: 0.14,
      duration: 1
    });
    return function () { gsap.set(items, { clearProps: 'transform' }); };
  });
});

/* ===== 06-arches.js ===== */
/* 06 · Something to celebrate? (#celebrate). HOME-C.
   Nothing to wire: the arch photos use the shared [data-reveal] rounded mask
   (main.js), which is a no-op in reduced motion. Enquire pills are plain links
   to plan.html?subject=<name>#contact. */
EV.ready(function () {
  'use strict';
  var root = document.getElementById('celebrate');
  if (!root) return;
});

/* ===== 07-since.js ===== */
// 07 · Kept for 47 years (#since)
// The reel itself is CSS. Here: the Pause / Play button, pausing while off
// screen, and (motion only) a quiet stagger as the chips arrive.
EV.ready(() => {
  const root = document.getElementById('since');
  if (!root) return;
  const reviews = root.querySelector('[data-since-reviews]');
  const btn = root.querySelector('[data-since-pause]');

  if (btn && reviews) {
    const set = (paused) => {
      reviews.classList.toggle('is-paused', paused);
      btn.textContent = paused ? 'Play' : 'Pause';
      btn.setAttribute('aria-label', paused ? 'Play guest reviews' : 'Pause guest reviews');
    };
    set(false);
    btn.addEventListener('click', () => set(!reviews.classList.contains('is-paused')));
  }

  if (reviews && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      reviews.classList.toggle('is-offscreen', !e.isIntersecting);
    }, { rootMargin: '120px 0px' }).observe(reviews);
  }

  if (!EV.motion) return;
  const { gsap } = EV;
  const head = root.querySelectorAll('.since__year, .since__kept, .since__line');
  const awards = root.querySelectorAll('.since__award');
  gsap.from(head, {
    opacity: 0, y: 14, duration: 1.1, stagger: 0.12,
    scrollTrigger: { trigger: root.querySelector('.since__head'), start: 'top 82%', once: true }
  });
  gsap.from(awards, {
    opacity: 0, y: 8, duration: 0.9, stagger: 0.05,
    scrollTrigger: { trigger: root.querySelector('.since__awards'), start: 'top 88%', once: true }
  });
});

/* ===== 08-route.js ===== */
// 08 · Twenty minutes from Velana (#route)
// Scroll draws the dotted route (stroke-dashoffset on the mask path) and moves
// the boat along it with getPointAtLength. The markup's resting state is the
// finished one (route drawn, boat docked at the island), so reduced motion
// and no-JS need nothing.
EV.ready(() => {
  const root = document.getElementById('route');
  if (!root) return;
  const card = root.querySelector('[data-route-map]');
  const route = root.querySelector('#map-route');
  const mask = root.querySelector('#map-route-mask-path');
  const boat = root.querySelector('#map-boat');
  if (!card || !route || !mask || !boat || !route.getTotalLength) return;

  const len = route.getTotalLength();
  const maskLen = mask.getTotalLength();
  const DOCK = 24; // the boat stops just outside the island's ring
  const travel = len - DOCK;

  const place = (p) => {
    const at = Math.max(0.5, Math.min(travel, p * travel));
    const a = route.getPointAtLength(at);
    const b = route.getPointAtLength(Math.max(0, at - 1));
    const angle = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI;
    boat.setAttribute('transform', `translate(${a.x.toFixed(2)} ${a.y.toFixed(2)}) rotate(${angle.toFixed(2)})`);
  };
  const draw = (p) => {
    mask.style.strokeDashoffset = String(maskLen * (1 - p));
    place(p);
    card.classList.toggle('is-arrived', p > 0.985);
  };

  if (!EV.motion) { card.classList.add('is-arrived'); return; }

  const { gsap } = EV;
  mask.style.strokeDasharray = `${maskLen} ${maskLen + 40}`;
  const state = { p: 0 };
  draw(0);
  gsap.to(state, {
    p: 1, ease: 'none',
    onUpdate: () => draw(state.p),
    scrollTrigger: {
      trigger: card,
      start: 'top 78%',
      end: () => (window.innerWidth < 700 ? 'bottom 62%' : 'bottom 68%'),
      scrub: 0.8,
      invalidateOnRefresh: true
    }
  });
});

/* ===== 09-closing.js ===== */
// 09 · Closing (#closing)
// Motion only: the caustic light layer drifts a little as the card passes.
// The porthole photo uses the shared [data-reveal] rounded-mask reveal.
EV.ready(() => {
  const root = document.getElementById('closing');
  if (!root || !EV.motion) return;
  const { gsap } = EV;
  const band = root.querySelector('.closing__band');
  const water = root.querySelector('.closing__water');
  if (!band || !water) return;
  gsap.fromTo(water, { yPercent: -3, scale: 1.04 }, {
    yPercent: 3, scale: 1, ease: 'none',
    scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: 1 }
  });
});
