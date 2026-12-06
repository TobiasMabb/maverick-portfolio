/* =====================================================================
   Gallery bands (desktop): the gallery plays right on the page. Each category gets
   its own band: pictures glide right to left in an endless loop, with huge lettering
   moving behind them. Selecting a picture (or pressing Enter) opens the full-screen viewer.
   On phones and touch screens this does nothing and the normal gallery rows are used.

   Easy settings:
     WORDS_BY  the background words for each category (by its id). Anything not listed uses its name.
     SPEED     how fast the pictures glide (pixels per second)
     GAP       the space between pictures (pixels)
   ===================================================================== */
(function () {
  'use strict';

  var WORDS_BY = { graphic: 'Design works', photo: 'Photography' };
  var WORDS_DEFAULT = 'Design works';
  var SPEED = 100;
  var GAP = 56;

  var desktop = window.matchMedia('(min-width: 861px) and (hover: hover) and (pointer: fine)');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var host = document.querySelector('#gallery .sec-body');
  var panel = document.getElementById('gallery-panel');
  if (!host || !panel) return;

  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v === null || v === undefined) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function ico(inner) {
    var s = h('span', { class: 'gb-ico', 'aria-hidden': 'true' });
    s.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
    return s;
  }

  var bands = [];

  /* one band = one category */
  function Band(group, withHead) {
    var set = group.set, words = group.words;
    var base = set.map(function () { return { ratio: 0.8, w: 0, h: 0, x: 0 }; });
    var inst = [];
    var S = { off: 0, vel: 0, kick: 0, L0: 1, L: 1, copies: 0, shown: -1, bw: 0 };
    var playing = !reduce, onScreen = false, dragging = false, moved = false, raf = 0, last = 0, alive = true, io = null;

    var rows = [], half = words + ' ' + words + ' ';
    for (var i = 0; i < 4; i++) rows.push(h('div', { class: 'gb-row' }, [h('span', { class: 'gb-run', text: half + half })]));
    var rail = h('div', { class: 'gb-rail' });
    var stage = h('div', { class: 'gb-stage' }, [h('div', { class: 'gb-type', 'aria-hidden': 'true' }, rows), rail]);
    // focus corners that frame the picture nearest the middle (styled in rework.css, invisible without it)
    var vf = h('div', { class: 'gb-vf', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i'), h('i')]);
    stage.appendChild(vf);
    var capT = h('b'), capS = h('small');
    var play = h('button', { type: 'button', class: 'gb-play', 'aria-label': 'Pause the gallery' });
    var root = h('div', { class: 'gb', role: 'group', 'aria-roledescription': 'slideshow', 'aria-label': group.label + ' slideshow. Press Enter to open the full-screen view.', tabindex: '0' }, [
      stage, h('div', { class: 'gb-cap' }, [capT, capS]), h('div', { class: 'gb-ctl' }, [play])
    ]);
    var wrapper = h('div', { class: 'gb-wrap' }, [
      withHead ? h('div', { class: 'g-head' }, [h('h3', null, [group.label, h('span', { class: 'count', text: String(set.length) })])]) : null,
      root
    ]);
    host.insertBefore(wrapper, panel);

    function paintPlay() {
      play.textContent = '';
      play.appendChild(ico(playing ? '<path d="M8 5.5v13M16 5.5v13" stroke-width="2.6"/>' : '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'));
      play.setAttribute('aria-label', playing ? 'Pause the gallery' : 'Play the gallery');
      root.classList.toggle('paused', !playing);
    }
    // the band runs edge to edge, even though the gallery text sits in a narrower column
    function place() {
      var w = document.documentElement.clientWidth;
      root.style.width = w + 'px';
      root.style.marginLeft = (-host.getBoundingClientRect().left) + 'px';
      S.bw = w;
    }
    function boxSize(b) {
      var H = Math.min(stage.clientHeight * 0.78, 440), maxW = S.bw * 0.3;
      var w = H * b.ratio, hh = H;
      if (w > maxW) { w = maxW; hh = w / b.ratio; }
      return { w: w, h: hh };
    }
    function makeInst(i, c) {
      var img = h('img', { alt: '', draggable: 'false', src: set[i].src });
      var box = h('div', { class: 'gb-it' }, [img]);
      if (c === 0) img.addEventListener('load', function () { base[i].ratio = img.naturalWidth / Math.max(1, img.naturalHeight); relayout(); });
      rail.appendChild(box);
      return { i: i, c: c, box: box, x0: 0, w: 0, cx: 0 };
    }
    function relayout() {
      if (!alive) return;
      var n = base.length, x = 0, k;
      base.forEach(function (b) { var s = boxSize(b); b.w = s.w; b.h = s.h; b.x = x; x += s.w + GAP; });
      S.L0 = x;
      var copies = n > 1 ? Math.max(1, Math.ceil(S.bw * 1.9 / S.L0)) : 1;
      if (copies !== S.copies) {
        rail.textContent = ''; inst = [];
        for (var c = 0; c < copies; c++) for (k = 0; k < n; k++) inst.push(makeInst(k, c));
        S.copies = copies;
      }
      S.L = S.L0 * copies;
      inst.forEach(function (it) {
        var b = base[it.i];
        it.w = b.w; it.x0 = it.c * S.L0 + b.x;
        it.box.style.width = b.w + 'px'; it.box.style.height = b.h + 'px';
      });
    }
    function wrap(v) { var L = S.L; return ((v % L) + L) % L; }
    function nearest() {
      var best = 0, bd = 1e9;
      inst.forEach(function (it) { var d = Math.abs(it.cx); if (d < bd) { bd = d; best = it.i; } });
      return best;
    }
    function kick() {
      if (!raf && alive && onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function frame(t) {
      raf = 0;
      if (!alive || !onScreen || document.hidden) return;
      var dt = Math.min(50, t - last); last = t;
      var n = base.length;
      var auto = playing && !dragging && n > 1;
      var step = (auto ? SPEED * dt / 1000 : 0) + S.vel * dt;
      S.vel *= Math.pow(0.93, dt / 16.7); if (Math.abs(S.vel) < 0.004) S.vel = 0;
      if (Math.abs(S.kick) > 0.4) { var kk = S.kick * Math.min(1, dt / 130); step += kk; S.kick -= kk; } else S.kick = 0;
      if (n > 1) S.off = wrap(S.off + step);
      var near = null, nd = 1e9;
      for (var j = 0; j < inst.length; j++) {
        var it = inst[j];
        var cx = n > 1 ? wrap(it.x0 + it.w / 2 - S.off + S.L / 2) - S.L / 2 : 0;
        it.cx = cx;
        var d = Math.abs(cx);
        if (d < nd) { nd = d; near = it; }
        var q = Math.min(1, d / (S.bw * 0.52));
        it.box.style.transform = 'translate(-50%,-50%) translateX(' + cx.toFixed(1) + 'px) scale(' + (1 - 0.24 * q).toFixed(3) + ')';
        it.box.style.opacity = (1 - 0.5 * q).toFixed(2);
        it.box.style.zIndex = String(2000 - Math.round(d));
      }
      if (near) {
        var nr = near.box.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        vf.style.width = (nr.width + 16).toFixed(0) + 'px'; vf.style.height = (nr.height + 16).toFixed(0) + 'px';
        vf.style.transform = 'translate(' + (nr.left - sr.left - 8).toFixed(1) + 'px,' + (nr.top - sr.top - 8).toFixed(1) + 'px)';
      }
      if (near && near.i !== S.shown) {
        S.shown = near.i;
        var s = set[near.i];
        capT.textContent = s.title || '';
        capS.textContent = (s.sub ? s.sub + '  ·  ' : '') + (near.i + 1) + ' / ' + set.length;
      }
      raf = requestAnimationFrame(frame);
    }
    function openAt(i) { if (window.openGalleryViewer) window.openGalleryViewer(set, i, words); }
    // which picture is under the pointer (the one nearest the middle wins when they overlap)
    function pictureAt(x, y) {
      var best = null, bd = 1e9;
      inst.forEach(function (it) {
        var r = it.box.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && Math.abs(it.cx) < bd) { bd = Math.abs(it.cx); best = it; }
      });
      return best;
    }

    /* drag to push the pictures along; a click (no drag) opens the full-screen view */
    var p = null, hist = [];
    rail.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
      moved = false; dragging = true; hist = []; S.vel = 0;
      rail.setPointerCapture(e.pointerId);
    });
    rail.addEventListener('pointermove', function (e) {
      if (!p) return;
      var dx = e.clientX - p.x; p.x = e.clientX;
      if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 6) moved = true;
      if (base.length > 1) { S.off = wrap(S.off - dx); hist.push([performance.now(), -dx]); if (hist.length > 5) hist.shift(); }
    });
    function end(e) {
      if (!p) return;
      p = null; dragging = false;
      try { rail.releasePointerCapture(e.pointerId); } catch (x) {}
      var now = performance.now();
      if (moved) {
        if (hist.length > 1 && now - hist[hist.length - 1][0] < 90 && !reduce) {
          var span = hist[hist.length - 1][0] - hist[0][0] || 1, sum = 0;
          for (var i2 = 1; i2 < hist.length; i2++) sum += hist[i2][1];
          S.vel = Math.max(-2.2, Math.min(2.2, sum / span));
        }
        return;
      }
      if (e.type !== 'pointerup') return;
      var hit = pictureAt(e.clientX, e.clientY);
      if (hit) openAt(hit.i);
    }
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', end);
    play.addEventListener('click', function () { playing = !playing; paintPlay(); });
    root.addEventListener('keydown', function (e) {
      if (e.target !== root) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAt(nearest()); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); S.kick += S.L0 / Math.max(1, base.length); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); S.kick -= S.L0 / Math.max(1, base.length); }
    });
    function onResize() { if (alive) { place(); relayout(); } }
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', kick);
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; kick(); }, { threshold: 0.05 });
      io.observe(root);
    } else onScreen = true;

    paintPlay(); place(); relayout();
    root.classList.add('in');
    kick();

    return {
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); raf = 0;
        window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', kick);
        if (io) io.disconnect();
        wrapper.remove();
      }
    };
  }

  function clear() { bands.forEach(function (b) { b.destroy(); }); bands = []; }

  // groups: [{ id, label, set }]. One band for each. Returns false when the normal rows should be used.
  function show(groups) {
    clear();
    groups = (groups || []).filter(function (g) { return g && g.set && g.set.length; });
    if (!desktop.matches || !groups.length) return false;
    groups.forEach(function (g) { g.words = WORDS_BY[g.id] || g.label || WORDS_DEFAULT; });
    bands = groups.map(function (g) { return Band(g, groups.length > 1); });
    return true;
  }

  window.galleryBand = { mq: desktop, show: show, hide: clear };
})();