/* =====================================================================
   Rework layer (desktop): the small scripted parts of the new look.
     - counters beside the menu links (Projects 8)
     - Cards / Index view for the projects, with a preview
     - Visual / Details switch
     - captioned photo fragments in About (from data.js "fragments")
     - viewfinder cursor (mouse only)
   Phones and touch screens are left alone. To remove all of it, delete the rework.js line in index.html.
   ===================================================================== */
(function () {
  'use strict';

  var DESKTOP = window.matchMedia('(min-width: 861px)');
  var FINE = window.matchMedia('(hover: hover) and (pointer: fine)');
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function has(s) { return typeof s === 'string' && s.trim() !== ''; }
  function P() { return window.PORTFOLIO || {}; }

  /* ---------- counters next to the menu links ---------- */
  function counters() {
    var d = P();
    var map = {
      '#projects': (d.projects || []).length,
      '#designs': (d.designs || []).length,
      '#gallery': ((d.gallery && d.gallery.items) || []).length
    };
    Object.keys(map).forEach(function (href) {
      var a = $('.nav a[href="' + href + '"]');
      if (!a) return;
      var old = $('.rw-n', a);
      if (old) old.remove();
      if (map[href] > 0) a.insertBefore(el('sup', 'rw-n', String(map[href])), a.querySelector('svg'));
    });
  }

  /* ---------- projects: Cards / Index ---------- */
  function projectByTitle(t) {
    var all = P().projects || [];
    for (var i = 0; i < all.length; i++) if (all[i].title === t) return all[i];
    return null;
  }
  function coverOf(p) { var s = p && (p.screenshots || [])[0]; return s && has(s.src) ? s.src : ''; }
  function monogram(title) {
    var w = String(title).split(/\s+/).filter(function (x) { return x.length > 2 && !/^(for|and|the|of)$/i.test(x); });
    return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : String(title).slice(0, 2)).toUpperCase();
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function projectsIndex() {
    var panel = $('#project-panel'), grid = $('#project-grid'), tabs = $('#project-tabs');
    if (!panel || !grid || !tabs || $('.rw-idx')) return;

    // a bar that holds the category tabs and the Cards / Index switch
    var bar = el('div', 'rw-bar');
    tabs.parentNode.insertBefore(bar, tabs);
    bar.appendChild(tabs);
    var view = el('div', 'rw-view');
    view.setAttribute('role', 'group'); view.setAttribute('aria-label', 'How to show the projects');
    var bIdx = el('button', null, 'Index'), bCards = el('button', null, 'Cards');
    bIdx.type = bCards.type = 'button';
    view.appendChild(bIdx); view.appendChild(bCards);
    bar.appendChild(view);

    function setView(v) {
      root.setAttribute('data-view', v);
      bIdx.setAttribute('aria-pressed', v === 'index' ? 'true' : 'false');
      bCards.setAttribute('aria-pressed', v === 'cards' ? 'true' : 'false');
      store('maverick-view', v);
    }
    bIdx.addEventListener('click', function () { setView('index'); });
    bCards.addEventListener('click', function () { setView('cards'); });
    setView(store('maverick-view') === 'cards' ? 'cards' : 'index');

    // the index: a list on the left, a preview on the right
    var idx = el('div', 'rw-idx');
    var list = el('ol', 'rw-list');
    var pv = el('aside', 'rw-pv');
    pv.setAttribute('aria-label', 'Preview of the highlighted project');
    idx.appendChild(list); idx.appendChild(pv);
    panel.insertBefore(idx, grid);

    var rows = [];
    function openByTitle(t) {
      var b = $$('#project-grid .card-open').filter(function (x) { return x.textContent.trim() === t; })[0];
      if (b) b.click();
    }
    function show(i) {
      var r = rows[i];
      if (!r) return;
      rows.forEach(function (x, j) { x.btn.classList.toggle('on', j === i); });
      var p = r.p, cover = coverOf(p);
      pv.textContent = '';
      pv.appendChild(el('div', 'pv-k', '[ ' + pad(i + 1) + ' ]  Preview'));
      var box = el('div', 'pv-img');
      if (cover) {
        var im = el('img'); im.src = cover; im.alt = ''; im.loading = 'lazy';
        im.onerror = function () { box.textContent = ''; box.appendChild(el('span', null, monogram(r.title))); };
        box.appendChild(im);
      } else box.appendChild(el('span', null, monogram(r.title)));
      pv.appendChild(box);
      var row = el('div', 'pv-row');
      row.appendChild(el('span', null, r.title));
      row.appendChild(el('span', null, (p && p.stack ? p.stack.slice(0, 3).join(', ') : '')));
      pv.appendChild(row);
      var go = el('button', 'pv-go'); go.type = 'button';
      go.appendChild(document.createTextNode('Open the project '));
      go.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>');
      go.addEventListener('click', function () { openByTitle(r.title); });
      pv.appendChild(go);
    }
    function build() {
      list.textContent = ''; rows = [];
      var titles = $$('#project-grid .card-open').map(function (b) { return b.textContent.trim(); });
      idx.hidden = !titles.length;
      titles.forEach(function (t, i) {
        var p = projectByTitle(t);
        var li = el('li');
        var b = el('button', 'rw-row'); b.type = 'button';
        b.appendChild(el('span', 'ix', '[ ' + pad(i + 1) + ' ]'));
        b.appendChild(el('span', 'tt', t));
        var tg = el('span', 'tg');
        if (p && has(p.tag)) tg.appendChild(el('span', null, p.tag));
        ((p && p.stack) || []).slice(0, 2).forEach(function (s) { tg.appendChild(el('span', null, s)); });
        b.appendChild(tg);
        b.appendChild(el('span', 'yr', p && p.year ? String(p.year) : ''));
        b.addEventListener('mouseenter', function () { show(i); });
        b.addEventListener('focus', function () { show(i); });
        b.addEventListener('click', function () { openByTitle(t); });
        li.appendChild(b); list.appendChild(li);
        rows.push({ btn: b, p: p, title: t });
      });
      if (rows.length) show(0);
    }
    build();
    var pending = 0;
    new MutationObserver(function () {
      if (pending) return;
      pending = requestAnimationFrame(function () { pending = 0; build(); });
    }).observe(grid, { childList: true });
  }

  /* ---------- Visual / Details ---------- */
  function modeSwitch() {
    var box = $('.rw-mode');
    if (!box) return;
    function set(m) {
      root.setAttribute('data-mode', m);
      $$('button', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === m ? 'true' : 'false'); });
      store('maverick-mode', m);
    }
    $$('button', box).forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-mode')); }); });
    set(store('maverick-mode') === 'visual' ? 'visual' : 'details');
  }

  /* ---------- captioned photo fragments in About ---------- */
  function fragments() {
    var list = (P().fragments || []).filter(function (f) { return f && has(f.src); }).slice(0, 3);
    var body = $('#about .sec-body');
    if (!list.length || !body || $('.rw-frags')) return;
    var wrap = el('div', 'rw-frags');
    list.forEach(function (f) {
      var fig = el('figure');
      var im = el('img'); im.src = f.src; im.alt = f.caption || ''; im.loading = 'lazy';
      im.onerror = function () { fig.remove(); };
      fig.appendChild(im);
      if (has(f.caption)) fig.appendChild(el('figcaption', null, f.caption));
      wrap.appendChild(fig);
    });
    body.insertBefore(wrap, body.firstChild);
  }

  /* ---------- viewfinder cursor ---------- */
  function cursor() {
    if (!FINE.matches || REDUCE.matches) return;
    var c = el('div', 'rw-vf');
    c.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 4; i++) c.appendChild(el('i'));
    document.body.appendChild(c);
    var tx = -100, ty = -100, x = -100, y = -100, running = false, visible = false;
    var HOT = 'a, button, [role="tab"], .card, .gb-it, .dk-card, .rw-row, input, summary, .social, .thumb, .shot';
    function loop() {
      x += (tx - x) * .22; y += (ty - y) * .22;
      c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(tx - x) > .1 || Math.abs(ty - y) > .1) requestAnimationFrame(loop); else running = false;
    }
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!visible) { visible = true; x = tx; y = ty; c.classList.add('on'); }
      c.classList.toggle('big', !!(e.target.closest && e.target.closest(HOT)));
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { visible = false; c.classList.remove('on'); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { visible = false; c.classList.remove('on'); } });
  }

  /* ---------- start once the page content has been drawn ---------- */
  function init() {
    if (!DESKTOP.matches) {
      // on a narrow screen nothing is changed; if the window is widened later, start then
      DESKTOP.addEventListener('change', function (e) { if (e.matches && !init.done) init(); });
      return;
    }
    if (init.done) return;
    init.done = true;
    counters(); projectsIndex(); modeSwitch(); fragments(); cursor();
    // the 3D Designs link and the data can arrive a little later
    setTimeout(counters, 1500); setTimeout(counters, 4000);
  }
  var tries = 0;
  var t = setInterval(function () {
    var ready = $('#skills-list') && $('#skills-list').children.length > 0;
    if (ready || ++tries > 60) { clearInterval(t); init(); }
  }, 150);
})();