/* Embudu Village concept, Dheemi Studio. No network calls, no storage, no tracking. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var RM = reduce.matches;
  if (RM) doc.classList.add("rm");

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function vh() { return window.innerHeight || doc.clientHeight; }
  function topOffset() {
    var cs = getComputedStyle(doc);
    return (parseFloat(cs.getPropertyValue("--ribbon-h")) || 30) + (parseFloat(cs.getPropertyValue("--header-h")) || 64);
  }
  function mix(a, b, t) {
    var pa = [parseInt(a.substr(1, 2), 16), parseInt(a.substr(3, 2), 16), parseInt(a.substr(5, 2), 16)];
    var pb = [parseInt(b.substr(1, 2), 16), parseInt(b.substr(3, 2), 16), parseInt(b.substr(5, 2), 16)];
    return "rgb(" + pa.map(function (v, i) { return Math.round(v + (pb[i] - v) * t); }).join(",") + ")";
  }
  function ramp(stops, p) {
    var n = stops.length - 1, x = clamp(p, 0, 1) * n, i = Math.min(n - 1, Math.floor(x));
    return mix(stops[i], stops[i + 1], x - i);
  }

  /* Menu */
  var menu = $("#menu"), menuBtn = $(".site-header .menu-btn"), lastFocus = null;
  function openMenu() {
    lastFocus = document.activeElement;
    menu.hidden = false; menuBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    var first = $("a", menu); if (first) first.focus();
  }
  function closeMenu() {
    menu.hidden = true; menuBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  if (menu && menuBtn) {
    menuBtn.addEventListener("click", function () { menu.hidden ? openMenu() : closeMenu(); });
    $(".menu-close", menu).addEventListener("click", closeMenu);
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) { lastFocus = null; closeMenu(); } });
    document.addEventListener("keydown", function (e) {
      if (menu.hidden) return;
      if (e.key === "Escape") closeMenu();
      if (e.key === "Tab") {
        var f = $$("a, button", menu), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
  }

  /* Header hides on scroll down, returns on scroll up */
  var header = $("#header"), lastY = window.scrollY;
  function headerTick() {
    var y = window.scrollY;
    if (!header) return;
    if (y > lastY + 6 && y > 300 && menu && menu.hidden && !header.contains(document.activeElement)) header.classList.add("is-hidden");
    else if (y < lastY - 6 || y < 300) header.classList.remove("is-hidden");
    lastY = y;
  }

  /* Reveals */
  var revealEls = $$("[data-reveal], [data-mask], [data-stagger]");
  if ("IntersectionObserver" in window && !RM) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* Hero parallax */
  var heroImg = $("[data-parallax]");

  /* Waterline: two rooms split by a moving wave */
  var wl = $("[data-waterline]"), wlBottom, wlPath;
  if (wl) { wlBottom = $(".wl-bottom", wl); wlPath = $(".wl-line path", wl); }
  function wave(level, phase) {
    var pts = [], line = [], x, y, amp = 2.2;
    for (x = 0; x <= 100; x += 2.5) {
      y = level + Math.sin(x / 100 * Math.PI * 4 + phase) * amp + Math.sin(x / 100 * Math.PI * 9 + phase * 1.7) * amp * 0.35;
      pts.push(x + "% " + y.toFixed(2) + "%");
      line.push((x === 0 ? "M" : "L") + x + " " + y.toFixed(2));
    }
    wlBottom.style.clipPath = "polygon(" + pts.join(",") + ",100% 100%,0% 100%)";
    wlPath.setAttribute("d", line.join(" "));
  }
  function wlTick() {
    if (!wl) return;
    var r = wl.getBoundingClientRect(), stageH = vh() - topOffset();
    var p = clamp((topOffset() - r.top) / Math.max(1, r.height - stageH), 0, 1);
    wave(76 - p * 52, p * Math.PI * 5);
  }
  if (wl && RM) wave(52, 0);

  /* Swim-out: pinned horizontal scroll across the house reef */
  var swim = $("[data-swim]"), swimTrack, swimStage, swimHead, swimPanels, swimOut, swimLen = 0;
  var swimColours = ["#ecdfc8", "#cfe8e1", "#2f7f80", "#0f3440"];
  function swimLayout() {
    if (!swim) return;
    swim.style.height = "";
    var w = window.innerWidth;
    swimLen = Math.max(0, swimTrack.scrollWidth - w);
    swim.style.height = (swimHead.offsetHeight + (vh() - topOffset()) + swimLen) + "px";
  }
  function swimTick() {
    if (!swim || RM) return;
    var r = swim.getBoundingClientRect();
    var start = r.top + swimHead.offsetHeight - topOffset();
    var p = swimLen ? clamp(-start / swimLen, 0, 1) : 0;
    swimTrack.style.transform = "translate3d(" + (-p * swimLen).toFixed(1) + "px,0,0)";
    swimStage.style.setProperty("--swim-bg", ramp(swimColours, p));
    swimStage.style.setProperty("--swim-fg", p > 0.66 ? "#f7f0e4" : "#22292b");
    swimStage.style.setProperty("--swim-p", (p * 100).toFixed(1) + "%");
    var idx = Math.round(p * (swimPanels.length - 1));
    var read = swimPanels[idx].getAttribute("data-read");
    if (swimOut.textContent !== read) swimOut.textContent = read;
  }
  if (swim) {
    swimTrack = $(".swim-track", swim); swimStage = $(".swim-stage", swim); swimHead = $(".swim-head", swim);
    swimPanels = $$(".swim-panel", swim); swimOut = $(".swim-gauge output", swim);
    if (!RM) { swim.classList.add("pin"); swimLayout(); }
    /* Anchor links to a panel jump to its point in the pinned scroll */
    $$('a[href$="#snorkelling"], a[href$="#diving"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (RM || !swim.classList.contains("pin") || a.pathname.replace(/index\.html$/, "") !== location.pathname.replace(/index\.html$/, "")) return;
        e.preventDefault();
        var h = a.hash; setTimeout(function () { swimJump(h); }, 0);
        if (history.replaceState) history.replaceState(null, "", a.hash);
      });
    });
  }

  function swimJump(hash) {
    var target = hash === "#diving" ? 1 : 0;
    window.scrollTo(0, swim.getBoundingClientRect().top + window.scrollY + swimHead.offsetHeight - topOffset() + target * swimLen + (target ? 0 : 2));
  }
  if (swim && !RM && (location.hash === "#diving" || location.hash === "#snorkelling")) {
    window.addEventListener("load", function () { setTimeout(function () { swimLayout(); swimJump(location.hash); }, 60); });
  }

  /* Barefoot trail: a day, drawn as a path of steps */
  var trail = $("[data-trail-body]"), trailPath, trailList;
  var dayColours = ["#f4e6d2", "#f7f0e4", "#f5e8cf", "#efc9a6"];
  if (trail) { trailPath = $(".walked", trail); trailList = $(".trail-list", trail); }
  function trailTick() {
    if (!trail || RM) return;
    var r = trailList.getBoundingClientRect();
    var p = clamp((vh() * 0.65 - r.top) / r.height, 0, 1);
    trailPath.style.strokeDashoffset = (1 - p).toFixed(4);
    /* Day tones until sunset, then a short fall into night so text never sits on a mid tone for long */
    var bg = p < 0.86 ? ramp(dayColours.slice(0, 4), p / 0.86) : mix("#efc9a6", "#1c2533", clamp((p - 0.86) / 0.06, 0, 1));
    trail.style.setProperty("--trail-bg", bg);
    trail.classList.toggle("night", p > 0.89);
  }
  if (trail && RM) trailPath.style.strokeDashoffset = "0";

  /* Frame loop driven by scroll */
  var ticking = false;
  function frame() {
    ticking = false;
    headerTick();
    if (RM) return;
    if (heroImg) {
      var y = window.scrollY;
      if (y < vh() * 1.2) heroImg.style.transform = "translate3d(0," + (y * 0.18).toFixed(1) + "px,0) scale(" + (1 + y * 0.00008).toFixed(4) + ")";
    }
    wlTick(); swimTick(); trailTick();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { if (!RM) swimLayout(); onScroll(); });
  window.addEventListener("load", function () { if (!RM) swimLayout(); onScroll(); });
  frame();

  /* Demo forms: nothing leaves the page */
  $$("[data-demo-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = $(".form-msg", form), bad = null;
      $$("[required]", form).forEach(function (f) {
        var ok = f.type === "checkbox" ? f.checked : f.value.trim() !== "" && (f.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
        f.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !bad) bad = f;
      });
      if (bad) { msg.textContent = "Please complete the required fields."; msg.classList.add("err"); bad.focus(); return; }
      msg.classList.remove("err");
      var name = form.querySelector("[name=name]");
      msg.textContent = (name ? "Thank you, " + name.value.trim().split(" ")[0] + ". " : "Thank you. ") + "This is a demo, so nothing was sent.";
      form.reset();
    });
  });
  $$("[data-subject]").forEach(function (a) {
    a.addEventListener("click", function () { var s = $("#c-subject"); if (s) s.value = a.getAttribute("data-subject") + " enquiry"; });
  });

  /* Gallery lightbox */
  var lb = $("#lightbox");
  if (lb && lb.showModal) {
    var items = $$("[data-lb]"), cur = 0, lbImg = $("#lb-img"), opener = null;
    function show(i) {
      cur = (i + items.length) % items.length;
      lbImg.src = items[cur].getAttribute("data-lb");
      lbImg.alt = $("img", items[cur]).alt;
    }
    items.forEach(function (b, i) { b.addEventListener("click", function () { opener = b; show(i); lb.showModal(); }); });
    $("[data-lb-close]", lb).addEventListener("click", function () { lb.close(); });
    $("[data-lb-prev]", lb).addEventListener("click", function () { show(cur - 1); });
    $("[data-lb-next]", lb).addEventListener("click", function () { show(cur + 1); });
    lb.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") show(cur - 1); if (e.key === "ArrowRight") show(cur + 1); });
    lb.addEventListener("close", function () { if (opener) opener.focus(); });
  }

  /* Booking demo: a speedboat ticket from Velana to Embudu */
  var bk = $("[data-booking]");
  if (bk) booking(bk);

  function booking(root) {
    var ROOMS = {
      bungalow: { name: "Superior Beach Bungalow", size: "42 sqm", rate: 200 },
      villa: { name: "Water Villa", size: "47 sqm", rate: 300 }
    };
    var LABELS = ["Dates", "Stay", "Guests", "Details", "Done"];
    var NEXT = ["Next: choose a stay", "Next: guests", "Next: your details", "Confirm (demo)", ""];
    var S = { step: 0, reached: 0, ci: null, co: null, room: null, adults: 2, children: 0 };
    var form = $("#book-form"), panels = $$(".step-panel", root), stepBtns = $$("[data-goto]", root);
    var back = $("#b-back"), next = $("#b-next"), err = $("#step-err"), live = $("#step-live"), sum = $("#tk-sum");
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var minDay = new Date(today); minDay.setDate(minDay.getDate() + 1);
    var view = new Date(minDay.getFullYear(), minDay.getMonth(), 1);
    var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    var qp = (location.search.match(/room=(bungalow|villa)/) || [])[1];
    if (qp) { S.room = qp; var r0 = form.querySelector('input[name=room][value="' + qp + '"]'); if (r0) r0.checked = true; }

    function fmt(d) { return d ? d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3) + " " + d.getFullYear() : "-"; }
    function nights() { return S.ci && S.co ? Math.round((S.co - S.ci) / 864e5) : 0; }
    function money(n) { return "US$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 }); }
    function transfer() {
      var t = (form.querySelector("input[name=transfer]:checked") || {}).value || "shared";
      var newFare = !S.ci || S.ci >= new Date(2026, 10, 1);
      if (t === "private") return { label: "Private speedboat, return", cost: Math.max(2, S.adults + S.children) * 500 };
      var a = newFare ? 98 : 95, c = newFare ? 49 : 47.5;
      return { label: "Shared speedboat, return", cost: S.adults * a + S.children * c };
    }
    function total() { return (S.room ? ROOMS[S.room].rate * nights() : 0) + transfer().cost; }

    /* Calendar */
    var cal = $("#cal");
    function monthGrid(m) {
      var y = m.getFullYear(), mo = m.getMonth(), first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate();
      var lead = (first.getDay() + 6) % 7, h = '<div class="cal-month"><h4>' + MONTHS[mo] + " " + y + '</h4><div class="cal-grid" role="group" aria-label="' + MONTHS[mo] + " " + y + '">';
      ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].forEach(function (d) { h += '<span class="dow" aria-hidden="true">' + d + "</span>"; });
      for (var i = 0; i < lead; i++) h += "<span></span>";
      for (var d = 1; d <= days; d++) {
        var dt = new Date(y, mo, d), t = dt.getTime(), cls = [];
        if (S.ci && t === S.ci.getTime()) cls.push("start");
        if (S.co && t === S.co.getTime()) cls.push("end");
        if (S.ci && S.co && t > S.ci.getTime() && t < S.co.getTime()) cls.push("in-range");
        var sel = cls.length > 0;
        h += '<button type="button" data-day="' + t + '" class="' + cls.join(" ") + '"' + (dt < minDay ? " disabled" : "") +
          ' aria-pressed="' + sel + '" aria-label="' + d + " " + MONTHS[mo] + " " + y + '">' + d + "</button>";
      }
      return h + "</div></div>";
    }
    function renderCal(focusT) {
      var m2 = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      var atMin = view.getFullYear() === minDay.getFullYear() && view.getMonth() === minDay.getMonth();
      cal.innerHTML = '<div class="cal-nav"><button type="button" data-cal="-1" aria-label="Earlier months"' + (atMin ? " disabled" : "") + '>&lsaquo;</button><span class="small" style="margin:0">Two months shown</span><button type="button" data-cal="1" aria-label="Later months">&rsaquo;</button></div>' + monthGrid(view) + monthGrid(m2);
      $("#r-in").textContent = fmt(S.ci); $("#r-out").textContent = fmt(S.co); $("#r-nights").textContent = nights();
      if (focusT) { var b = cal.querySelector('[data-day="' + focusT + '"]'); if (b) b.focus(); }
    }
    cal.addEventListener("click", function (e) {
      var nav = e.target.closest("[data-cal]");
      if (nav) { view = new Date(view.getFullYear(), view.getMonth() + Number(nav.getAttribute("data-cal")), 1); renderCal(); var nb = cal.querySelector('[data-cal="' + nav.getAttribute("data-cal") + '"]'); if (nb && !nb.disabled) nb.focus(); return; }
      var b = e.target.closest("[data-day]"); if (!b || b.disabled) return;
      var d = new Date(Number(b.getAttribute("data-day")));
      if (!S.ci || S.co || d <= S.ci) { S.ci = d; S.co = null; } else { S.co = d; }
      err.textContent = "";
      renderCal(b.getAttribute("data-day")); update();
    });
    cal.addEventListener("keydown", function (e) {
      var b = e.target.closest("[data-day]"); if (!b) return;
      var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step) return;
      e.preventDefault();
      var d = new Date(Number(b.getAttribute("data-day"))); d.setDate(d.getDate() + step);
      if (d < minDay) return;
      var last = new Date(view.getFullYear(), view.getMonth() + 2, 0);
      if (d > last) view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      if (d < view) view = new Date(d.getFullYear(), d.getMonth(), 1);
      renderCal(d.getTime());
    });

    /* Guests */
    function renderGuests() {
      $("#o-adults").textContent = S.adults; $("#o-children").textContent = S.children;
      form.querySelector('[data-dec="adults"]').disabled = S.adults <= 1;
      form.querySelector('[data-inc="adults"]').disabled = S.adults + S.children >= 3;
      form.querySelector('[data-dec="children"]').disabled = S.children <= 0;
      form.querySelector('[data-inc="children"]').disabled = S.children >= 1 || S.adults + S.children >= 3;
      var t = transfer();
      $("#transfer-note").textContent = t.label + ": " + money(t.cost) + (t.label.indexOf("Private") === 0 ? " (US$500 per person, minimum two)" : " (US$98 per adult, US$49 per child)") + ". Resort's published fare.";
    }
    form.addEventListener("click", function (e) {
      var inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
      if (inc) { S[inc.getAttribute("data-inc")]++; renderGuests(); update(); }
      if (dec) { S[dec.getAttribute("data-dec")]--; renderGuests(); update(); }
    });
    form.addEventListener("change", function (e) {
      if (e.target.name === "room") { S.room = e.target.value; err.textContent = ""; }
      renderGuests(); update();
    });

    function validate(i) {
      if (i === 0 && !(S.ci && S.co)) return "Pick an arrival and a departure date.";
      if (i === 1 && !S.room) return "Choose the bungalow or the villa.";
      if (i === 3) {
        var f = [["b-title", "a title"], ["b-name", "your full name"], ["b-email", "an email address"]];
        for (var k = 0; k < f.length; k++) {
          var el = $("#" + f[k][0]), v = el.value.trim();
          var ok = v !== "" && (el.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
          el.setAttribute("aria-invalid", ok ? "false" : "true");
          if (!ok) { el.focus(); return "Please add " + f[k][1] + "."; }
        }
      }
      return "";
    }

    function code() {
      var c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
      for (var i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)];
      return "DEMO-" + s;
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
    function confirmView() {
      var r = ROOMS[S.room], t = transfer(), n = nights();
      var extras = $$("input[name=extra]:checked", form).map(function (x) { return x.value; });
      var cel = $("#b-cel").value;
      var guests = S.adults + (S.adults > 1 ? " adults" : " adult") + (S.children ? ", 1 child" : "");
      var rows = [
        ["Guest", $("#b-title").value + " " + $("#b-name").value.trim()],
        ["Dates", fmt(S.ci) + " to " + fmt(S.co) + ", " + n + (n > 1 ? " nights" : " night")],
        ["Stay", r.name + ", " + r.size],
        ["Guests", guests],
        ["Room", money(r.rate) + " x " + n + " (sample rate) = " + money(r.rate * n)],
        ["Transfer", t.label + ", " + money(t.cost)],
        ["Extras", extras.length ? extras.join(", ") : "None"],
        ["Celebration", cel || "None"],
        ["Sample total", money(total())]
      ];
      $("#cf-list").innerHTML = rows.map(function (x) { return "<dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + "</dd>"; }).join("");
      $("#cf-code").textContent = code();
    }

    function go(i, quiet) {
      S.step = i; S.reached = Math.max(S.reached, i);
      panels.forEach(function (p, k) {
        var on = k === i; p.hidden = !on;
        p.classList.remove("enter"); if (on && !RM) { void p.offsetWidth; p.classList.add("enter"); }
      });
      stepBtns.forEach(function (b, k) {
        if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        var can = k < i && i < 4;
        b.classList.toggle("done", can); b.disabled = !can;
      });
      root.style.setProperty("--boat", (i / 4 * 100) + "%");
      back.textContent = i === 4 ? "Start again" : "Back";
      back.disabled = i === 0;
      next.textContent = i === 4 ? "Back to the island" : NEXT[i];
      err.textContent = "";
      if (i === 4) confirmView();
      if (!quiet) { live.textContent = "Step " + (i + 1) + " of 5: " + LABELS[i]; panels[i].focus({ preventScroll: true }); }
      update();
    }
    function update() {
      var parts = [];
      parts.push("<span>Dates <b>" + (S.ci && S.co ? fmt(S.ci) + " to " + fmt(S.co) : "not set") + "</b></span>");
      parts.push("<span>Stay <b>" + (S.room ? ROOMS[S.room].name : "not chosen") + "</b></span>");
      parts.push("<span>Guests <b>" + (S.adults + S.children) + "</b></span>");
      if (S.room && nights()) parts.push("<span>Sample total <b>" + money(total()) + "</b></span>");
      sum.innerHTML = parts.join("");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (S.step === 4) { location.href = "index.html"; return; }
      var m = validate(S.step);
      if (m) { err.textContent = m; return; }
      go(S.step + 1);
    });
    back.addEventListener("click", function () {
      if (S.step === 4) { form.reset(); S = { step: 0, reached: 0, ci: null, co: null, room: null, adults: 2, children: 0 }; renderCal(); renderGuests(); go(0); return; }
      if (S.step > 0) go(S.step - 1);
    });
    stepBtns.forEach(function (b) { b.addEventListener("click", function () { var k = Number(b.getAttribute("data-goto")); if (k < S.step && S.step < 4) go(k); }); });

    renderCal(); renderGuests();
    go(0, true);
  }
})();
