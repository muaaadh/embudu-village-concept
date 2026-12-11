/* ==========================================================================
   Embudu Village (concept) · island.js · v2
   island.html only. Everything structural is handled by main.js hooks in the
   markup: [data-reveal], [data-parallax], [data-subnav], a[data-lightbox].
   This file only adds depth: the small inset photos ([data-isl-drift]) drift
   gently against the scroll, so the two frames read as layered. Motion only;
   reduced motion and no-JS show the same layout, still.
   ========================================================================== */
(function () {
  'use strict';
  var EV = window.EV;
  if (!EV || typeof EV.ready !== 'function') return;

  EV.ready(function () {
    if (document.body.getAttribute('data-page') !== 'island') return;
    if (!EV.motion || !EV.gsap || !EV.ScrollTrigger) return;

    var gsap = EV.gsap;
    var drifters = Array.prototype.slice.call(document.querySelectorAll('[data-isl-drift]'));
    if (!drifters.length) return;

    gsap.matchMedia().add('(min-width: 700px)', function () {
      drifters.forEach(function (el) {
        var amt = Math.min(16, Math.abs(parseFloat(el.getAttribute('data-isl-drift'))) || 10);
        var trigger = el.closest('.isl-chapter__media') || el.parentElement;
        gsap.fromTo(el, { yPercent: amt }, {
          yPercent: -amt,
          ease: 'none',
          scrollTrigger: { trigger: trigger, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true }
        });
      });
    });
  });
})();
