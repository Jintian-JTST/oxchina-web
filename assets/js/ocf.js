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
    /* Bottom of the content is an elastic edge. Pulling past it drags the red screen in with
       iOS-style rubber-band resistance b = (1 - 1/(x*c/d + 1)) * d (c = 0.55, d = viewport height).
       Let go before COMMIT and a critically damped spring returns you to the edge; keep pulling
       past COMMIT and the spring carries you onto the red page. */
    var list = s2 ? [s1, s2] : [s1];
    var C = 0.55, COMMIT = 0.24, RELEASE = 150, GAP = 150;
    var mode = 'idle', x = 0, relT = 0, raf = 0, lastWheel = 0, lockUntil = 0, settling = false, upAcc = 0, upT = 0;
    var absTop = function (el) { return el.getBoundingClientRect().top + window.pageYOffset; };
    var edgeY = function () { return absTop(s1) - window.innerHeight; };
    var rb = function (v) { var d = window.innerHeight; return (1 - 1 / (v * C / d + 1)) * d; };
    var unrb = function (b) { var d = window.innerHeight; b = Math.min(b, d * 0.98); return (d / C) * (b / (d - b)); };
    var jump = function (y) { window.scrollTo({ top: y, behavior: 'instant' }); };
    var stop = function () { if (raf) cancelAnimationFrame(raf); raf = 0; };
    /* critically damped spring (mass 1, stiffness K, damping 2*sqrt(K)) from the current scroll to target */
    var spring = function (target, K, done) {
      stop();
      var pos = window.pageYOffset, vel = 0, last = performance.now(), D = 2 * Math.sqrt(K);
      var step = function () {
        var t = performance.now(), dt = Math.max(0, Math.min(0.032, (t - last) / 1000)); last = t;
        vel += (-K * (pos - target) - D * vel) * dt; pos += vel * dt;
        if (Math.abs(pos - target) < 0.5 && Math.abs(vel) < 8) { jump(target); raf = 0; if (done) done(); return; }
        jump(pos); raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    var springBack = function () { mode = 'back'; spring(edgeY(), 260, function () { mode = 'idle'; x = 0; }); };
    var commit = function (target) {
      clearTimeout(relT); mode = 'commit'; x = 0;
      spring(target, 120, function () { mode = 'idle'; settling = true; lockUntil = Date.now() + 250; });
    };
    var glide = function (y) { commit(window.pageYOffset + y); };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      var now = Date.now(), dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      var gap = now - lastWheel; lastWheel = now;
      if (mode === 'commit' || now < lockUntil) { e.preventDefault(); return; }
      if (settling) { if (gap > GAP) settling = false; else { e.preventDefault(); return; } }   // swallow the inertia tail
      var cur = -1, i;
      for (i = 0; i < list.length; i++) if (Math.abs(list[i].getBoundingClientRect().top) <= 6) cur = i;
      if (mode === 'back') {
        if (dy < 0) { stop(); mode = 'idle'; x = 0; }
        else if (gap <= GAP) { e.preventDefault(); return; }              // tail of the released gesture
        else { stop(); mode = 'pull'; x = unrb(Math.max(0, window.pageYOffset - edgeY())); }  // grab it again mid-bounce
      }
      if (mode === 'pull' || (dy > 0 && cur < 0)) {
        var edge = edgeY(), y = window.pageYOffset;
        if (mode !== 'pull') {
          if (y + dy < edge - 1) return;                                   // ordinary scrolling above the edge
          mode = 'pull'; x = Math.max(0, y + dy - edge); if (y < edge) jump(edge);
          e.preventDefault();
        } else {
          e.preventDefault(); x += dy;
          if (x <= 0) { x = 0; mode = 'idle'; jump(edge); return; }
        }
        var b = rb(x); jump(edge + b);
        if (b >= COMMIT * window.innerHeight) { commit(edge + window.innerHeight); return; }
        clearTimeout(relT); relT = setTimeout(function () { if (mode === 'pull') springBack(); }, RELEASE);
        return;
      }
      if (dy > 0 && cur >= 0) {
        if (cur + 1 < list.length) { e.preventDefault(); glide(list[cur + 1].getBoundingClientRect().top); }
        return;
      }
      if (dy < 0 && cur >= 0) {
        if (now - upT > 380) upAcc = 0;
        upT = now; upAcc += -dy;
        if (upAcc < 240) { e.preventDefault(); return; }
        upAcc = 0;
        if (cur > 0) { e.preventDefault(); glide(list[cur - 1].getBoundingClientRect().top); }
      }
    }, { passive: false });
  }
})();
