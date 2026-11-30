/* OCF site behaviours: speakers marquee, white nav logo on red, scroll reveal (home), red end screens with a damped scroll. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOME = document.body.classList.contains('ocf-home');

  /* ---- speakers marquee: always rotating (auto + drag/swipe) ---- */
  var m = document.querySelector('.ocf-marq');
  if (m) {
    var set = m.querySelector('.ocf-marq-set');
    var pos = 0, last = 0, down = false, dragged = false, startX = 0, startL = 0, resume = 0, internal = false;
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
      if (!reduce && !down && t > resume && !document.hidden && location.hash.indexOf('#s-') !== 0) {
        pos += SPEED * dt; internal = true; m.scrollLeft = pos; wrap();
      }
      requestAnimationFrame(tick);
    };
    var init = function () { var W = setW(); if (W) { m.scrollLeft = 1; pos = 1; } requestAnimationFrame(tick); };
    if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
  }

  /* ---- navbar logo: white-on-red version cross-fades in over the red screens ---- */
  var brand = document.querySelector('.scrolling-navbar .navbar-brand');
  if (brand && !brand.querySelector('.logo-w')) {
    var lw = document.createElement('img');
    lw.className = 'logo-w'; lw.src = '/assets/img/ocf-mark-white.png'; lw.alt = ''; lw.setAttribute('aria-hidden', 'true');
    brand.appendChild(lw);
  }

  /* ---- home: sections float up as they scroll into view (guests strip excluded) ---- */
  if (HOME && !reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el);
        el.classList.add('rv-in');
        setTimeout(function () { el.classList.remove('rv', 'rv-in'); el.style.removeProperty('--rvd'); }, 1700);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    var add = function (sel, step) {
      var els = [].slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.wow, #team, .ocf-marq'); });
      els.forEach(function (el, i) {
        el.classList.add('rv'); el.style.setProperty('--rvd', ((step || 0) * i).toFixed(2) + 's'); io.observe(el);
      });
    };
    add('.ocf-about .ocf-eyebrow, .ocf-about .ocf-lead');
    add('.ocf-about .row.align-items-center > div', 0.14);
    add('.ocf-stats > div', 0.16);
    add('#ocf .section-title-header, #ocf .ocf-theme-logo, #ocf .ocf-meta, #ocf .ocf-cta, #ocf .ocf-quote');
    add('#ocf .row > div', 0.12);
    add('.ocf-partners .ocf-grp', 0.1);
  }

  /* ---- red end screens (two full pages): red navbar, damped scrolling ---- */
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
    var list = s2 ? [s1, s2] : [s1];
    var GAP = 140;            // ms of silence that ends a wheel gesture (inertia events arrive ~16ms apart)
    var HILL = 280;           // wheel travel needed to push through the bottom of the page into the red screen
    var lockUntil = 0, settling = false, lastWheel = 0;
    var upAcc = 0, upT = 0, hillAcc = 0, hillT = 0, hillReady = false;
    var glide = function (y, now) { lockUntil = now + 820; settling = true; hillReady = false; hillAcc = 0; window.scrollBy({ top: y, behavior: 'smooth' }); };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      var now = Date.now(), vh = window.innerHeight, i, top, dy = e.deltaY;
      var gap = now - lastWheel; lastWheel = now;
      if (now < lockUntil) { e.preventDefault(); return; }
      if (settling) {                       // swallow the tail of the previous gesture; a pause starts a new one
        if (gap > GAP) settling = false; else { e.preventDefault(); return; }
      }
      var cur = -1;
      for (i = 0; i < list.length; i++) if (Math.abs(list[i].getBoundingClientRect().top) <= 6) cur = i;
      var t1 = s1.getBoundingClientRect().top;
      if (dy > 0) {
        if (cur >= 0) {
          if (cur + 1 < list.length) { e.preventDefault(); glide(list[cur + 1].getBoundingClientRect().top, now); }
          return;
        }
        if (HOME) {
          for (i = 0; i < list.length; i++) {
            top = list[i].getBoundingClientRect().top;
            if (top > 6 && top < vh * 0.85) { e.preventDefault(); glide(top, now); return; }
          }
          return;
        }
        /* inner pages: a hill at the bottom of the page content */
        if (t1 > vh + 1 && t1 - dy <= vh) {           // would run past the bottom: stop exactly on the hill
          e.preventDefault(); window.scrollBy(0, t1 - vh); hillReady = false; hillAcc = 0; return;
        }
        if (t1 > 1 && t1 <= vh + 1) {
          e.preventDefault();
          if (!hillReady) { if (gap > GAP) hillReady = true; else return; }
          if (now - hillT > 380) hillAcc = 0;
          hillT = now; hillAcc += dy;
          if (hillAcc >= HILL) { hillAcc = 0; glide(t1, now); }
          return;
        }
      } else if (dy < 0) {
        if (cur >= 0) {
          if (now - upT > 380) upAcc = 0;
          upT = now; upAcc += -dy;
          if (upAcc < 240) { e.preventDefault(); return; }
          upAcc = 0;
          if (cur > 0) { e.preventDefault(); glide(list[cur - 1].getBoundingClientRect().top, now); }
        } else { hillReady = false; hillAcc = 0; }
      }
    }, { passive: false });
  }
})();
