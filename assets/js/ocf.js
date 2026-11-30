/* OCF site behaviours: speakers marquee (auto + drag/swipe) and the red end screen with a damped scroll. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- speakers marquee ---- */
  var m = document.querySelector('.ocf-marq');
  if (m) {
    var set = m.querySelector('.ocf-marq-set');
    var pos = 0, last = 0, hover = false, down = false, dragged = false, startX = 0, startL = 0, resume = 0, internal = false;
    var SPEED = 0.034; // px per ms
    var setW = function () { return set.getBoundingClientRect().width; };
    var wrap = function () {
      var W = setW();
      if (!W) return;
      if (m.scrollLeft >= W) { internal = true; m.scrollLeft -= W; pos = m.scrollLeft; }
      else if (m.scrollLeft <= 0) { internal = true; m.scrollLeft += W; pos = m.scrollLeft; }
    };
    m.addEventListener('scroll', function () {
      if (internal) { internal = false; return; }
      if (Math.abs(m.scrollLeft - pos) > 1.5) { pos = m.scrollLeft; resume = performance.now() + 1800; }
      wrap();
    }, { passive: true });
    m.addEventListener('mouseenter', function () { hover = true; });
    m.addEventListener('mouseleave', function () { hover = false; });
    m.addEventListener('focusin', function () { hover = true; });
    m.addEventListener('focusout', function () { hover = false; });
    m.addEventListener('touchstart', function () { resume = performance.now() + 3000; }, { passive: true });
    m.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; dragged = false; startX = e.clientX; startL = m.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (!dragged && Math.abs(dx) > 5) { dragged = true; m.classList.add('is-drag'); }
      if (dragged) { m.scrollLeft = startL - dx; pos = m.scrollLeft; resume = performance.now() + 1800; }
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false; m.classList.remove('is-drag');
      if (dragged) setTimeout(function () { dragged = false; }, 0);
    });
    m.addEventListener('click', function (e) {
      if (dragged) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    var tick = function (t) {
      var dt = Math.min(64, t - (last || t)); last = t;
      if (!reduce && !hover && !down && t > resume && !document.hidden && location.hash.indexOf('#s-') !== 0) {
        pos += SPEED * dt; internal = true; m.scrollLeft = pos; wrap();
      }
      requestAnimationFrame(tick);
    };
    var init = function () { var W = setW(); if (W) { m.scrollLeft = 1; pos = 1; } requestAnimationFrame(tick); };
    if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
  }

  /* ---- red end screens (two full pages): red navbar, glide in, resist on the way back ---- */
  var s1 = document.getElementById('ocf-end'), s2 = document.getElementById('ocf-end2');
  var nav = document.querySelector('.scrolling-navbar');
  if (s1 && nav) {
    var secs = s2 ? [s1, s2] : [s1];
    var paintNav = function () {
      var nb = nav.offsetHeight || 58, on = false;
      for (var i = 0; i < secs.length; i++) { var r = secs[i].getBoundingClientRect(); if (r.top <= nb * 0.5 && r.bottom > nb * 0.5) on = true; }
      nav.classList.toggle('on-red', on);
    };
    window.addEventListener('scroll', paintNav, { passive: true });
    window.addEventListener('resize', paintNav);
    paintNav();
  }
  if (s1 && !reduce && window.matchMedia('(pointer:fine)').matches) {
    var secs2 = s2 ? [s1, s2] : [s1];
    var lock = 0, acc = 0, lastWheel = 0;
    var glide = function (y, now) { lock = now + 850; window.scrollBy({ top: y, behavior: 'smooth' }); };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      var now = Date.now(), vh = window.innerHeight, i, top;
      if (now < lock) { e.preventDefault(); return; }
      var cur = -1;
      for (i = 0; i < secs2.length; i++) if (Math.abs(secs2[i].getBoundingClientRect().top) <= 6) cur = i;
      if (e.deltaY > 0) {
        if (cur >= 0 && cur + 1 < secs2.length) { e.preventDefault(); glide(secs2[cur + 1].getBoundingClientRect().top, now); return; }
        for (i = 0; i < secs2.length; i++) {
          top = secs2[i].getBoundingClientRect().top;
          if (top > 6 && top < vh * 0.85) { e.preventDefault(); glide(top, now); return; }
        }
      } else if (e.deltaY < 0 && cur >= 0) {
        if (now - lastWheel > 380) acc = 0;
        lastWheel = now; acc += -e.deltaY;
        if (acc < 240) { e.preventDefault(); return; }
        acc = 0;
        if (cur > 0) { e.preventDefault(); glide(secs2[cur - 1].getBoundingClientRect().top, now); }
      }
    }, { passive: false });
  }
})();
