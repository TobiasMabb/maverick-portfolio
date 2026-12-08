/* =====================================================================
   3D Designs: a small deck on the home page, and a full-screen viewer
   where a product mockup can be spun 360 degrees, zoomed and panned.

   Content comes from window.PORTFOLIO.designs (the admin page, "3D designs" tab).
   With no designs, this file does nothing and the section stays hidden.
   ===================================================================== */
(function () {
  'use strict';

  var P = window.PORTFOLIO || {};
  var list = (P.designs || []).filter(function (d) { return d && d.title && (d.cover || (d.frames && d.frames.length)); });
  var sec = document.getElementById('designs');
  if (!sec || !list.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 640px)');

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
  function svg(inner) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  var IC = {
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    minus: svg('<path d="M5 12h14"/>'),
    reset: svg('<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5"/>'),
    prev: svg('<path d="M15 6l-6 6 6 6"/>'),
    next: svg('<path d="M9 6l6 6-6 6"/>'),
    play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
    pause: svg('<path d="M8 5.5v13M16 5.5v13" stroke-width="2.6"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2" stroke-width="2.2"/>'),
    spin: svg('<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4"/>')
  };
  function ico(name, cls) { var s = h('span', { class: cls || 'dv-ico', 'aria-hidden': 'true' }); s.innerHTML = IC[name]; return s; }
  function views(d) { return d.frames && d.frames.length ? d.frames : [d.cover]; }
  function coverOf(d) { return d.cover || (d.frames && d.frames[0]) || ''; }
  function spinnable(d) { return d.frames && d.frames.length > 1; }

  /* ================= the deck on the page ================= */
  var body = sec.querySelector('.sec-body');
  var deck = h('div', { class: 'dk', role: 'group', 'aria-label': '3D designs' });
  var track = h('div', { class: 'dk-track' });
  var cur = 0;
  var cards = list.map(function (d, i) {
    var img = h('img', { src: coverOf(d), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });
    var c = h('button', { type: 'button', class: 'dk-card', 'aria-label': d.title + (d.kind ? ', ' + d.kind : '') + '. Open the 3D view.' }, [
      h('span', { class: 'dk-img' }, [h('span', { class: 'dk-floor', 'aria-hidden': 'true' }), img, spinnable(d) ? h('span', { class: 'dk-badge', text: '360°' }) : null]),
      h('span', { class: 'dk-t', text: d.title }),
      d.kind ? h('span', { class: 'dk-k', text: d.kind }) : null
    ]);
    c.addEventListener('click', function () {
      if (phone.matches || i === cur || list.length === 1) openViewer(i, c);
      else { cur = i; layout(); }
    });
    track.appendChild(c);
    return c;
  });
  var prevB = h('button', { type: 'button', class: 'dk-arrow dk-prev', 'aria-label': 'Previous design', onclick: function () { go(-1); } }, [ico('prev')]);
  var nextB = h('button', { type: 'button', class: 'dk-arrow dk-next', 'aria-label': 'Next design', onclick: function () { go(1); } }, [ico('next')]);
  var dots = h('div', { class: 'dk-dots' }, list.map(function (d, i) {
    return h('button', { type: 'button', class: 'dk-dot', 'aria-label': 'Show ' + d.title, onclick: function () { cur = i; layout(); } });
  }));
  deck.appendChild(track);
  if (list.length > 1) { deck.appendChild(prevB); deck.appendChild(nextB); deck.appendChild(dots); }
  body.appendChild(deck);

  function go(d) { cur = Math.max(0, Math.min(list.length - 1, cur + d)); layout(); }
  function layout() {
    cards.forEach(function (c, i) {
      var o = i - cur;
      c.style.setProperty('--o', o);
      c.style.setProperty('--a', Math.abs(o));
      c.classList.toggle('is-cur', o === 0);
      if (o === 0) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
    });
    Array.prototype.forEach.call(dots.children, function (d, i) { d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
    prevB.disabled = cur === 0; nextB.disabled = cur === list.length - 1;
  }
  deck.addEventListener('keydown', function (e) {
    if (phone.matches || list.length < 2) return;
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault(); go(d);
    cards[cur].focus();
  });
  layout();

  // the section and its menu link were hidden until there was something to show
  sec.hidden = false;
  var link = document.querySelector('.nav a[href="#designs"]');
  if (link) link.hidden = false;
  window.requestAnimationFrame(function () { window.dispatchEvent(new Event('resize')); });

  /* ================= the full-screen viewer ================= */
  var V = null;          // built on first open
  var idx = 0, opener = null;
  var S = null;          // state of the design on screen

  function build() {
    var dlg = h('dialog', { class: 'dv', 'aria-label': '3D viewer', tabindex: '-1' });
    var kind = h('span', { class: 'dv-kind' }), name = h('strong', { class: 'dv-name' });
    var infoBtn = h('button', { type: 'button', class: 'dv-btn dv-infobtn', 'aria-label': 'Details', 'aria-pressed': 'true' }, [ico('info')]);
    var closeBtn = h('button', { type: 'button', class: 'dv-btn dv-close', 'aria-label': 'Close the 3D view' }, [ico('close')]);
    var top = h('header', { class: 'dv-top' }, [h('div', { class: 'dv-ttl' }, [kind, name]), h('div', { class: 'dv-acts' }, [infoBtn, closeBtn])]);

    var canvas = h('canvas', { class: 'dv-cv' });
    var view = h('div', { class: 'dv-view' }, [canvas]);
    var floor = h('div', { class: 'dv-floor', 'aria-hidden': 'true' });
    var hint = h('div', { class: 'dv-hint', 'aria-hidden': 'true' }, [ico('spin'), h('span', { class: 'dv-hint-t' })]);
    var load = h('div', { class: 'dv-load', role: 'status' });
    var stage = h('div', { class: 'dv-stage', tabindex: '0' }, [floor, view, hint, load]);

    var scrub = h('input', { type: 'range', class: 'dv-scrub', min: '0', max: '23', step: '1', value: '0', 'aria-label': 'Rotate the design' });
    var zOut = h('button', { type: 'button', class: 'dv-btn', 'aria-label': 'Zoom out' }, [ico('minus')]);
    var zIn = h('button', { type: 'button', class: 'dv-btn', 'aria-label': 'Zoom in' }, [ico('plus')]);
    var zReset = h('button', { type: 'button', class: 'dv-btn', 'aria-label': 'Reset the view' }, [ico('reset')]);
    var dPrev = h('button', { type: 'button', class: 'dv-btn dv-dprev', 'aria-label': 'Previous design' }, [ico('prev')]);
    var play = h('button', { type: 'button', class: 'dv-btn dv-play', 'aria-label': 'Pause the spin' }, [ico('pause')]);
    var dNext = h('button', { type: 'button', class: 'dv-btn dv-dnext', 'aria-label': 'Next design' }, [ico('next')]);
    var bar = h('div', { class: 'dv-bar' }, [dPrev, zOut, zIn, zReset, play, dNext]);
    var ctl = h('div', { class: 'dv-ctl' }, [scrub, bar]);

    var thumbs = h('div', { class: 'dv-thumbs', role: 'group', 'aria-label': 'Other designs' });
    var main = h('div', { class: 'dv-main' }, [top, stage, ctl, thumbs]);

    var grab = h('button', { type: 'button', class: 'dv-grab', 'aria-label': 'Show details', 'aria-expanded': 'false' }, [h('span', { class: 'dv-bar-h', 'aria-hidden': 'true' })]);
    var sKind = h('p', { class: 'dv-i-kind' }), sName = h('h2', { class: 'dv-i-name' });
    var sBody = h('div', { class: 'dv-i-body' });
    var info = h('aside', { class: 'dv-info', 'aria-label': 'About this design' }, [grab, h('div', { class: 'dv-i-in' }, [sKind, sName, sBody])]);
    dlg.appendChild(main); dlg.appendChild(info);
    document.body.appendChild(dlg);

    V = { dlg: dlg, kind: kind, name: name, infoBtn: infoBtn, closeBtn: closeBtn, stage: stage, view: view, canvas: canvas, ctx: canvas.getContext('2d'), floor: floor, hint: hint,
      load: load, scrub: scrub, zOut: zOut, zIn: zIn, zReset: zReset, dPrev: dPrev, dNext: dNext, play: play, thumbs: thumbs, info: info, grab: grab,
      sKind: sKind, sName: sName, sBody: sBody, ctl: ctl };
    wire();
  }

  /* ---------- state for one design ---------- */
  function newState(d) {
    var src = views(d);
    return {
      d: d, n: src.length, items: src.map(function (u) { return { src: u, img: null, ok: false }; }), cover: null,
      pos: 0, vel: 0, auto: false, scale: 1, tx: 0, ty: 0, drawn: -1, loaded: 0, gen: ++genN, touched: false
    };
  }
  var genN = 0;

  function open(i, from) {
    if (!V) build();
    opener = from || opener;
    show(i);
    if (!V.dlg.open) {
      V.dlg.classList.toggle('info-open', !phone.matches);
      syncInfoBtn();
      V.dlg.showModal();
    }
    V.dlg.focus({ preventScroll: true });
    startLoop();
  }
  window.openDesign = function (id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { open(i); return true; }
    return false;
  };
  function openViewer(i, from) { open(i, from); }

  function show(i) {
    idx = (i + list.length) % list.length;
    var d = list[idx];
    S = newState(d);
    V.kind.textContent = d.kind || '3D design';
    V.name.textContent = d.title;
    V.dlg.setAttribute('aria-label', d.title + ', 3D viewer');
    var can = spinnable(d);
    V.dlg.classList.toggle('is-flat', !can);
    V.stage.setAttribute('aria-label', d.title + '. ' + (can ? 'Drag to spin. ' : 'Drag to move. ') + 'Pinch or scroll to zoom. Arrow keys rotate, plus and minus zoom.');
    V.scrub.max = String(Math.max(0, S.n - 1)); V.scrub.value = '0';
    V.scrub.hidden = !can;
    V.hint.querySelector('.dv-hint-t').textContent = can ? 'Drag to spin' : 'Drag to move, pinch to zoom';
    V.hint.classList.remove('gone');
    V.play.hidden = !can;
    var many = list.length > 1;
    V.dPrev.hidden = !many; V.dNext.hidden = !many; V.thumbs.hidden = !many;
    thumbsFor();
    infoFor(d);
    applyView();
    // cover first (it is already cached from the deck), then the frames
    var c = new Image(); var gen = S.gen; var st = S;
    c.onload = function () { if (S === st) { st.cover = c; st.drawn = -1; paint(); } };
    c.src = coverOf(d);
    loadFrames(S);
    S.auto = can && !reduce;
    setPlayUi();
    paint();
  }

  function thumbsFor() {
    V.thumbs.textContent = '';
    list.forEach(function (d, i) {
      var b = h('button', { type: 'button', class: 'dv-th', 'aria-label': d.title, 'aria-current': i === idx ? 'true' : 'false' }, [h('img', { src: coverOf(d), alt: '', draggable: 'false' })]);
      b.addEventListener('click', function () { if (i !== idx) show(i); });
      V.thumbs.appendChild(b);
    });
  }

  function infoFor(d) {
    V.sKind.textContent = d.kind || '3D design';
    V.sName.textContent = d.title;
    V.sBody.textContent = '';
    String(d.story || '').split(/\n{2,}|\r\n\r\n/).map(function (t) { return t.trim(); }).filter(Boolean).forEach(function (t) { V.sBody.appendChild(h('p', { class: 'dv-i-p', text: t })); });
    var rows = [['Made with', d.tools], ['Size', d.size], ['Material', d.material]].filter(function (r) { return r[1] && String(r[1]).trim(); });
    if (rows.length) {
      V.sBody.appendChild(h('dl', { class: 'dv-i-dl' }, rows.reduce(function (a, r) { a.push(h('dt', { text: r[0] })); a.push(h('dd', { text: r[1] })); return a; }, [])));
    }
    var proj = d.related && (P.projects || []).filter(function (p) { return p.id === d.related; })[0];
    if (proj) {
      V.sBody.appendChild(h('button', {
        type: 'button', class: 'dv-i-cta', 'aria-label': 'Open the project: ' + proj.title,
        onclick: function () { closeViewer(true); setTimeout(function () { location.hash = 'project-' + proj.id; }, 60); }
      }, ['Open the project']));
    }
  }

  /* ---------- frames ---------- */
  function loadFrames(st) {
    var order = [], i;
    for (i = 0; i < st.n; i += 4) order.push(i);
    for (i = 0; i < st.n; i++) if (i % 4) order.push(i);
    var next = 0, active = 0, MAX = 3;
    function pump() {
      while (active < MAX && next < order.length && st.gen === genN) {
        (function (k) {
          var it = st.items[k], im = new Image();
          active++;
          im.decoding = 'async';
          im.onload = im.onerror = function (ev) {
            active--;
            if (st.gen !== genN) return;
            if (ev && ev.type === 'load') { it.img = im; it.ok = true; }
            st.loaded++;
            progress(st);
            pump();
          };
          im.src = it.src;
        })(order[next++]);
      }
    }
    progress(st);
    pump();
  }
  function progress(st) {
    if (st !== S) return;
    st.drawn = -1;
    if (st.n > 1 && st.loaded < st.n) {
      V.load.textContent = 'Loading the 360° view ' + Math.round(st.loaded / st.n * 100) + '%';
      V.load.classList.add('on');
    } else V.load.classList.remove('on');
    paint();
  }
  function frameAt(i) {
    // the closest picture that has arrived
    for (var d = 0; d < S.n; d++) {
      var a = S.items[(i + d) % S.n], b = S.items[(i - d + S.n * 2) % S.n];
      if (a.ok) return a.img;
      if (b.ok) return b.img;
    }
    return S.cover;
  }
  function paint() {
    if (!S || !V) return;
    var i = ((Math.round(S.pos) % S.n) + S.n) % S.n;
    if (i === S.drawn) return;
    var im = frameAt(i);
    if (!im) return;
    S.drawn = i;
    var w = im.naturalWidth, hh = im.naturalHeight;
    if (!w) return;
    if (V.canvas.width !== w || V.canvas.height !== hh) { V.canvas.width = w; V.canvas.height = hh; }
    V.ctx.clearRect(0, 0, w, hh);
    V.ctx.drawImage(im, 0, 0, w, hh);
    if (+V.scrub.value !== i) V.scrub.value = String(i);
  }

  /* ---------- zoom and pan ---------- */
  function clampPan() {
    var r = V.stage.getBoundingClientRect();
    var mx = (S.scale - 1) * r.width / 2, my = (S.scale - 1) * r.height / 2;
    S.tx = Math.max(-mx, Math.min(mx, S.tx));
    S.ty = Math.max(-my, Math.min(my, S.ty));
  }
  function applyView() {
    clampPan();
    V.view.style.transform = 'translate3d(' + S.tx.toFixed(1) + 'px,' + S.ty.toFixed(1) + 'px,0) scale(' + S.scale.toFixed(3) + ')';
    V.dlg.classList.toggle('is-zoomed', S.scale > 1.02);
    V.zReset.disabled = S.scale <= 1.02 && Math.abs(S.tx) < 1 && Math.abs(S.ty) < 1;
    V.zOut.disabled = S.scale <= 1.001;
    V.zIn.disabled = S.scale >= 3 - 0.001;
  }
  function zoomAt(f, cx, cy) {
    var r = V.stage.getBoundingClientRect();
    var px = cx - (r.left + r.width / 2), py = cy - (r.top + r.height / 2);
    var s2 = Math.max(1, Math.min(3, S.scale * f));
    var k = s2 / S.scale;
    S.tx = px - (px - S.tx) * k; S.ty = py - (py - S.ty) * k;
    S.scale = s2;
    if (s2 === 1) { S.tx = 0; S.ty = 0; }
    applyView();
  }
  function zoomCenter(f) { var r = V.stage.getBoundingClientRect(); zoomAt(f, r.left + r.width / 2, r.top + r.height / 2); }
  function resetView() { S.scale = 1; S.tx = 0; S.ty = 0; animateReset(); }
  function animateReset() {
    V.view.classList.add('ease');
    applyView();
    setTimeout(function () { V.view.classList.remove('ease'); }, 260);
  }

  /* ---------- motion loop: momentum and the slow auto spin ---------- */
  var raf = 0, last = 0;
  function startLoop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(t) {
    raf = 0;
    if (!V || !V.dlg.open || !S) return;
    var dt = Math.min(48, t - last); last = t;
    if (!S.dragging) {
      if (Math.abs(S.vel) > 0.0002) {
        S.pos += S.vel * dt;
        S.vel *= Math.pow(0.94, dt / 16.7);
      } else {
        S.vel = 0;
        if (S.auto && S.n > 1) S.pos += (S.n / 11000) * dt;
      }
      paint();
    }
    raf = requestAnimationFrame(tick);
  }
  function setPlayUi() {
    V.play.innerHTML = '';
    V.play.appendChild(ico(S.auto ? 'pause' : 'play'));
    V.play.setAttribute('aria-label', S.auto ? 'Pause the spin' : 'Start the spin');
  }
  function stopAuto() { if (S.auto) { S.auto = false; setPlayUi(); } }
  function hideHint() { if (!S.touched) { S.touched = true; V.hint.classList.add('gone'); } }
  function step(n) { stopAuto(); hideHint(); S.vel = 0; S.pos = Math.round(S.pos) + n; paint(); }

  /* ---------- pointer handling ---------- */
  var ptrs = {};   // active pointers on the stage
  var lastTap = { t: 0, x: 0, y: 0 };
  function count() { return Object.keys(ptrs).length; }
  function two() { var k = Object.keys(ptrs); return [ptrs[k[0]], ptrs[k[1]]]; }

  function wire() {
    var st = V.stage;
    st.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      st.setPointerCapture(e.pointerId);
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() };
      stopAuto(); hideHint();
      S.vel = 0;
      S.dragging = true; S.hist = [];
      V.dlg.classList.add('dragging');
      if (count() === 2) { var p = two(); S.pd = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); S.pm = [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2]; }
    });
    st.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId];
      if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (count() === 2) {
        var q = two(), dist = Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y), mid = [(q[0].x + q[1].x) / 2, (q[0].y + q[1].y) / 2];
        if (S.pd > 0) zoomAt(dist / S.pd, mid[0], mid[1]);
        S.tx += mid[0] - S.pm[0]; S.ty += mid[1] - S.pm[1];
        S.pd = dist; S.pm = mid; applyView();
        return;
      }
      if (S.scale > 1.02 || S.n < 2) {                  // zoomed in, or a single picture: move it
        S.tx += dx; S.ty += dy; applyView();
      } else {                                          // spin
        var W = V.stage.clientWidth || 600;
        var perPx = S.n / Math.max(320, W * 0.9);
        S.pos -= dx * perPx;
        S.hist.push([performance.now(), -dx * perPx]);
        if (S.hist.length > 5) S.hist.shift();
        paint();
      }
    });
    function end(e) {
      var p = ptrs[e.pointerId];
      if (!p) return;
      delete ptrs[e.pointerId];
      try { st.releasePointerCapture(e.pointerId); } catch (x) {}
      var now = performance.now();
      // a quick tap: two in a row zoom in or back out
      if (e.type === 'pointerup' && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8 && now - p.t0 < 300 && count() === 0) {
        if (now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 36) {
          if (S.scale > 1.02) resetView(); else { V.view.classList.add('ease'); zoomAt(2.2, e.clientX, e.clientY); setTimeout(function () { V.view.classList.remove('ease'); }, 260); }
          lastTap.t = 0;
        } else lastTap = { t: now, x: e.clientX, y: e.clientY };
      }
      if (count() === 1) {                               // one finger stays down: carry on from there
        var k = Object.keys(ptrs)[0]; ptrs[k].x0 = ptrs[k].x; ptrs[k].y0 = ptrs[k].y;
      }
      if (count() === 0) {
        S.dragging = false;
        V.dlg.classList.remove('dragging');
        var hs = S.hist || [];
        if (hs.length > 1 && now - hs[hs.length - 1][0] < 90 && !reduce && S.scale <= 1.02) {
          var span = hs[hs.length - 1][0] - hs[0][0] || 1, sum = 0;
          for (var i = 1; i < hs.length; i++) sum += hs[i][1];
          S.vel = Math.max(-0.05, Math.min(0.05, sum / span));
        }
        S.hist = [];
        startLoop();
      }
    }
    st.addEventListener('pointerup', end);
    st.addEventListener('pointercancel', end);
    st.addEventListener('wheel', function (e) {
      e.preventDefault();
      stopAuto(); hideHint();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
    }, { passive: false });

    V.zIn.addEventListener('click', function () { zoomCenter(1.4); });
    V.zOut.addEventListener('click', function () { zoomCenter(1 / 1.4); });
    V.zReset.addEventListener('click', resetView);
    V.play.addEventListener('click', function () { S.auto = !S.auto; if (S.auto) { hideHint(); S.vel = 0; } setPlayUi(); startLoop(); });
    V.dPrev.addEventListener('click', function () { show(idx - 1); });
    V.dNext.addEventListener('click', function () { show(idx + 1); });
    V.scrub.addEventListener('input', function () { stopAuto(); hideHint(); S.vel = 0; S.pos = +V.scrub.value; paint(); });
    V.closeBtn.addEventListener('click', function () { closeViewer(); });
    V.infoBtn.addEventListener('click', function () { toggleInfo(); });
    V.dlg.addEventListener('close', function () {
      if (S) S.gen = ++genN;                              // stop loading pictures nobody will see
      ptrs = {};
      if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (x) {} }
    });
    V.dlg.addEventListener('click', function (e) { if (e.target === V.dlg) closeViewer(); });
    window.addEventListener('resize', function () { if (V.dlg.open) applyView(); });

    // bottom sheet on phones: tap or flick the handle
    var gy = null;
    V.grab.addEventListener('pointerdown', function (e) { gy = e.clientY; V.grab.setPointerCapture(e.pointerId); });
    V.grab.addEventListener('pointerup', function (e) {
      if (gy === null) return;
      var dy = e.clientY - gy; gy = null;
      if (Math.abs(dy) < 10) toggleInfo(); else toggleInfo(dy < 0);
    });
    V.grab.addEventListener('pointercancel', function () { gy = null; });
    V.grab.addEventListener('click', function (e) { if (e.detail === 0) toggleInfo(); });   // keyboard

    V.dlg.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (tag === 'INPUT') return;                      // the slider handles its own arrows
        e.preventDefault(); step(e.key === 'ArrowRight' ? (e.shiftKey ? 4 : 1) : (e.shiftKey ? -4 : -1));
      } else if (e.key === '+' || e.key === '=') { zoomCenter(1.4); }
      else if (e.key === '-' || e.key === '_') { zoomCenter(1 / 1.4); }
      else if (e.key === '0') { resetView(); }
      else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'INPUT') { e.preventDefault(); if (!V.play.hidden) V.play.click(); }
      else if ((e.key === 'i' || e.key === 'I') && tag !== 'INPUT') { toggleInfo(); }
    });
  }

  function syncInfoBtn() {
    var on = V.dlg.classList.contains('info-open');
    V.infoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    V.grab.setAttribute('aria-expanded', on ? 'true' : 'false');
    V.grab.setAttribute('aria-label', on ? 'Hide details' : 'Show details');
  }
  function toggleInfo(force) {
    var on = typeof force === 'boolean' ? force : !V.dlg.classList.contains('info-open');
    V.dlg.classList.toggle('info-open', on);
    syncInfoBtn();
    window.requestAnimationFrame(function () { if (S) applyView(); });
  }
  function closeViewer(skipFocus) {
    if (!V || !V.dlg.open) return;
    if (skipFocus) opener = null;
    V.dlg.close();
  }
})();