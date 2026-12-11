/* ==========================================================================
   Embudu Village (concept) · stay.js · v2
   stay.html only. Runs after main.js (EV.ready). main.js already wires the
   sub-nav ([data-subnav]), the galleries ([data-slider]), the lightbox
   (a[data-lightbox]), reveals ([data-reveal]) and parallax ([data-parallax]).
   This file only adds:
   - Galleries that fit without scrolling (the Water Villa's two photos on
     wide screens) get .is-static, which hides their arrows and progress line.
   - The floor-window marker's pulse only runs while it is on screen.
   The page is complete and readable without JS.
   ========================================================================== */
(function () {
  'use strict';

  var w = window, d = document;
  if (!w.EV || typeof w.EV.ready !== 'function') return;

  w.EV.ready(function (EV) {
    var slice = function (list) { return Array.prototype.slice.call(list || []); };

    /* ---- galleries: static when every photo already fits --------------- */
    slice(d.querySelectorAll('[data-stay-slider]')).forEach(function (root) {
      var track = root.querySelector('[data-slider-track]');
      if (!track) return;
      var check = function () {
        var fits = track.scrollWidth <= track.clientWidth + 2;
        root.classList.toggle('is-static', fits);
        if (fits && track.scrollLeft) track.scrollLeft = 0;
        var s = root._evSlider;
        if (s && typeof s.update === 'function') s.update();
      };
      if ('ResizeObserver' in w) new ResizeObserver(check).observe(track);
      else w.addEventListener('resize', check);
      check();
    });

    /* ---- floor-window marker: pulse only while visible ------------------- */
    var mark = d.querySelector('.stay-window__mark');
    if (mark && EV.motion && 'IntersectionObserver' in w) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { mark.classList.toggle('is-paused', !en.isIntersecting); });
      }).observe(mark.parentElement);
    }
  });
})();
