/* =====================================================================
   Site behaviour. Content lives in data.js, so you rarely need to edit this file.
   ===================================================================== */
(function () {
  'use strict';

  var D = window.PORTFOLIO || {};
  // a project or certificate saved in the database without text gets the written text from data.js
  (function () {
    var F = window.PORTFOLIO_DEFAULTS || { details: {}, story: {} };
    (D.projects || []).forEach(function (p) {
      var key = F.details[p.id] ? p.id : null;
      // the database may use other ids, so also match on the project's name
      (F.match || []).forEach(function (m) { if (!key && new RegExp(m[0], 'i').test(p.title + ' ' + p.id)) key = m[1]; });
      if (!key) return;
      if (!p.details && F.details[key]) p.details = F.details[key];
      // only when the database has no problem/outcome columns yet (once they exist, what you saved is used)
      if (p.problem === undefined && p.outcome === undefined && F.facts && F.facts[key]) { p.problem = F.facts[key].problem; p.outcome = F.facts[key].outcome; }
    });
    (D.achievements || []).concat(D.training || []).forEach(function (c) { if (!c.story && F.story[c.id]) c.story = F.story[c.id]; });
  })();
  var root = document.documentElement;

  /* ---------- small helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function has(v) { return typeof v === 'string' && v.trim() !== ''; }

  // Builds an element. Text is always set as text, never as HTML.
  function h(tag, attrs, kids) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === false || v === null || v === undefined) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    (kids || []).forEach(function (kid) {
      if (kid === null || kid === undefined || kid === false) return;
      node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    });
    return node;
  }

  /* ---------- icons ---------- */
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  }
  var ICONS = {
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    'chev-left': svg('<path d="M15 5l-7 7 7 7"/>'),
    'chev-right': svg('<path d="M9 5l7 7-7 7"/>'),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    external: svg('<path d="M7 17L17 7M8 7h9v9"/>'),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
    file: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
    image: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 9"/>'),
    folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
    phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    pin: svg('<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    code: svg('<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>'),
    facebook: svg('<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>'),
    instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>'),
    linkedin: svg('<path d="M7 10v10M7 6.5v.01M11 20v-6a3 3 0 0 1 6 0v6M11 10v10"/>')
  };
  function icon(name) {
    var s = document.createElement('span');
    s.className = 'ico';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || '';
    return s;
  }
  $$('[data-icon]').forEach(function (n) { n.appendChild(icon(n.getAttribute('data-icon'))); });

  /* ---------- theme (opens light, remembers the choice; the first paint is set by a small script in index.html) ---------- */
  (function () {
    var btn = $('#theme');
    var bar = $('#theme-color');
    function paintBar(mode) { if (bar) bar.setAttribute('content', mode === 'light' ? '#f1f1f1' : '#050505'); }
    paintBar(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      paintBar(next);
      try { localStorage.setItem('maverick-theme-v2', next); } catch (e) {}
    });
  })();

  /* ---------- toast and copy ---------- */
  var toastEl = $('#toast');
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function copyText(text, label) {
    function done() { toast(label + ' copied'); }
    function fallback() {
      var ta = h('textarea', { 'aria-hidden': 'true', style: 'position:fixed;top:0;left:0;opacity:0' });
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Press Ctrl+C to copy'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  /* ---------- hero: resume, counts, year ---------- */
  $('#resume').addEventListener('click', function () {
    if (D.resume && has(D.resume.url)) window.open(D.resume.url, '_blank', 'noopener');
    else toast('Resume file coming soon.');
  });
  $('#year').textContent = String(new Date().getFullYear());

  /* ---------- hero: primary contacts (taken from your Socials: first email, GitHub or code link, and phone) ---------- */
  function renderContactStrip() {
    var box = $('#contact-strip');
    var picked = [];
    ['mail', 'code', 'phone'].forEach(function (ic) {
      var hit = (D.socials || []).filter(function (s) { return s.icon === ic && has(s.href) && has(s.value); })[0];
      if (hit) picked.push(hit);
    });
    if (!picked.length) { box.hidden = true; return; }
    picked.forEach(function (s) {
      var external = /^https?:/.test(s.href);
      box.appendChild(h('li', null, [
        h('a', {
          class: 'contact', href: s.href,
          target: external ? '_blank' : null, rel: external ? 'noopener' : null
        }, [
          icon(s.icon),
          h('span', { class: 'c-text' }, [
            h('span', { class: 'c-label', text: s.label }),
            h('span', { class: 'c-value', text: s.value })
          ])
        ])
      ]));
    });
  }

  /* ---------- work experience ---------- */
  function renderEducation() {
    var ul = $('#education-list');
    if (!ul) return;
    var items = D.education || [];
    if (!items.length) { var hd = ul.previousElementSibling; if (hd) hd.remove(); ul.remove(); return; }
    items.forEach(function (e) {
      ul.appendChild(h('li', null, [
        h('div', { class: 'edu-main' }, [
          h('strong', { text: e.school }),
          has(e.program) ? h('span', { class: 'edu-prog', text: e.program }) : null
        ]),
        h('div', { class: 'edu-side' }, [
          has(e.years) ? h('span', { class: 'edu-years', text: e.years }) : null,
          has(e.place) ? h('span', { class: 'edu-place', text: e.place }) : null
        ])
      ]));
    });
  }

  // two slow rows of skill names under the hero, moving in opposite directions
  function renderSkillStrip() {
    var box = $('#skill-strip');
    if (!box) return;
    var names = [];
    (D.skills || []).forEach(function (g) { (g.items || []).forEach(function (n) { if (names.indexOf(n) === -1) names.push(n); }); });
    if (names.length < 4) return;
    var rows = [[], []];
    names.forEach(function (n, i) { rows[i % 2].push(n); });
    rows.forEach(function (list, r) {
      var track = h('span', { class: 'ss-track' + (r ? ' rev' : '') }, []);
      // four copies, so the track is always longer than the screen and the loop never shows an end; --n doubles so the speed stays the same
      track.style.setProperty('--n', list.length * 2);
      for (var copy = 0; copy < 4; copy++) {
        list.forEach(function (n) {
          var el = h('span', { class: 'ss-item', text: n });
          if (copy) el.setAttribute('aria-hidden', 'true');
          track.appendChild(el);
        });
      }
      box.appendChild(h('span', { class: 'ss-row' }, [ track ]));
    });
    box.removeAttribute('aria-label'); // the visible skill names are the link's name
    box.hidden = false;
  }

  function renderJourney() {
    var ol = $('#journey-list');
    if (!ol) return;
    var items = D.journey || [];
    if (!items.length) { var hd = ol.previousElementSibling; if (hd) hd.remove(); ol.remove(); return; }
    items.forEach(function (e) {
      ol.appendChild(h('li', null, [
        h('span', { class: 'tl-year', text: e.year }),
        h('div', { class: 'tl-body' }, [
          h('strong', { text: e.title }),
          has(e.place) ? h('span', { class: 'org', text: e.place }) : null,
          has(e.text) ? h('p', { text: e.text }) : null
        ])
      ]));
    });
  }

  function renderExperience() {
    var box = $('#experience-list');
    var mq = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;
    // on a phone each job is a small card (role and company); tap it to see the place, dates and what you did
    function sync() {
      var phone = !!(mq && mq.matches);
      $$('.job-toggle', box).forEach(function (b) {
        b.disabled = !phone;
        b.setAttribute('aria-expanded', phone ? String(b.parentNode.classList.contains('open')) : 'true');
      });
    }
    (D.experience || []).forEach(function (j, i) {
      var chev = h('span', { class: 'job-chev', 'aria-hidden': 'true' });
      chev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
      var toggle = h('button', { type: 'button', class: 'job-toggle', 'aria-expanded': 'false', 'aria-controls': 'job-more-' + i }, [
        h('strong', { class: 'role', text: j.role }),
        h('span', { class: 'org', text: j.company }),
        has(j.place) ? h('span', { class: 'meta', text: j.place }) : null,
        chev
      ]);
      var art = h('article', { class: 'job' }, [
        toggle,
        h('div', { class: 'job-more', id: 'job-more-' + i }, [
          h('div', { class: 'job-more-in' }, [
            h('span', { class: 'when', text: j.start + ' \u2013 ' + j.end }),
            h('ul', { class: 'bullets' }, (j.bullets || []).map(function (b) { return h('li', { text: b }); }))
          ])
        ])
      ]);
      toggle.addEventListener('click', function () { art.classList.toggle('open'); sync(); });
      box.appendChild(art);
    });
    sync();
    if (mq) { if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync); }
  }

  /* ---------- image viewer (lightbox) ---------- */
  var lb = $('#lightbox');
  var lbImg = $('#lb-img');
  var lbCap = $('#lb-cap');
  var lbMissing = $('#lb-missing');
  var lbPrev = $('#lb-prev');
  var lbNext = $('#lb-next');
  var lbSet = [];
  var lbIndex = 0;

  function usable(images) {
    return (images || []).filter(function (i) { return i && has(i.src); });
  }
  function showLightboxImage() {
    var it = lbSet[lbIndex];
    lbMissing.hidden = true;
    lbImg.hidden = false;
    lbImg.onerror = function () {
      lbImg.hidden = true;
      lbMissing.hidden = false;
      lbMissing.textContent = 'This image could not be loaded. Check the file path in data.js: ' + it.src;
    };
    lbImg.src = it.src;
    lbImg.alt = it.caption || '';
    lbCap.textContent = (it.caption || '') + (lbSet.length > 1 ? '  (' + (lbIndex + 1) + ' of ' + lbSet.length + ')' : '');
    lbPrev.hidden = lbSet.length < 2;
    lbNext.hidden = lbSet.length < 2;
  }
  function openLightbox(set, index) {
    // gallery pictures open in the desktop viewer (js/gallery-viewer.js) when it is there
    if (window.openGalleryViewer && window.openGalleryViewer(set, index || 0)) return;
    lbSet = set;
    lbIndex = index || 0;
    showLightboxImage();
    if (!lb.open) lb.showModal();
  }
  function stepLightbox(d) {
    lbIndex = (lbIndex + d + lbSet.length) % lbSet.length;
    showLightboxImage();
  }
  $('#lb-close').addEventListener('click', function () { lb.close(); });
  lbPrev.addEventListener('click', function () { stepLightbox(-1); });
  lbNext.addEventListener('click', function () { stepLightbox(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', function (e) {
    if (lbSet.length < 2) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
  });

  /* ---------- certificates and achievements ---------- */
  // Pictures with role 'activity' belong to the detail panel (events, projects, screenshots).
  // Everything else is a picture of the certificate itself.
  function certPics(it) { return usable(it.images).filter(function (i) { return i.role !== 'activity'; }); }
  function activityPics(it) { return usable(it.images).filter(function (i) { return i.role === 'activity'; }); }
  function certById(id) {
    var all = (D.achievements || []).concat(D.training || []);
    for (var i = 0; i < all.length; i++) if (all[i].id === id && !all[i].hidden) return all[i];
    return null;
  }
  function certKind(it) { return (D.achievements || []).indexOf(it) > -1 ? 'achievement' : 'training'; }
  function certHasDetail(it) {
    return certPics(it).length > 0 || activityPics(it).length > 0 || has(it.story) || (has(it.related) && !!projectById(it.related));
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function renderCerts(selector, items) {
    var box = $(selector);
    var list = (items || []).filter(function (it) { return !it.hidden; });
    if (!list.length) {
      // nothing to show: hide the empty list and its heading
      box.hidden = true;
      if (box.previousElementSibling) box.previousElementSibling.hidden = true;
      return;
    }
    list.forEach(function (it) {
      var shots = certPics(it);
      var acts = activityPics(it);
      var rich = certHasDetail(it);
      var thumb = null;
      var open = function (e) { requestCertOpen(it.id, e && e.currentTarget); };
      if (!it.images || !it.images.length) {
        thumb = null; // no copy of the certificate: show the row without a picture box
      } else if (shots.length || acts.length) {
        var cover = shots[0] || acts[0];
        var extra = shots.length + acts.length - 1;
        thumb = h('button', {
          class: 'thumb', type: 'button',
          'aria-label': 'Open details: ' + it.title,
          onclick: open
        }, [
          h('img', {
            src: cover.src, alt: '', loading: 'lazy',
            onerror: function (e) {
              var btn = e.target.parentNode;
              btn.classList.add('is-broken');
              e.target.remove();
              btn.appendChild(icon('image'));
              btn.appendChild(h('span', { text: 'Not found' }));
            }
          }),
          extra > 0 ? h('span', { class: 'thumb-count', text: '+' + extra }) : null
        ]);
      } else {
        thumb = null; // no picture yet: show nothing instead of an empty box
      }
      var mainKids = [
        h('strong', { text: it.title }),
        h('span', { class: 'meta', text: it.meta })
      ];
      var cta = null;
      if (rich) {
        var bits = [];
        if (acts.length) bits.push(plural(acts.length, 'photo', 'photos'));
        cta = h('span', { class: 'row-cta' }, [ (bits.length ? bits.join(' · ') + ' · ' : '') + 'View details', icon('arrow') ]);
      }
      var main = rich
        ? h('div', { class: 'row-main' }, [
            h('button', { class: 'row-open', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': 'Open details: ' + it.title, onclick: open }, mainKids.concat([ cta ]))
          ])
        : h('div', { class: 'row-main' }, mainKids);
      box.appendChild(h('li', { class: rich ? 'is-link' : null }, [
        main,
        h('div', { class: 'row-side' }, [ h('span', { class: 'when', text: it.year }), thumb ])
      ]));
    });
  }

  /* ---------- skills ---------- */
  function chip(text) { return h('li', { text: text }); }
  // the projects whose tech stack mentions a skill, so a skill can show where it was used
  function projectsUsing(skill) {
    var k = String(skill).toLowerCase();
    if (k.length < 3) return [];
    return (D.projects || []).filter(function (p) {
      return (p.stack || []).some(function (t) { return String(t).toLowerCase().indexOf(k) > -1; });
    });
  }
  function skillChip(name) {
    var used = projectsUsing(name);
    if (!used.length) return chip(name);
    var label = 'Used in ' + plural(used.length, 'project', 'projects');
    return h('li', { class: 'has-n', title: label + ': ' + used.map(function (p) { return p.title; }).join(', '), 'aria-label': name + '. ' + label }, [
      name, h('span', { class: 'n', 'aria-hidden': 'true', text: String(used.length) })
    ]);
  }
  function renderSkills() {
    var box = $('#skills-list');
    (D.skills || []).forEach(function (g) {
      box.appendChild(h('div', { class: 'group' }, [
        h('h3', { text: g.group }),
        h('ul', { class: 'chips' }, g.items.map(chip))
      ]));
    });
  }

  /* ---------- projects: categories, cards ---------- */
  var cats = [{ id: 'all', label: 'All' }].concat(D.projectCategories || []);
  var activeCat = 'all';

  function catLabel(id) {
    for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i].label;
    return id;
  }
  function projectsIn(cat) {
    return (D.projects || []).filter(function (p) { return cat === 'all' || p.category === cat; });
  }
  function projectById(id) {
    var all = D.projects || [];
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  // Shared by the project and gallery tabs. Arrow keys, Home and End move between tabs.
  function buildTabs(container, list, activeId, prefix, panelId, countFor, onPick) {
    container.textContent = '';
    list.forEach(function (c) {
      var selected = c.id === activeId;
      container.appendChild(h('button', {
        class: 'tab', type: 'button', role: 'tab', id: prefix + c.id,
        'aria-selected': selected ? 'true' : 'false',
        'aria-controls': panelId,
        tabindex: selected ? '0' : '-1',
        onclick: function () { onPick(c.id); }
      }, [ c.label, h('span', { class: 'count', text: String(countFor(c.id)) }) ]));
    });
    slideInd(container);
  }
  // the highlight under the selected tab slides from the old tab to the new one
  function slideInd(box) {
    var prev = box.__ind;
    var ind = h('span', { class: 'tab-ind', 'aria-hidden': 'true' });
    box.insertBefore(ind, box.firstChild);
    box.classList.add('has-ind');
    function place(animate) {
      var sel = box.querySelector('.tab[aria-selected="true"]');
      if (!sel || !sel.offsetWidth) return;
      var to = { x: sel.offsetLeft, w: sel.offsetWidth, y: sel.offsetTop, hgt: sel.offsetHeight };
      ind.style.top = to.y + 'px'; ind.style.height = to.hgt + 'px';
      if (animate && prev) {
        ind.style.transition = 'none';
        ind.style.width = prev.w + 'px';
        ind.style.transform = 'translateX(' + prev.x + 'px)';
        void ind.offsetWidth;
        ind.style.transition = '';
      }
      ind.style.width = to.w + 'px';
      ind.style.transform = 'translateX(' + to.x + 'px)';
      box.__ind = to;
    }
    place(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (ind.parentNode === box) { prev = null; place(false); } });
  }
  window.addEventListener('resize', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.tabs.has-ind'), function (box) {
      var ind = box.querySelector('.tab-ind'), sel = box.querySelector('.tab[aria-selected="true"]');
      if (!ind || !sel || !sel.offsetWidth) return;
      ind.style.transition = 'none';
      ind.style.top = sel.offsetTop + 'px'; ind.style.height = sel.offsetHeight + 'px';
      ind.style.width = sel.offsetWidth + 'px'; ind.style.transform = 'translateX(' + sel.offsetLeft + 'px)';
      box.__ind = { x: sel.offsetLeft, w: sel.offsetWidth };
      void ind.offsetWidth; ind.style.transition = '';
    });
  });
  function tabKeys(container, listOrFn, getActive, prefix, onPick) {
    container.addEventListener('keydown', function (e) {
      var list = typeof listOrFn === 'function' ? listOrFn() : listOrFn;
      var keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
      if (keys.indexOf(e.key) === -1) return;
      e.preventDefault();
      var i = 0;
      list.forEach(function (c, idx) { if (c.id === getActive()) i = idx; });
      if (e.key === 'ArrowRight') i = (i + 1) % list.length;
      if (e.key === 'ArrowLeft') i = (i - 1 + list.length) % list.length;
      if (e.key === 'Home') i = 0;
      if (e.key === 'End') i = list.length - 1;
      onPick(list[i].id);
      var t = document.getElementById(prefix + list[i].id);
      if (t) t.focus();
    });
  }

  // a category with nothing in it is not shown as a tab (the All tab is always there)
  function visCats() { return cats.filter(function (c) { return c.id === 'all' || projectsIn(c.id).length > 0; }); }
  function renderTabs() {
    var vis = visCats();
    if (vis.length < 3) { $('#project-tabs').hidden = true; return; }
    $('#project-tabs').hidden = false;
    buildTabs($('#project-tabs'), vis, activeCat, 'tab-', 'project-panel',
      function (id) { return projectsIn(id).length; }, setCategory);
  }

  function coverOf(p) { var s = (p.screenshots || [])[0]; return s && has(s.src) ? s.src : ''; }
  // when some projects have a cover picture, the others get a quiet monogram so the cards line up
  function monogram(title) {
    var w = String(title).split(/\s+/).filter(function (x) { return x.length > 2 && !/^(for|and|the|of)$/i.test(x); });
    return (w.length > 1 ? w[0].charAt(0) + w[1].charAt(0) : String(title).slice(0, 2)).toUpperCase();
  }
  // the short problem and outcome shown on the card (edited in the Admin page)
  function caseFacts(p) { return { problem: String(p.problem || '').trim(), outcome: String(p.outcome || '').trim() }; }
  // a project counts as live when it has a working link called live, demo or website
  function isLive(p) {
    return (p.links || []).some(function (l) { return has(l.url) && /live|demo|website|site/i.test(l.label || ''); });
  }

  function renderGrid() {
    var grid = $('#project-grid');
    grid.textContent = '';
    var list = projectsIn(activeCat);
    if (!list.length) {
      grid.appendChild(h('li', { class: 'empty' }, [
        icon('folder'),
        h('strong', { text: 'No ' + catLabel(activeCat).toLowerCase() + ' projects yet' }),
        h('span', { text: 'New work will be added to this category.' })
      ]));
      return;
    }
    var anyCover = (D.projects || []).some(function (x) { return coverOf(x); });
    list.forEach(function (p) {
      var more = p.stack.length > 4 ? [chip('+' + (p.stack.length - 4))] : [];
      grid.appendChild(h('li', null, [
        h('article', { class: 'card' + (coverOf(p) || anyCover ? ' has-cover' : '') }, [
          coverOf(p) ? h('div', { class: 'card-cover' }, [
            h('img', { src: coverOf(p), alt: '', loading: 'lazy', decoding: 'async', onerror: function (e) { var c = e.target.parentNode; c.parentNode.classList.remove('has-cover'); c.remove(); } })
          ]) : (anyCover ? h('div', { class: 'card-cover is-ph', 'aria-hidden': 'true' }, [ h('span', { text: monogram(p.title) }) ]) : null),
          h('div', { class: 'card-top' }, [
            h('span', { class: 'card-badges' }, [
              h('span', { class: 'tag', text: p.tag }),
              isLive(p) ? h('span', { class: 'live' }, [ h('i', { 'aria-hidden': 'true' }), 'Live' ]) : null
            ]),
            h('span', { class: 'when', text: p.year })
          ]),
          h('h3', { class: 'card-title' }, [
            h('button', {
              class: 'card-open', type: 'button', 'aria-haspopup': 'dialog',
              onclick: function (e) { requestOpen(p.id, e.currentTarget); }
            }, [ p.title ])
          ]),
          h('p', { class: 'card-sum', text: p.summary }),
          (function () {
            var f = caseFacts(p);
            if (!f.problem && !f.outcome) return null;
            return h('div', { class: 'case-box' }, [
              f.problem ? h('div', { class: 'cb-problem' }, [ h('b', null, [ h('i', { 'aria-hidden': 'true' }), 'Problem' ]), h('p', { text: f.problem }) ]) : null,
              f.outcome ? h('div', { class: 'cb-outcome' }, [ h('b', null, [ h('i', { 'aria-hidden': 'true' }), 'Outcome' ]), h('p', { text: f.outcome }) ]) : null
            ]);
          })(),
          h('ul', { class: 'chips sm' }, p.stack.slice(0, 4).map(chip).concat(more)),
          h('span', { class: 'card-cta', 'aria-hidden': 'true' }, [ 'View details', icon('arrow') ])
        ])
      ]));
    });
  }

  function setCategory(id) {
    activeCat = id;
    renderTabs();
    renderGrid();
    var n = projectsIn(id).length;
    $('#project-status').textContent = 'Showing ' + n + ' ' + (id === 'all' ? '' : catLabel(id).toLowerCase() + ' ') + (n === 1 ? 'project' : 'projects');
  }

  tabKeys($('#project-tabs'), visCats, function () { return activeCat; }, 'tab-', setCategory);


  /* ---------- gallery: tabs, a moving carousel per category on "All", a tidy grid per category ---------- */
  var G = D.gallery || { categories: [], items: [] };
  var gCats = [{ id: 'all', label: 'All' }].concat(G.categories || []);
  var activeGal = 'all';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var carousels = [];

  function galItems(cat) {
    return (G.items || []).filter(function (it) { return cat === 'all' || it.category === cat; });
  }
  function galLabel(id) {
    for (var i = 0; i < gCats.length; i++) if (gCats[i].id === id) return gCats[i].label;
    return id;
  }
  function visGal() { return gCats.filter(function (c) { return c.id === 'all' || galItems(c.id).length > 0; }); }
  function renderGalleryTabs() {
    buildTabs($('#gallery-tabs'), visGal(), activeGal, 'gtab-', 'gallery-panel',
      function (id) { return galItems(id).length; }, setGallery);
  }
  // pieces with a picture come first, so "coming soon" tiles do not lead the row
  function picturesFirst(list) {
    return list.filter(function (it) { return has(it.src); }).concat(list.filter(function (it) { return !has(it.src); }));
  }
  function galSet(items) {
    return items.filter(function (it) { return has(it.src); }).map(function (it) {
      return { src: it.src, caption: it.title + (has(it.caption) ? ' — ' + it.caption : ''), title: it.title, sub: it.caption || '' };
    });
  }
  function galTile(it, set, idx, copy) {
    var li;
    if (has(it.src)) {
      li = h('li', null, [
        h('button', {
          class: 'g-item g-tile', type: 'button', 'aria-label': 'View larger: ' + it.title,
          onclick: function () { openLightbox(set, idx); }
        }, [
          h('img', {
            src: it.src, alt: copy ? '' : it.title, loading: 'lazy', draggable: 'false',
            onerror: function (e) {
              var btn = e.target.parentNode;
              btn.classList.add('is-pending');
              e.target.remove();
              btn.appendChild(icon('image'));
              btn.appendChild(h('span', { text: 'Image not found' }));
            }
          }),
          h('span', { class: 'g-cap' }, [
            h('strong', { text: it.title }),
            has(it.caption) ? h('span', { text: it.caption }) : null
          ])
        ])
      ]);
    } else {
      li = h('li', null, [
        h('div', { class: 'g-item g-tile is-pending', role: 'img', 'aria-label': it.title + ' coming soon' }, [ icon('image'), h('span', { text: it.title + ' · soon' }) ])
      ]);
    }
    if (copy) { li.setAttribute('aria-hidden', 'true'); var bt = li.querySelector('button'); if (bt) bt.tabIndex = -1; }
    return li;
  }

  // The row drifts by itself. Touching, clicking, dragging or moving over it stops it,
  // and it starts again 4 seconds after the last interaction.
  var RESUME_MS = 4000;
  function makeCarousel(view, track, dir) {
    var pos = 0, half = 0, last = 0, holdUntil = 0, visible = true, raf = 0, dragging = false, startX = 0, startPos = 0, moved = false;
    var speed = 26 * dir; // pixels per second
    function measure() { half = track.scrollWidth / 2; }
    function hold() { holdUntil = performance.now() + RESUME_MS; }
    function wrap() { if (half > 0) { while (pos >= half) pos -= half; while (pos < 0) pos += half; } }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (now >= holdUntil && !dragging) {
        // a scroll the visitor made (finger, wheel, keys) is adopted instead of fought
        if (Math.abs(view.scrollLeft - pos) > 1.5) pos = view.scrollLeft;
        pos += speed * dt / 1000;
        wrap();
        view.scrollLeft = pos;
      }
      if (visible) raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible && !reduceMotion) { last = 0; raf = requestAnimationFrame(frame); } }
    function adopt() { pos = view.scrollLeft; wrap(); }
    ['pointerenter', 'pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'].forEach(function (t) {
      view.addEventListener(t, function () { hold(); if (t !== 'pointermove' && t !== 'pointerenter') adopt(); }, { passive: true });
    });
    view.addEventListener('scroll', function () {
      if (Math.abs(view.scrollLeft - pos) > 1.5) { hold(); adopt(); }
      // endless loop for hand scrolling too
      if (half > 0 && view.scrollLeft >= half) { view.scrollLeft -= half; adopt(); }
      else if (half > 0 && view.scrollLeft <= 0 && dir < 0) { view.scrollLeft += half; adopt(); }
    }, { passive: true });
    // mouse drag
    view.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true; moved = false; startX = e.clientX; startPos = view.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 5) { moved = true; view.classList.add('is-dragging'); }
      if (moved) { view.scrollLeft = startPos - dx; adopt(); hold(); }
    });
    window.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false; view.classList.remove('is-dragging'); hold();
      if (moved) setTimeout(function () { moved = false; }, 0);
    });
    view.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } hold(); }, true);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { measure(); start(); }
      }, { rootMargin: '80px' }).observe(view);
    }
    window.addEventListener('resize', measure);
    window.addEventListener('load', function () { measure(); if (dir < 0 && !pos) { pos = half - 1; view.scrollLeft = pos; } });
    measure();
    if (dir < 0) { pos = Math.max(0, half - 1); view.scrollLeft = pos; }
    start();
  }

  function goCategory(id) {
    setGallery(id);
    var t = document.getElementById('gtab-' + id);
    $('#gallery-tabs').scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
    if (t) t.focus({ preventScroll: true });
  }

  function renderGalleryAll(box) {
    var cats = (G.categories || []).filter(function (c) { return galItems(c.id).length > 0; });
    cats.forEach(function (c, ci) {
      var items = picturesFirst(galItems(c.id));
      var set = galSet(items);
      var per = Math.max(1, Math.ceil(2000 / (items.length * 266)));
      var track = h('ul', { class: 'g-track' });
      var rounds = reduceMotion ? 1 : per * 2;
      for (var r = 0; r < rounds; r++) {
        items.forEach(function (it) { track.appendChild(galTile(it, set, set.findIndex ? set.findIndex(function (s) { return s.src === it.src; }) : 0, r > 0)); });
      }
      var view = h('div', { class: 'g-view', tabindex: '-1' }, [ track ]);
      box.appendChild(h('section', { class: 'g-car', 'aria-label': c.label }, [
        h('div', { class: 'g-head' }, [
          h('h3', null, [ c.label, h('span', { class: 'count', text: String(items.length) }) ]),
          h('button', {
            class: 'g-more', type: 'button',
            'aria-label': 'View all ' + c.label.toLowerCase() + ' work, ' + items.length + ' pieces in total',
            onclick: function () { goCategory(c.id); }
          }, [ 'View all work', icon('arrow') ])
        ]),
        view
      ]));
      if (!reduceMotion) carousels.push(function () { makeCarousel(view, track, ci % 2 ? -1 : 1); });
    });
    carousels.forEach(function (f) { f(); });
    carousels = [];
  }

  function renderGallery() {
    var box = $('#gallery-carousels');
    var grid = $('#gallery-grid');
    if (!box || !grid) return;
    box.textContent = '';
    grid.textContent = '';
    // on a desktop screen the gallery plays as one moving band (js/gallery-band.js)
    // each category gets its own band; a single category tab shows just that one
    var bandGroups = (activeGal === 'all' ? (G.categories || []) : [{ id: activeGal, label: galLabel(activeGal) }]).map(function (c) {
      return { id: c.id, label: c.label, set: galSet(picturesFirst(galItems(c.id))) };
    });
    if (window.galleryBand && window.galleryBand.show(bandGroups)) { box.hidden = true; grid.hidden = true; return; }
    if (window.galleryBand) window.galleryBand.hide();
    var list = galItems(activeGal);
    var all = activeGal === 'all';
    box.hidden = !all;
    grid.hidden = all;
    if (!list.length) {
      box.hidden = false; grid.hidden = true;
      box.appendChild(h('div', { class: 'empty' }, [ icon('image'), h('strong', { text: 'Nothing here yet' }), h('span', { text: 'New work will be added here.' }) ]));
      return;
    }
    if (all) { renderGalleryAll(box); return; }
    var items = picturesFirst(list);
    var set = galSet(items);
    var n = 0;
    items.forEach(function (it) { grid.appendChild(galTile(it, set, has(it.src) ? n++ : 0, false)); });
  }
  function setGallery(id) {
    activeGal = id;
    renderGalleryTabs();
    renderGallery();
    var n = galItems(id).length;
    $('#gallery-status').textContent = 'Showing ' + n + ' ' + (id === 'all' ? '' : galLabel(id).toLowerCase() + ' ') + (n === 1 ? 'piece' : 'pieces');
  }
  tabKeys($('#gallery-tabs'), visGal, function () { return activeGal; }, 'gtab-', setGallery);
  if (window.galleryBand) window.galleryBand.mq.addEventListener('change', function () { renderGallery(); });

  /* ---------- project details dialog ---------- */
  var pd = $('#project-dialog');
  var pdBody = $('#pd-body');
  var pdKicker = $('#pd-kicker');
  var pdPrev = $('#pd-prev');
  var pdNext = $('#pd-next');
  var currentId = null;
  var openedByNav = false;
  var lastOpener = null;

  // Details can be plain paragraphs, or lines that start with "Problem:", "Role:", "Solution:" or "Result:"
  // which become their own small headed sections (a short case study).
  function detailBlocks(text) {
    var wrap = h('div', { class: 'pd-case' });
    String(text).split(/\n+/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      var m = /^(problem|role|solution|approach|result|results|outcome|impact|goal|my role)\s*:\s*(.+)$/i.exec(line);
      if (m) {
        var name = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
        wrap.appendChild(section(name, h('p', { class: 'pd-sum', text: m[2] })));
      } else wrap.appendChild(h('p', { class: 'pd-sum', text: line }));
    });
    return wrap;
  }
  function section(title, content) {
    return h('section', { class: 'pd-sec' }, [ h('h3', { text: title }), content ]);
  }

  function linksEl(p) {
    var wrap = h('div', { class: 'btn-row' });
    (p.links || []).forEach(function (l) {
      if (has(l.url)) {
        wrap.appendChild(h('a', { class: 'btn solid', href: l.url, target: '_blank', rel: 'noopener' }, [ l.label, icon('external') ]));
      } else {
        wrap.appendChild(h('span', { class: 'btn is-pending', 'aria-disabled': 'true' }, [ l.label, h('em', { text: 'Link coming soon' }) ]));
      }
    });
    if (!wrap.children.length) wrap.appendChild(h('p', { class: 'pd-empty', text: 'No links yet.' }));
    return wrap;
  }

  function galleryEl(p) {
    var real = usable(p.screenshots);
    var wrap = h('div', { class: 'gallery' });
    (p.screenshots || []).forEach(function (s) {
      if (has(s.src)) {
        var idx = real.indexOf(s);
        wrap.appendChild(h('button', {
          class: 'shot', type: 'button', 'aria-label': 'View larger: ' + (s.caption || p.title),
          onclick: function () { openLightbox(real, idx); }
        }, [
          h('img', {
            src: s.src, alt: s.caption || '', loading: 'lazy',
            onerror: function (e) {
              var btn = e.target.parentNode;
              btn.classList.add('is-pending');
              e.target.remove();
              btn.appendChild(icon('image'));
              btn.appendChild(h('span', { text: 'Image not found' }));
            }
          })
        ]));
      } else {
        wrap.appendChild(h('div', { class: 'shot is-pending', role: 'img', 'aria-label': (s.caption || 'Screenshot') + ' coming soon' }, [
          icon('image'), h('span', { text: (s.caption || 'Screenshot') + ' · soon' })
        ]));
      }
    });
    if (!wrap.children.length) wrap.appendChild(h('p', { class: 'pd-empty', text: 'No screenshots yet.' }));
    return wrap;
  }

  function docsEl(p) {
    var list = h('ul', { class: 'docs' });
    (p.docs || []).forEach(function (d) {
      var kids = [ icon('file'), h('span', { class: 'doc-name', text: d.label }), h('span', { class: 'tag ghost', text: d.type || 'File' }) ];
      if (has(d.url)) {
        kids.push(icon('external'));
        list.appendChild(h('li', null, [ h('a', { class: 'doc', href: d.url, target: '_blank', rel: 'noopener' }, kids) ]));
      } else {
        kids.push(h('em', { class: 'soon', text: 'Coming soon' }));
        list.appendChild(h('li', null, [ h('div', { class: 'doc is-pending' }, kids) ]));
      }
    });
    if (!list.children.length) list.appendChild(h('li', { class: 'pd-empty', text: 'No documents yet.' }));
    return list;
  }

  function siblingIds() {
    var visible = projectsIn(activeCat).map(function (p) { return p.id; });
    if (visible.indexOf(currentId) > -1) return visible;
    return (D.projects || []).map(function (p) { return p.id; });
  }
  function stepProject(d) {
    var ids = siblingIds();
    var i = ids.indexOf(currentId);
    location.replace('#project-' + ids[(i + d + ids.length) % ids.length]);
  }
  pdPrev.addEventListener('click', function () { stepProject(-1); });
  pdNext.addEventListener('click', function () { stepProject(1); });

  function showProject(id) {
    var p = projectById(id);
    if (!p) return;
    currentId = id;
    pdKicker.textContent = catLabel(p.category) + ' project';
    pdBody.textContent = '';
    [
      h('h2', { id: 'pd-title', class: 'pd-title', text: p.title }),
      h('div', { class: 'pd-meta' }, [ h('span', { class: 'tag', text: p.tag }), isLive(p) ? h('span', { class: 'live' }, [ h('i', { 'aria-hidden': 'true' }), 'Live' ]) : null, h('span', { class: 'when', text: p.year }) ]),
      h('p', { class: 'pd-sum', text: p.summary }),
      has(p.details) ? detailBlocks(p.details) : null,
      section('Tech stack', h('ul', { class: 'chips' }, p.stack.map(chip))),
      section('Links', linksEl(p)),
      section('Screenshots', galleryEl(p)),
      section('Documentation', docsEl(p))
    ].forEach(function (n) { if (n) pdBody.appendChild(n); });
    pdBody.scrollTop = 0;
    var multi = (D.projects || []).length > 1;
    pdPrev.hidden = !multi;
    pdNext.hidden = !multi;
    if (!pd.open) pd.showModal();
  }

  // Opening writes #project-<id> to the address bar, so the browser Back button
  // closes the dialog and a project can be shared as a link.
  function requestOpen(id, opener) {
    lastOpener = opener || null;
    openedByNav = true;
    location.hash = 'project-' + id;
  }
  function closeProject() {
    if (/^#project-/.test(location.hash)) {
      if (openedByNav) { history.back(); return; }
      history.replaceState(null, '', location.pathname + location.search + '#projects');
    }
    if (pd.open) pd.close();
  }
  function syncFromHash() {
    var m = /^#project-([a-z0-9-]+)$/i.exec(location.hash);
    var a = /^#achievement-([a-z0-9-]+)$/i.exec(location.hash);
    if (m && projectById(m[1])) {
      if (cd.open) cd.close();
      if (!pd.open || currentId !== m[1]) showProject(m[1]);
    } else if (a && certById(a[1])) {
      if (!cd.open || certId !== a[1]) showCert(a[1]);
    } else {
      if (lb.open) lb.close();
      if (pd.open) pd.close();
      if (cd.open) cd.close();
    }
  }
  $('#pd-close').addEventListener('click', closeProject);
  pd.addEventListener('cancel', function (e) { e.preventDefault(); closeProject(); });
  pd.addEventListener('click', function (e) { if (e.target === pd) closeProject(); });
  pd.addEventListener('close', function () {
    currentId = null;
    openedByNav = false;
    if (lastOpener && document.body.contains(lastOpener)) lastOpener.focus();
    lastOpener = null;
  });
  window.addEventListener('hashchange', syncFromHash);

  /* ---------- achievement details dialog ---------- */
  if (!$('#cert-dialog')) {
    // index.html is an older copy without the details dialog: build it here
    document.body.appendChild(h('dialog', { id: 'cert-dialog', class: 'sheet', 'aria-labelledby': 'cd-title' }, [
      h('div', { class: 'sheet-bar' }, [
        h('p', { class: 'sheet-kicker', id: 'cd-kicker' }),
        h('div', { class: 'sheet-nav' }, [
          h('button', { type: 'button', class: 'icon-btn', id: 'cd-prev', 'aria-label': 'Previous entry' }, [ icon('chev-left') ]),
          h('button', { type: 'button', class: 'icon-btn', id: 'cd-next', 'aria-label': 'Next entry' }, [ icon('chev-right') ]),
          h('button', { type: 'button', class: 'icon-btn', id: 'cd-close', 'aria-label': 'Close details', autofocus: true }, [ icon('close') ])
        ])
      ]),
      h('div', { class: 'sheet-body', id: 'cd-body' })
    ]));
  }
  var cd = $('#cert-dialog');
  var cdBody = $('#cd-body');
  var cdKicker = $('#cd-kicker');
  var cdPrev = $('#cd-prev');
  var cdNext = $('#cd-next');
  var certId = null;
  var certByNav = false;
  var certOpener = null;

  function photoGrid(set, label, withCaptions, big) {
    var wrap = h('div', { class: 'gallery moments' + (big ? ' cert-big' : '') });
    set.forEach(function (s, idx) {
      var fig = h('figure', { class: 'moment' }, [
        h('button', {
          class: 'shot', type: 'button', 'aria-label': 'View larger: ' + (s.caption || label),
          onclick: function () { openLightbox(set, idx); }
        }, [
          h('img', {
            src: s.src, alt: s.caption || '', loading: 'lazy',
            onerror: function (e) {
              var btn = e.target.parentNode;
              btn.classList.add('is-pending');
              e.target.remove();
              btn.appendChild(icon('image'));
              btn.appendChild(h('span', { text: 'Image not found' }));
            }
          })
        ]),
        withCaptions && has(s.caption) ? h('figcaption', { text: s.caption }) : null
      ]);
      wrap.appendChild(fig);
    });
    return wrap;
  }

  function certSiblings(it) {
    var pool = certKind(it) === 'achievement' ? (D.achievements || []) : (D.training || []);
    var same = pool.filter(function (x) { return !x.hidden && certHasDetail(x); });
    return same.length ? same : [it];
  }
  function stepCert(d) {
    var it = certById(certId);
    if (!it) return;
    var ids = certSiblings(it).map(function (x) { return x.id; });
    var i = ids.indexOf(certId);
    location.replace('#achievement-' + ids[(i + d + ids.length) % ids.length]);
  }
  cdPrev.addEventListener('click', function () { stepCert(-1); });
  cdNext.addEventListener('click', function () { stepCert(1); });

  function showCert(id) {
    var it = certById(id);
    if (!it) return;
    if (pd.open) pd.close();
    certId = id;
    cdKicker.textContent = certKind(it) === 'achievement' ? 'Achievement' : 'Certification and training';
    cdBody.textContent = '';
    var certs = certPics(it);
    var acts = activityPics(it);
    var rel = has(it.related) ? projectById(it.related) : null;
    [
      h('h2', { id: 'cd-title', class: 'pd-title', text: it.title }),
      h('div', { class: 'pd-meta' }, [
        has(it.meta) ? h('span', { class: 'tag', text: it.meta }) : null,
        has(it.year) ? h('span', { class: 'when', text: it.year }) : null
      ]),
      certs.length ? section(certs.length > 1 ? 'Certificates' : 'Certificate', photoGrid(certs, it.title, false, true)) : null,
      has(it.story) ? h('p', { class: 'pd-sum story', text: it.story }) : null,
      rel ? h('div', { class: 'btn-row' }, [
        h('button', {
          class: 'btn solid', type: 'button',
          onclick: function () {
            var opener = certOpener;
            cd.close();
            requestOpen(rel.id, opener);
          }
        }, [ 'Related project: ' + rel.title, icon('arrow') ])
      ]) : null,
      acts.length ? section('Activities and highlights', photoGrid(acts, it.title, true)) : null
    ].forEach(function (n) { if (n) cdBody.appendChild(n); });
    cdBody.scrollTop = 0;
    var multi = certSiblings(it).length > 1;
    cdPrev.hidden = !multi;
    cdNext.hidden = !multi;
    if (!cd.open) cd.showModal();
  }

  function requestCertOpen(id, opener) {
    certOpener = opener || null;
    certByNav = true;
    location.hash = 'achievement-' + id;
  }
  function closeCert() {
    if (/^#achievement-/.test(location.hash)) {
      if (certByNav) { history.back(); return; }
      history.replaceState(null, '', location.pathname + location.search + '#achievements');
    }
    if (cd.open) cd.close();
  }
  $('#cd-close').addEventListener('click', closeCert);
  cd.addEventListener('cancel', function (e) { e.preventDefault(); closeCert(); });
  cd.addEventListener('click', function (e) { if (e.target === cd) closeCert(); });
  cd.addEventListener('close', function () {
    certId = null;
    certByNav = false;
    if (certOpener && document.body.contains(certOpener)) certOpener.focus();
    certOpener = null;
  });

  /* ---------- socials ---------- */
  function renderSocials() {
    var box = $('#social-list');
    var mail = (D.socials || []).filter(function (s) { return s.icon === 'mail' && has(s.href) && has(s.value); })[0];
    if (mail) {
      var cta = h('div', { class: 'cta' }, [
        h('div', { class: 'cta-text' }, [
          h('strong', { text: has(D.cta) ? D.cta : 'Open to a web development or systems internship.' }),
          h('span', { class: 'meta', text: 'The quickest way to reach me is email.' })
        ]),
        h('div', { class: 'cta-actions' }, [
          h('a', { class: 'btn-solid', href: mail.href, text: 'Email me' }),
          h('button', { class: 'resume', type: 'button', onclick: function () { copyText(mail.value, 'Email'); } }, [ 'Copy email' ])
        ])
      ]);
      box.parentNode.insertBefore(cta, box);
    }
    // links that work come first; the "coming soon" ones follow together
    var isLiveSoc = function (s) { return s.info || (has(s.href) && has(s.value)); };
    var socs = (D.socials || []).filter(isLiveSoc).concat((D.socials || []).filter(function (s) { return !isLiveSoc(s); }));
    socs.forEach(function (s) {
      var live = s.info || (has(s.href) && has(s.value));
      var head = [
        h('span', { class: 'soc-ico' }, [ icon(s.icon) ]),
        h('div', { class: 'soc-text' }, [
          h('strong', { text: s.label }),
          h('span', { class: 'meta', text: live ? s.value : 'Link coming soon' })
        ])
      ];
      var main;
      if (live && !s.info) {
        var external = /^https?:/.test(s.href);
        main = h('a', {
          class: 'soc-main', href: s.href,
          target: external ? '_blank' : null, rel: external ? 'noopener' : null,
          'aria-label': s.label + ' ' + s.value
        }, head.concat([ icon(external ? 'external' : 'arrow') ]));
      } else {
        main = h('div', { class: 'soc-main' + (live ? '' : ' is-pending') }, head);
      }
      var li = h('li', { class: 'social' + (live ? '' : ' is-pending-card') }, [ main ]);
      if (live && s.copy) {
        li.appendChild(h('button', {
          class: 'copy', type: 'button', 'aria-label': 'Copy ' + s.label.toLowerCase(),
          onclick: function () { copyText(s.value, s.label); }
        }, [ icon('copy'), 'Copy' ]));
      }
      box.appendChild(li);
    });
  }

  /* ---------- top bar: breadcrumb, search, menu, progress ---------- */
  ICONS.search = svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>');
  ICONS.menu = svg('<path d="M4 7h16M4 12h16M4 17h16"/>');

  function buildTopbar() {
    var topbar = $('.topbar'), nav = $('.nav'), theme = $('#theme');
    if (!topbar || !nav) return null;
    
    // "MAV / About": the part of the page you are in, rolling up or down as you scroll
    var homeLink = $('.nav a[href="#top"]');
    var short = homeLink ? homeLink.textContent.trim().slice(0, 3).toUpperCase() : 'MAV';
    var view = h('span', { class: 'crumb-view' }, [ h('span', { class: 'crumb-cur', text: 'Home' }) ]);
    var crumb = h('div', { class: 'nav-crumb' }, [
      h('a', { class: 'crumb-home', href: '#top', text: short || 'MAV', 'aria-label': 'Back to the top' }),
      h('span', { class: 'crumb-sep', 'aria-hidden': 'true', text: '/' }),
      view
    ]);
    var curName = 'Home', curIdx = 0;
    function setCurrent(name, idx) {
      if (name === curName) return;
      var dir = idx >= curIdx ? 1 : -1;
      curName = name; curIdx = idx;
      var olds = $$('.crumb-cur', view);
      while (olds.length > 1) olds.shift().remove();
      var old = olds[0];
      var nu = h('span', { class: 'crumb-cur ' + (dir > 0 ? 'from-below' : 'from-above'), text: name });
      if (old) old.className = 'crumb-cur ' + (dir > 0 ? 'to-above' : 'to-below');
      view.appendChild(nu);
      setTimeout(function () { if (old && old.parentNode) old.remove(); }, 260);
    }

    // search, menu and light/dark button sit together on the right
    var searchBtn = h('button', { type: 'button', class: 'toggle top-search', 'aria-label': 'Search the portfolio', 'aria-haspopup': 'dialog' }, [ icon('search') ]);
    var actions = h('div', { class: 'top-actions' }, [ searchBtn ]);
    if (theme) actions.appendChild(theme);
    var progress = h('span', { class: 'crumb-progress', 'aria-hidden': 'true' });
    topbar.insertBefore(crumb, nav);
    topbar.appendChild(actions);
    topbar.appendChild(progress);

    // thin line under the bar fills as you scroll down the page
    var queued = false;
    function paint() {
      queued = false;
      var max = root.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, window.pageYOffset / max)) : 0) + ')';
    }
    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; window.requestAnimationFrame(paint); }
    }, { passive: true });
    window.addEventListener('resize', paint);
    paint();

    return { setCurrent: setCurrent, close: function () {}, searchBtn: searchBtn };
  }

  /* ---------- search: jump to a project, job, achievement, skill or section ---------- */
  function flash(el) {
    if (!el) return;
    el.classList.remove('s-hit');
    void el.offsetWidth;
    el.classList.add('s-hit');
    setTimeout(function () { el.classList.remove('s-hit'); }, 2000);
  }
  function goSection(id) {
    var a = $('.nav a[href="#' + (id === 'hero' ? 'top' : id) + '"]');
    if (a) { a.click(); return; }
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function goTo(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { flash(el); }, 450);
  }

  function initSearch(openBtn) {
    var index = [], shown = [], rows = [], on = -1;
    var dlg = h('dialog', { id: 'search-dialog', class: 'searchbox', 'aria-label': 'Search the portfolio' });
    var input = h('input', {
      class: 's-input', type: 'text', enterkeyhint: 'search', placeholder: 'Search projects, work, skills', autocomplete: 'off', autocapitalize: 'off',
      spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 's-list', 'aria-autocomplete': 'list', 'aria-label': 'Search'
    });
    var closeBtn = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close search' }, [ icon('close') ]);
    var list = h('ul', { class: 's-list', id: 's-list', role: 'listbox', 'aria-label': 'Results' });
    dlg.appendChild(h('div', { class: 's-head' }, [ icon('search'), input, closeBtn ]));
    dlg.appendChild(list);
    document.body.appendChild(dlg);

    function build() {
      var out = [];
      [
        ['hero', 'Home', 'Top of the page'], ['about', 'About', 'Summary, work experience, education and journey'],
        ['projects', 'Projects', 'Selected work'], (D.designs || []).length ? ['designs', '3D Designs', 'Product mockups you can spin and zoom'] : null, ['achievements', 'Achievements', 'Awards, certificates and training'],
        ['skills', 'Skills', 'Tools and languages'], ['gallery', 'Gallery', 'Graphic design and photography'],
        ['socials', 'Socials', 'Contact and links']
      ].filter(Boolean).forEach(function (s) {
        out.push({ kind: 'Section', title: s[1], sub: s[2], keys: '', act: function () { goSection(s[0]); } });
      });
      (D.projects || []).forEach(function (p) {
        out.push({
          kind: 'Project', title: p.title, sub: [catLabel(p.category), p.year].filter(has).join(', '),
          keys: [p.tag, p.summary, (p.stack || []).join(' ')].join(' '),
          act: function () { location.hash = 'project-' + p.id; }
        });
      });
      (D.designs || []).forEach(function (d) {
        out.push({ kind: '3D design', title: d.title, sub: d.kind || '', keys: [d.story, d.tools, d.material].join(' '), act: function () { if (window.openDesign) window.openDesign(d.id); } });
      });
      (D.experience || []).forEach(function (j, i) {
        out.push({
          kind: 'Work', title: j.role, sub: j.company, keys: [j.place, (j.bullets || []).join(' ')].join(' '),
          act: function () {
            goSection('about');
            var art = $$('#experience-list .job')[i], tb = art && $('.job-toggle', art);
            if (tb && !tb.disabled && !art.classList.contains('open')) tb.click();
            setTimeout(function () { goTo(art); }, 700);
          }
        });
      });
      [['Achievement', D.achievements, '#achievement-list'], ['Training', D.training, '#training-list']].forEach(function (g) {
        (g[1] || []).filter(function (c) { return !c.hidden; }).forEach(function (c) {
          out.push({
            kind: g[0], title: c.title, sub: [c.meta, c.year].filter(has).join(', '), keys: c.story || '',
            act: function () {
              if (certHasDetail(c)) { requestCertOpen(c.id, null); return; }
              var row = $$(g[2] + ' li').filter(function (li) { return li.textContent.indexOf(c.title) > -1; })[0];
              goSection('achievements');
              setTimeout(function () { goTo(row); }, 700);
            }
          });
        });
      });
      (D.skills || []).forEach(function (g) {
        (g.items || []).forEach(function (s) {
          out.push({
            kind: 'Skill', title: s, sub: g.group, keys: '',
            act: function () {
              var grp = $$('#skills-list .group').filter(function (x) { var t = $('h3', x); return t && t.textContent === g.group; })[0];
              goSection('skills');
              setTimeout(function () { goTo(grp); }, 700);
            }
          });
        });
      });
      return out;
    }

    function setOn(i, scroll) {
      if (on > -1 && rows[on]) { rows[on].classList.remove('on'); rows[on].setAttribute('aria-selected', 'false'); }
      on = i;
      if (i > -1 && rows[i]) {
        rows[i].classList.add('on');
        rows[i].setAttribute('aria-selected', 'true');
        input.setAttribute('aria-activedescendant', rows[i].id);
        if (scroll) rows[i].scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    }
    function pick(it) {
      dlg.close();
      setTimeout(it.act, 90);
    }
    function render() {
      var raw = input.value.trim(), q = raw.toLowerCase();
      list.textContent = '';
      rows = [];
      on = -1;
      if (!q) {
        shown = index.filter(function (x) { return x.kind === 'Section'; });
        list.appendChild(h('li', { class: 's-label', role: 'presentation', text: 'Jump to' }));
      } else {
        var tokens = q.split(/\s+/);
        shown = index.map(function (it, n) {
          var title = it.title.toLowerCase(), hay = title + ' ' + it.sub.toLowerCase() + ' ' + it.keys.toLowerCase();
          for (var t = 0; t < tokens.length; t++) if (hay.indexOf(tokens[t]) < 0) return null;
          var score = (title.indexOf(q) === 0 ? 4 : title.indexOf(q) > -1 ? 3 : 0) + (it.sub.toLowerCase().indexOf(q) > -1 ? 1 : 0);
          return { it: it, score: score, n: n };
        }).filter(Boolean).sort(function (a, b) { return b.score - a.score || a.n - b.n; }).slice(0, 10).map(function (x) { return x.it; });
      }
      shown.forEach(function (it, i) {
        var li = h('li', { class: 's-item', role: 'option', id: 's-opt-' + i, 'aria-selected': 'false' }, [
          h('span', { class: 's-main' }, [ h('strong', { text: it.title }), has(it.sub) ? h('span', { class: 's-sub', text: it.sub }) : null ]),
          h('span', { class: 's-kind', text: it.kind })
        ]);
        li.addEventListener('click', function () { pick(it); });
        li.addEventListener('pointermove', function () { if (on !== i) setOn(i, false); });
        list.appendChild(li);
        rows.push(li);
      });
      if (!shown.length) list.appendChild(h('li', { class: 's-empty', role: 'presentation', text: 'Nothing matches “' + raw + '”. Try a project name, a skill or a section.' }));
      setOn(shown.length ? 0 : -1, false);
    }
    function open() {
      if (dlg.open || $('dialog[open]')) return;
      index = build();
      input.value = '';
      render();
      dlg.showModal();
      input.focus();
    }

    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (rows.length) setOn((on + 1) % rows.length, true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) setOn((on - 1 + rows.length) % rows.length, true); }
      else if (e.key === 'Enter') { e.preventDefault(); if (shown[on]) pick(shown[on]); }
    });
    closeBtn.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    if (openBtn) openBtn.addEventListener('click', open);
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open(); }
    });
  }

  /* ---------- nav: a bubble that follows the section you are reading ---------- */
  function chipOrName(a, id) { return id === 'hero' ? 'Home' : a.textContent.replace(/\s+/g, ' ').trim(); }
  function initScrollSpy(ui) {
    var nav = $('.nav');
    if (!nav) return;
    var links = {};
    $$('.nav a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    links.hero = links.top;
    var ids = ['hero', 'about', 'projects', 'designs', 'achievements', 'skills', 'gallery', 'socials'];

    var bubble = h('span', { class: 'nav-bubble', 'aria-hidden': 'true' });
    nav.insertBefore(bubble, nav.firstChild);

    var current = null;
    var lockUntil = 0;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // put the bubble behind the active link, and slide the bar so that link stays in view
    function place(id, instant) {
      var a = links[id];
      if (!a) return;
      Object.keys(links).forEach(function (k) { if (links[k]) links[k].removeAttribute('aria-current'); });
      a.setAttribute('aria-current', 'true');
      if (ui) ui.setCurrent(chipOrName(a, id), ids.indexOf(id));
      var chip = a.classList.contains('chip');
      bubble.style.opacity = chip ? '0' : '1';
      if (instant) bubble.style.transition = 'none';
      bubble.style.width = a.offsetWidth + 'px';
      bubble.style.height = a.offsetHeight + 'px';
      bubble.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
      if (instant) { void bubble.offsetWidth; bubble.style.transition = ''; }
      if (nav.scrollWidth > nav.clientWidth + 2) {
        var left = a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2;
        nav.scrollTo({ left: Math.max(0, left), behavior: instant || reduce ? 'auto' : 'smooth' });
      }
    }

    // the section whose top has passed a line a little above the middle of the screen
    function whichSection() {
      var probe = window.innerHeight * 0.38, found = 'hero';
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !el.hidden && el.getBoundingClientRect().top <= probe) found = id;
      });
      var doc = document.documentElement;
      if (window.innerHeight + window.pageYOffset >= doc.scrollHeight - 4) found = 'socials';
      return found;
    }
    function update(force) {
      if (!force && performance.now() < lockUntil) return;
      var id = whichSection();
      if (id !== current || force) { current = id; place(id, force === 'instant'); }
    }

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    window.addEventListener('resize', function () { update(true); });
    // tapping a link moves the bubble straight there instead of sliding through every section on the way
    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (id === 'top') id = 'hero';
      if (ui) ui.close();
      current = id; place(id);
      lockUntil = performance.now() + 900;
      setTimeout(function () { update(); }, 950);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { update(true); });
    update('instant');
  }

  /* ---------- start ---------- */
  renderContactStrip();
  renderExperience();
  renderEducation();
  renderJourney();
  renderSkillStrip();
  renderCerts('#achievement-list', D.achievements);
  renderCerts('#training-list', D.training);
  renderSkills();
  renderTabs();
  renderGrid();
  renderGalleryTabs();
  renderGallery();
  renderSocials();
  var topUI = buildTopbar();
  initSearch(topUI && topUI.searchBtn);
  initScrollSpy(topUI);
  syncFromHash();
})();