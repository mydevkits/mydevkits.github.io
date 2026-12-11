/* cinema.js: the moving layer for the cinema pages. Reveals, the hero stage settling into place, the sticky phone
   switching screens as the story scrolls, the nav going light over light sections, and the lead form's thank-you.
   The page is complete without it. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // reveals
  var rv = document.querySelectorAll(".rv");
  if (reduce || !("IntersectionObserver" in window)) {
    rv.forEach(function (e) { e.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rv.forEach(function (e, i) { e.style.transitionDelay = Math.min(i % 6, 4) * 60 + "ms"; io.observe(e); });
  }

  // the reel of sample sites: drifts left on its own; the arrows step it by one card. With reduced motion (or on a
  // touch screen) it becomes a hand-scrolled row instead of a frozen strip.
  var track = document.querySelector(".reel .track");
  if (track) {
    var wrap = track.parentElement, prev = wrap.querySelector(".rarrow.prev"), next = wrap.querySelector(".rarrow.next");
    var manual = reduce || (window.matchMedia && window.matchMedia("(hover: none)").matches);
    var step = function () { var c = track.querySelector(".card"); return c ? c.getBoundingClientRect().width + 22 : 540; };
    if (manual) {
      track.classList.add("manual");
      // start on the second copy so there's always something to the left; keep it there as the loop repeats
      var half = function () { return track.scrollWidth / 2; };
      track.scrollLeft = 0;
      track.addEventListener("scroll", function () {
        if (track.scrollLeft >= half() - 2) track.scrollLeft -= half();
        else if (track.scrollLeft <= 0 && half() > 0) track.scrollLeft += half();
      }, { passive: true });
      var go = function (dir) { track.scrollBy({ left: dir * step(), behavior: "smooth" }); };
      if (prev) prev.onclick = function () { go(-1); };
      if (next) next.onclick = function () { go(1); };
      // drag with the mouse too
      var down = false, sx = 0, sl = 0;
      track.addEventListener("mousedown", function (e) { down = true; sx = e.pageX; sl = track.scrollLeft; track.classList.add("dragging"); });
      window.addEventListener("mouseup", function () { down = false; track.classList.remove("dragging"); });
      track.addEventListener("mousemove", function (e) { if (!down) return; e.preventDefault(); track.scrollLeft = sl - (e.pageX - sx); });
      track.addEventListener("click", function (e) { if (Math.abs(track.scrollLeft - sl) > 6) e.preventDefault(); }, true);
    } else {
      // arrows on the animated reel: pause the loop and shift by one card, then let it drift again
      var offset = 0, timer = null;
      var nudge = function (dir) {
        track.style.animationPlayState = "paused";
        var m = getComputedStyle(track).transform, x = 0;
        if (m && m !== "none") { var parts = m.match(/matrix\(([^)]+)\)/); if (parts) x = parseFloat(parts[1].split(",")[4]) || 0; }
        offset = x - dir * step();
        var half = track.scrollWidth / 2;
        if (offset < -half) offset += half; if (offset > 0) offset -= half;
        track.style.transition = "transform .45s ease"; track.style.animation = "none"; track.style.transform = "translateX(" + offset + "px)";
        clearTimeout(timer);
        timer = setTimeout(function () {
          // hand back to the loop from where we are: restart the animation with a negative delay matching this offset
          track.style.transition = ""; track.style.transform = "";
          var dur = 60, frac = Math.min(1, Math.max(0, -offset / half));
          track.style.animation = "reel " + dur + "s linear infinite"; track.style.animationDelay = (-frac * dur) + "s"; track.style.animationPlayState = "";
        }, 2600);
      };
      if (prev) prev.onclick = function () { nudge(-1); };
      if (next) next.onclick = function () { nudge(1); };
    }
  }

  // hero stage settles when it comes into view
  var stage = document.getElementById("stage");
  if (stage) {
    if (reduce) stage.classList.add("in");
    else setTimeout(function () { stage.classList.add("in"); }, 250);
  }

  // sticky phone: which step is nearest the middle of the screen decides which screen shows
  var steps = document.querySelectorAll(".story .step");
  var apps = document.querySelectorAll(".phone .app");
  function pick() {
    var mid = window.innerHeight * 0.5, best = null, bestD = 1e9;
    steps.forEach(function (s) {
      var r = s.getBoundingClientRect(), c = r.top + r.height / 2, d = Math.abs(c - mid);
      if (d < bestD) { bestD = d; best = s; }
    });
    steps.forEach(function (s) { s.classList.toggle("on", s === best); });
    var want = best ? best.getAttribute("data-step") : "site";
    apps.forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-app") === want); });
  }
  if (steps.length) {
    var t;
    window.addEventListener("scroll", function () { if (!t) t = requestAnimationFrame(function () { pick(); t = null; }); }, { passive: true });
    pick();
  }

  // nav goes light over light sections
  var nav = document.getElementById("cnav");
  var lights = document.querySelectorAll("section.light, .light");
  function navTone() {
    var y = 30, light = false;
    lights.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) light = true; });
    nav.classList.toggle("light", light);
  }
  if (nav && lights.length) { window.addEventListener("scroll", navTone, { passive: true }); navTone(); }

  // lead form result
  var q = new URLSearchParams(location.search).get("lead");
  if (q === "ok") { var f = document.getElementById("leadform"); if (f) f.style.display = "none"; var ok = document.getElementById("thanks"); if (ok) { ok.style.display = "block"; ok.scrollIntoView({ block: "center" }); } }
  if (q === "check") { var cf = document.getElementById("checkfail"); if (cf) { cf.style.display = "block"; cf.scrollIntoView({ block: "center" }); } }
  if (q === "missing") { var m = document.getElementById("missing"); if (m) { m.style.display = "block"; m.scrollIntoView({ block: "center" }); } }
})();
