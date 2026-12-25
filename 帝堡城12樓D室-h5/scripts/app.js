/* ==========================================================================
   Ray Space H5 — Lite · motion, navigation, lightbox
   Zero dependency. No build step.
   ========================================================================== */
(function () {
  'use strict';

  var html = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var params = new URLSearchParams(location.search);
  var skipLoader = params.get('noloader') === '1';

  /* ---------------------------------------------------------------- loader */
  var loader = $('#loader');
  function ready() {
    html.classList.add('is-ready');
    setTimeout(scanViewport, 140);
  }
  if (skipLoader || !loader) {
    if (loader) loader.remove();
    ready();
  } else {
    var done = false;
    var go = function () { if (done) return; done = true; setTimeout(ready, 420); };
    window.addEventListener('load', go);
    setTimeout(go, 800); // hard fail-safe
  }

  /* ------------------------------------------------------------- split type */
  $$('[data-split]').forEach(function (el) {
    var txt = el.textContent.replace(/\s+/g, ' ').trim();
    if (!txt) return;
    el.setAttribute('aria-label', txt);
    el.textContent = '';
    Array.prototype.forEach.call(txt, function (ch, i) {
      var span = document.createElement('span');
      span.className = 'split-char';
      span.style.setProperty('--i', i);
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      el.appendChild(span);
    });
  });

  /* ---------------------------------------------------------------- reveals */
  var revealEls = $$('[data-reveal]');
  function showEl(el) { el.classList.add('is-in'); }

  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { showEl(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(showEl);
  }

  function scanViewport() {
    for (var i = 0; i < revealEls.length; i++) {
      var el = revealEls[i];
      if (el.classList.contains('is-in')) continue;
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 1.02 && r.bottom > -40) showEl(el);
    }
  }
  window.addEventListener('scroll', scanViewport, { passive: true });
  window.addEventListener('resize', scanViewport);
  scanViewport();

  /* ------------------------------------------------------- sections & rail */
  var sections = $$('section.sec');
  var total = sections.length;
  var rail = $('#rail');
  var hdrRight = $('#hdrCount');
  var pager = $('#pager');
  var progressBar = $('#bar');

  if (rail) {
    sections.forEach(function (sec, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.innerHTML = '<span class="dot"></span><span>' + (sec.dataset.name || '') + '</span>';
      btn.addEventListener('click', function () {
        sec.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
      rail.appendChild(btn);
    });
  }
  var railBtns = rail ? $$('button', rail) : [];

  var current = -1;
  function setCurrent(i) {
    if (i === current) return;
    current = i;
    var sec = sections[i];
    var name = sec ? (sec.dataset.name || '') : '';
    var theme = sec ? (sec.dataset.theme === 'dark' ? 'dark' : 'light') : 'light';
    html.dataset.hdr = theme;
    if (hdrRight) hdrRight.textContent = String(i + 1).padStart(2, '0') + ' / ' + total;
    if (pager) pager.textContent = 'P.' + String(i + 1).padStart(2, '0') + (name ? ' · ' + name : '');
    railBtns.forEach(function (b, k) { b.classList.toggle('is-active', k === i); });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY || window.pageYOffset;
      var probe = y + Math.min(window.innerHeight * 0.22, 180);
      var idx = 0;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= probe) idx = i;
      }
      setCurrent(idx);

      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
      if (progressBar) progressBar.style.width = (ratio * 100).toFixed(2) + '%';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  setCurrent(0);

  /* ---------------------------------------------------------------- lightbox */
  var lb = $('#lb');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var lbIdx = $('#lbIdx');
  var lbCanvas = $('#lbCanvas');
  var gallery = $$('img[data-lb]');
  var lbOpen = false;
  var at = 0;

  var scale = 1, px = 0, py = 0;
  function apply() {
    lbImg.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0) scale(' + scale + ')';
    lbCanvas.classList.toggle('is-zoom', scale > 1.001);
  }
  function resetZoom() {
    scale = 1; px = 0; py = 0;
    lbImg.style.transition = 'transform .22s ease-out';
    apply();
    setTimeout(function () { lbImg.style.transition = ''; }, 240);
  }

  function paint() {
    var img = gallery[at];
    if (!img) return;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || '';
    var fig = img.closest('figure');
    var cap = fig ? fig.querySelector('figcaption') : null;
    lbCap.textContent = (cap ? cap.textContent.replace(/\s+/g, ' ').trim() : img.alt) || '';
    lbIdx.textContent = String(at + 1).padStart(2, '0') + ' / ' + String(gallery.length).padStart(2, '0');
    resetZoom();
  }

  function openLB(img) {
    at = Math.max(0, gallery.indexOf(img));
    lbOpen = true;
    paint();
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    history.replaceState(null, '', '#view');
    $('#lbClose').focus({ preventScroll: true });
  }
  function closeLB() {
    lbOpen = false;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (location.hash === '#view') history.replaceState(null, '', location.pathname + location.search);
  }
  function step(dir) {
    if (!gallery.length) return;
    at = (at + dir + gallery.length) % gallery.length;
    paint();
  }

  if (lb) {
    gallery.forEach(function (img) {
      img.addEventListener('click', function () { openLB(img); });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLB(img); }
      });
    });

    $('#lbClose').addEventListener('click', closeLB);
    $('#lbPrev').addEventListener('click', function () { step(-1); });
    $('#lbNext').addEventListener('click', function () { step(1); });

    lbCanvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = lbCanvas.getBoundingClientRect();
      var cx = e.clientX - rect.left - rect.width / 2;
      var cy = e.clientY - rect.top - rect.height / 2;
      var next = Math.min(4, Math.max(1, scale * Math.exp(-e.deltaY * 0.0018)));
      px = cx - (cx - px) * (next / scale);
      py = cy - (cy - py) * (next / scale);
      scale = next;
      if (scale <= 1.001) { px = 0; py = 0; scale = 1; }
      apply();
    }, { passive: false });

    lbCanvas.addEventListener('dblclick', function (e) {
      e.preventDefault();
      if (scale > 1.05) { resetZoom(); return; }
      var rect = lbCanvas.getBoundingClientRect();
      var cx = e.clientX - rect.left - rect.width / 2;
      var cy = e.clientY - rect.top - rect.height / 2;
      scale = 2;
      px = -cx * 1;
      py = -cy * 1;
      apply();
    });

    var drag = null;
    lbCanvas.addEventListener('pointerdown', function (e) {
      if (scale <= 1.001) return;
      drag = { id: e.pointerId, x: e.clientX - px, y: e.clientY - py };
      lbCanvas.setPointerCapture(e.pointerId);
    });
    lbCanvas.addEventListener('pointermove', function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      px = e.clientX - drag.x;
      py = e.clientY - drag.y;
      apply();
    });
    lbCanvas.addEventListener('pointerup', function (e) {
      if (drag && drag.id === e.pointerId) drag = null;
    });
    lbCanvas.addEventListener('pointercancel', function () { drag = null; });

    var pinch = null;
    lbCanvas.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 2) return;
      var a = e.touches[0], b = e.touches[1];
      pinch = {
        d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        s: scale
      };
    }, { passive: true });
    lbCanvas.addEventListener('touchmove', function (e) {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      var a = e.touches[0], b = e.touches[1];
      var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      scale = Math.min(4, Math.max(1, pinch.s * (d / pinch.d)));
      if (scale <= 1.001) { px = 0; py = 0; }
      apply();
    }, { passive: false });
    lbCanvas.addEventListener('touchend', function () { pinch = null; }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (!lbOpen) return;
      if (e.key === 'Escape') { closeLB(); }
      else if (e.key === 'ArrowLeft') { step(-1); }
      else if (e.key === 'ArrowRight') { step(1); }
      else if (e.key === '0') { resetZoom(); }
      else if (e.key === '+' || e.key === '=') { scale = Math.min(4, scale * 1.25); apply(); }
      else if (e.key === '-') { scale = Math.max(1, scale / 1.25); if (scale <= 1.001) { px = 0; py = 0; } apply(); }
    });

    lb.addEventListener('click', function (e) {
      if (e.target === lbCanvas) closeLB();
    });
  }

  /* --------------------------------------------------------- keyboard paging */
  document.addEventListener('keydown', function (e) {
    if (lbOpen) return;
    var active = document.activeElement;
    if (active && /input|textarea|select/i.test(active.tagName)) return;
    if (e.key === 'Home') { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
})();
