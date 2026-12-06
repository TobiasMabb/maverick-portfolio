/* =====================================================================
   Gallery viewer (desktop): a full-screen, endless conveyor of your pictures
   gliding right to left, with huge "DESIGN WORKS" lettering moving behind it.
   Opens when you select a gallery picture. On phones and touch screens it does
   nothing, so the normal lightbox is used.

   Easy settings:
     WORDS  the big background words
     SPEED  how fast the pictures glide, in pixels per second (bigger = faster)
     GAP    the space between pictures, in pixels
   ===================================================================== */
(function () {
  'use strict';

  var WORDS = 'Design works';
  var SPEED = 130;
  var GAP = 64;

  var desktop = window.matchMedia('(min-width: 861px) and (hover: hover) and (pointer: fine)');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v === null || v === undefined) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function svg(inner) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  function ico(inner) { var s = h('span', { class: 'gv-ico', 'aria-hidden': 'true' }); s.innerHTML = svg(inner); return s; }

  var V = null, set = [], base = [], inst = [], opener = null;
  var S = { off: 0, vel: 0, kick: 0, L0: 1, L: 1, copies: 0, shown: -1 };
  var Z = { s: 1, x: 0, y: 0 }, zItem = null;
  var playing = true, dragging = false, raf = 0, last = 0, moved = false, lastTap = 0, hintTimer = 0, wheelAt = 0;

  function build() {
    var dlg = h('dialog', { class: 'gv', 'aria-label': 'Gallery viewer', tabindex: '-1' });
    var rows = [], half = WORDS + ' ' + WORDS + ' ';
    for (var i = 0; i < 4; i++) rows.push(h('div', { class: 'gv-row' }, [h('span', { class: 'gv-run', text: half + half })]));
    var type = h('div', { class: 'gv-type', 'aria-hidden': 'true' }, rows);
    var count = h('div', { class: 'gv-count', 'aria-live': 'off' });
    var closeB = h('button', { type: 'button', class: 'gv-round gv-close', 'aria-label': 'Close the viewer' }, [ico('<path d="M6 6l12 12M18 6L6 18"/>')]);
    var rail = h('div', { class: 'gv-rail' });
    var capT = h('b'), capS = h('small');
    var cap = h('div', { class: 'gv-cap', 'aria-live': 'off' }, [capT, capS]);
    var hint = h('div', { class: 'gv-hint' }, [h('span', { text: 'Plays on its own. Drag to browse, scroll to zoom' })]);
    var playB = h('button', { type: 'button', class: 'gv-round gv-play', 'aria-label': 'Pause the slideshow' });
    var zOut = h('button', { type: 'button', class: 'gv-round', 'aria-label': 'Zoom out' }, [ico('<path d="M5 12h14"/>')]);
    var zIn = h('button', { type: 'button', class: 'gv-round', 'aria-label': 'Zoom in' }, [ico('<path d="M12 5v14M5 12h14"/>')]);
    var zoom = h('div', { class: 'gv-zoom' }, [playB, zOut, zIn]);
    [type, count, closeB, rail, cap, hint, zoom].forEach(function (n) { dlg.appendChild(n); });
    document.body.appendChild(dlg);
    V = { dlg: dlg, count: count, rail: rail, capT: capT, capS: capS, hint: hint, play: playB, zIn: zIn, zOut: zOut };

    closeB.addEventListener('click', function () { dlg.close(); });
    playB.addEventListener('click', function () { playing = !playing; paintPlay(); });
    zIn.addEventListener('click', function () { zoomAt(1.4); });
    zOut.addEventListener('click', function () { zoomAt(1 / 1.4); });
    dlg.addEventListener('close', function () {
      cancelAnimationFrame(raf); raf = 0;
      if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); S.kick += avgStep(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); S.kick -= avgStep(); }
      else if (e.key === '+' || e.key === '=') zoomAt(1.4);
      else if (e.key === '-' || e.key === '_') zoomAt(1 / 1.4);
      else if (e.key === '0') resetZoom(true);
      else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); playB.click(); }
    });
    window.addEventListener('resize', function () { if (dlg.open) relayout(true); });
    wireDrag(rail);
    wireWheel(dlg);
  }

  function paintPlay() {
    V.play.textContent = '';
    V.play.appendChild(ico(playing ? '<path d="M8 5.5v13M16 5.5v13" stroke-width="2.6"/>' : '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'));
    V.play.setAttribute('aria-label', playing ? 'Pause the slideshow' : 'Play the slideshow');
    V.dlg.classList.toggle('paused', !playing);
  }
  function avgStep() { return S.L0 / Math.max(1, base.length); }

  /* ---------- the conveyor ---------- */
  function boxSize(b) {
    var H = Math.min(window.innerHeight * 0.6, 600), maxW = window.innerWidth * 0.4;
    var w = H * b.ratio, hh = H;
    if (w > maxW) { w = maxW; hh = w / b.ratio; }
    return { w: w, h: hh };
  }
  function makeInst(i, c) {
    var img = h('img', { alt: c === 0 ? (set[i].title || '') : '', draggable: 'false', src: set[i].src });
    var inner = h('div', { class: 'gv-inner' }, [img]);
    var box = h('div', { class: 'gv-it', role: 'img', 'aria-label': set[i].title || 'Picture ' + (i + 1), 'aria-hidden': c === 0 ? null : 'true' }, [inner]);
    if (c === 0) img.addEventListener('load', function () {
      base[i].ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      if (V.dlg.open) relayout(false);
    });
    V.rail.appendChild(box);
    return { i: i, c: c, box: box, inner: inner, img: img, x0: 0, w: 0, cx: 0 };
  }
  function relayout(keep) {
    var n = base.length, x = 0, i;
    base.forEach(function (b, k) { var s = boxSize(b); b.w = s.w; b.h = s.h; b.x = x; x += s.w + GAP; });
    S.L0 = x;
    var copies = n > 1 ? Math.max(1, Math.ceil(window.innerWidth * 1.9 / S.L0)) : 1;
    if (copies !== S.copies) {
      V.rail.textContent = ''; inst = []; zItem = null;
      for (var c = 0; c < copies; c++) for (i = 0; i < n; i++) inst.push(makeInst(i, c));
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

  function frame(t) {
    raf = 0;
    if (!V || !V.dlg.open) return;
    var dt = Math.min(50, t - last); last = t;
    var n = base.length;
    var auto = playing && !dragging && !zItem && n > 1 && !document.hidden;
    var step = (auto ? SPEED * dt / 1000 : 0) + S.vel * dt;
    S.vel *= Math.pow(0.93, dt / 16.7); if (Math.abs(S.vel) < 0.004) S.vel = 0;
    if (Math.abs(S.kick) > 0.4) { var k = S.kick * Math.min(1, dt / 130); step += k; S.kick -= k; } else S.kick = 0;
    if (n > 1) S.off = wrap(S.off + step);

    var vw = window.innerWidth, near = null, nd = 1e9;
    for (var j = 0; j < inst.length; j++) {
      var it = inst[j];
      var cx = n > 1 ? wrap(it.x0 + it.w / 2 - S.off + S.L / 2) - S.L / 2 : 0;
      it.cx = cx;
      var d = Math.abs(cx);
      if (d < nd) { nd = d; near = it; }
      var q = Math.min(1, d / (vw * 0.52));
      var scale = zItem === it ? 1 : 1 - 0.24 * q;
      it.box.style.transform = 'translate(-50%,-50%) translateX(' + cx.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
      it.box.style.opacity = (1 - 0.5 * q).toFixed(2);
      it.box.style.zIndex = String(2000 - Math.round(d));
    }
    if (near && near.i !== S.shown) setCurrent(near.i);
    raf = requestAnimationFrame(frame);
  }
  function setCurrent(i) {
    S.shown = i;
    var s = set[i];
    V.capT.textContent = s.title || '';
    V.capS.textContent = s.sub || ''; V.capS.hidden = !s.sub;
    V.count.textContent = '';
    V.count.appendChild(h('b', { text: String(i + 1) }));
    V.count.appendChild(h('span', { text: ' / ' + set.length }));
  }
  function nearest() {
    var best = null, bd = 1e9;
    inst.forEach(function (it) { var d = Math.abs(it.cx); if (d < bd) { bd = d; best = it; } });
    return best;
  }

  /* ---------- zoom and pan (the picture in the middle) ---------- */
  function applyZoom(animate) {
    if (!zItem) return;
    var bw = zItem.box.offsetWidth, bh = zItem.box.offsetHeight;
    var mx = (Z.s - 1) * bw / 2, my = (Z.s - 1) * bh / 2;
    Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y));
    zItem.inner.style.transition = animate ? 'transform .26s cubic-bezier(.2,.8,.2,1)' : 'none';
    zItem.inner.style.transform = 'translate(' + Z.x.toFixed(1) + 'px,' + Z.y.toFixed(1) + 'px) scale(' + Z.s.toFixed(3) + ')';
    V.dlg.classList.toggle('is-zoomed', Z.s > 1.02);
    V.zOut.disabled = Z.s <= 1.001; V.zIn.disabled = Z.s >= 3 - 0.001;
  }
  function zoomAt(f, cx, cy, target) {
    if (!zItem) {
      zItem = target || nearest(); if (!zItem) return;
      S.kick = zItem.cx;                                  // glide it to the middle while it zooms
      zItem.box.classList.add('zoom-on');
    }
    var r = zItem.box.getBoundingClientRect();
    var px = (cx === undefined ? r.left + r.width / 2 : cx) - (r.left + r.width / 2);
    var py = (cy === undefined ? r.top + r.height / 2 : cy) - (r.top + r.height / 2);
    var s2 = Math.max(1, Math.min(3, Z.s * f)), k = s2 / Z.s;
    Z.x = px - (px - Z.x) * k; Z.y = py - (py - Z.y) * k; Z.s = s2;
    if (s2 <= 1.001) { resetZoom(true); return; }
    applyZoom(cx === undefined);
  }
  function resetZoom(animate) {
    var it = zItem;
    Z.s = 1; Z.x = 0; Z.y = 0;
    if (it) {
      it.inner.style.transition = animate ? 'transform .26s cubic-bezier(.2,.8,.2,1)' : 'none';
      it.inner.style.transform = '';
      it.box.classList.remove('zoom-on');
    }
    zItem = null;
    V.dlg.classList.remove('is-zoomed');
    V.zOut.disabled = true; V.zIn.disabled = false;
  }
  function wireWheel(dlg) {
    dlg.addEventListener('wheel', function (e) {
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !zItem) { S.vel += e.deltaX * 0.004; return; }   // sideways scroll nudges the belt
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
    }, { passive: false });
  }

  /* ---------- drag: push the belt, or pan when zoomed ---------- */
  function wireDrag(rail) {
    var p = null, hist = [];
    rail.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
      moved = false; dragging = true; hist = []; S.vel = 0; S.kick = zItem ? S.kick : 0;
      rail.setPointerCapture(e.pointerId);
    });
    rail.addEventListener('pointermove', function (e) {
      if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 6) moved = true;
      if (zItem) { Z.x += dx; Z.y += dy; applyZoom(false); return; }
      if (base.length > 1) { S.off = wrap(S.off - dx); hist.push([performance.now(), -dx]); if (hist.length > 5) hist.shift(); }
    });
    function end(e) {
      if (!p) return;
      p = null; dragging = false;
      try { rail.releasePointerCapture(e.pointerId); } catch (x) {}
      var now = performance.now();
      if (!zItem && hist.length > 1 && now - hist[hist.length - 1][0] < 90 && !reduce) {
        var span = hist[hist.length - 1][0] - hist[0][0] || 1, sum = 0;
        for (var i = 1; i < hist.length; i++) sum += hist[i][1];
        S.vel = Math.max(-2.2, Math.min(2.2, sum / span));
      }
      // double click: zoom into that picture, or back out
      if (!moved && e.type === 'pointerup') {
        if (now - lastTap < 320) {
          if (zItem) resetZoom(true);
          else {
            var target = null, bd = 1e9;
            inst.forEach(function (it) {                // the picture under the pointer (nearest the middle wins)
              var r = it.box.getBoundingClientRect();
              if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && Math.abs(it.cx) < bd) { bd = Math.abs(it.cx); target = it; }
            });
            if (target) zoomAt(2.2, e.clientX, e.clientY, target);
          }
          lastTap = 0;
        } else lastTap = now;
      }
    }
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', end);
  }

  /* ---------- open ---------- */
  window.openGalleryViewer = function (list, index, words) {
    // only for gallery pictures (they have titles), and only on a desktop-style screen
    if (!desktop.matches || !list || !list.length || !list.every(function (s) { return s && s.title; })) return false;
    if (!V) build();
    var w = (words || WORDS) + ' ' + (words || WORDS) + ' ';
    Array.prototype.forEach.call(V.dlg.querySelectorAll('.gv-run'), function (n) { n.textContent = w + w; });
    opener = document.activeElement;
    set = list;
    base = set.map(function () { return { ratio: 0.8, w: 0, h: 0, x: 0 }; });
    S.copies = 0; S.shown = -1; S.vel = 0; S.kick = 0;
    V.rail.textContent = ''; inst = []; zItem = null;
    resetZoom(false);
    relayout(false);
    var start = Math.max(0, Math.min(list.length - 1, index || 0));
    S.off = list.length > 1 ? wrap(base[start].x + base[start].w / 2) : 0;   // start with the picture you selected in the middle
    V.dlg.querySelector('.gv-count').textContent = '';
    playing = !reduce; paintPlay();
    V.dlg.classList.remove('is-zoomed');
    if (!V.dlg.open) V.dlg.showModal();
    V.dlg.focus({ preventScroll: true });
    V.hint.classList.remove('gone');
    clearTimeout(hintTimer); hintTimer = setTimeout(function () { V.hint.classList.add('gone'); }, 5500);
    last = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
    return true;
  };
})();