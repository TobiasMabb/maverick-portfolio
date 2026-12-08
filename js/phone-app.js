/* Phone app layer: wallet card hero, story mode for projects.
   Runs only on screens 640px wide or less. To remove it: delete the phone-app.css and
   phone-app.js lines in index.html. Nothing else is changed. */
(function () {
  'use strict';
  var MQ = window.matchMedia('(max-width: 640px)');
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function P() { return window.PORTFOLIO || {}; }
  function has(s) { return typeof s === 'string' && s.trim() !== ''; }
  var ICON_X = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var ICON_SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>';

  /* ---------- toast ---------- */
  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = el('div', 'pa-toast'); toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1800);
  }
  function copy(text, label) {
    function ok() { toast('Copied ' + label); }
    function fallback() {
      var t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); ok(); } catch (e) { toast('Press and hold to copy'); } t.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
  }

  /* ---------- wallet card ---------- */
  function social(id, fb) {
    var s = (P().socials || []).filter(function (x) { return x.id === id; })[0];
    return s && has(s.value) ? s.value : fb;
  }
  function vcard(c) {
    var lines = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Torres;Maverick Miguel;A.;;', 'FN:Maverick Miguel A. Torres',
      'TITLE:BSIT student and web developer', 'ORG:Palawan State University',
      'TEL;TYPE=CELL:' + c.phone.replace(/[^\d+]/g, '').replace(/^0/, '+63'),
      'EMAIL:' + c.email, 'URL:https://www.mav-torres-portfolio.site/', 'URL:https://' + c.github, 'END:VCARD'];
    var blob = new Blob([lines.join('\r\n')], { type: 'text/vcard' });
    var a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'maverick-torres.vcf';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Contact card saved');
  }
  function walletCard() {
    var orb = $('.orb'); if (!orb || orb.classList.contains('pa-card')) return;
    var c = { email: social('email', 'mabbytorres03@gmail.com'), phone: social('phone', '0916 363 8417'), github: social('github', 'github.com/TobiasMabb') };
    orb.classList.add('pa-card');
    orb.removeAttribute('aria-hidden');
    orb.setAttribute('role', 'group'); orb.setAttribute('aria-label', 'Portrait card');
    var back = el('div', 'pa-back'); back.setAttribute('aria-hidden', 'true');
    var edu = (P().education || [])[0] || {};
    var credsEl = $$('.id .creds li').map(function (l) { return l.textContent.trim(); });
    var degree = credsEl[0] || edu.program || 'BS Information Technology';
    var cert = credsEl[1] || 'Google UX Design Professional';
    var chipEl = $('.rw-chip'); var open = (chipEl && chipEl.textContent.trim()) || 'Open to internships';
    back.appendChild(el('b', 'pa-bt', 'Hire me'));
    var st = el('span', 'pa-open'); st.appendChild(el('i')); st.appendChild(document.createTextNode(open)); back.appendChild(st);
    back.appendChild(el('b', 'pa-reply', 'Replies within 2 days.'));
    var grid = el('div', 'pa-tiles');
    [['Looking for', 'Web or systems design internship'], ['Based in', edu.place || 'Puerto Princesa, Palawan'], ['Now', '4th-year BSIT student'], ['Speaks', 'Filipino \u00b7 English']].forEach(function (r) {
      var t = el('div', 'pa-tile'); t.appendChild(el('small', null, r[0])); t.appendChild(el('strong', null, r[1])); grid.appendChild(t);
    });
    back.appendChild(grid);
    back.appendChild(el('small', 'pa-cl', 'Credentials'));
    [[degree, edu.school || 'Palawan State University', 'a'], [cert, 'Certificate', 'b']].forEach(function (r) {
      var row = el('div', 'pa-cred ' + r[2]); row.appendChild(el('i')); var tx = el('span'); tx.appendChild(el('strong', null, r[0])); tx.appendChild(el('small', null, r[1])); row.appendChild(tx); back.appendChild(row);
    });
    var acts = el('div', 'pa-acts');
    var save = el('button', 'pa-save', 'Save to contacts'); save.type = 'button'; save.tabIndex = -1;
    save.addEventListener('click', function (e) { e.stopPropagation(); vcard(c); });
    var rs = el('button', 'pa-res', 'Resume'); rs.type = 'button'; rs.tabIndex = -1;
    rs.addEventListener('click', function (e) { e.stopPropagation(); var r = $('#resume'); if (r) r.click(); });
    acts.appendChild(save); acts.appendChild(rs); back.appendChild(acts);
    orb.appendChild(back);
    var pill = el('button', 'pa-flip', 'Tap to flip'); pill.type = 'button'; pill.setAttribute('aria-pressed', 'false');
    orb.appendChild(pill);
    var busy = false;
    function flip() {
      if (busy) return; busy = true;
      var on = !orb.classList.contains('pa-flipped');
      function swap() {
        orb.classList.toggle('pa-flipped', on);
        back.setAttribute('aria-hidden', on ? 'false' : 'true');
        $$('button', back).forEach(function (b) { b.tabIndex = on ? 0 : -1; });
        pill.textContent = on ? 'Back to photo' : 'Tap to flip'; pill.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      if (REDUCE.matches) { swap(); busy = false; return; }
      orb.classList.add('pa-turn');
      setTimeout(function () { swap(); orb.classList.remove('pa-turn'); setTimeout(function () { busy = false; }, 170); }, 170);
    }
    orb.addEventListener('click', function (e) { if (e.target.closest('.pa-acts')) return; flip(); });
    pill.addEventListener('click', function (e) { e.stopPropagation(); flip(); });
  }

  /* ---------- project data read from a card ---------- */
  function projectOf(card) {
    var title = ($('.card-title', card) || {}).textContent || '';
    var pj = (P().projects || []).filter(function (p) { return p.title === title.trim(); })[0] || {};
    function tx(s) { var n = $(s, card); return n ? n.textContent.trim() : ''; }
    var shots = (pj.screenshots || []).filter(function (s) { return s && has(s.src); });
    var steps = [['Problem', tx('.cb-problem p')], ['Approach', tx('.card-sum')], ['Result', tx('.cb-outcome p')]].filter(function (s) { return s[1]; });
    return {
      title: title.trim(), tag: tx('.card .tag') || tx('.tag'), year: tx('.when'),
      steps: steps, shots: shots, stack: $$('.chips li', card).map(function (l) { return l.textContent.trim(); }),
      btn: $('.card-open', card)
    };
  }
  var bypass = false;
  function openOriginal(p) { if (!p.btn) return; bypass = true; p.btn.click(); bypass = false; }

  var lockN = 0;
  function lock(on) { lockN += on ? 1 : -1; document.documentElement.classList.toggle('pa-lock', lockN > 0); }

  /* ---------- story mode ---------- */
  var STEP_MS = 6000;
  function openStory(p, from) {
    var TONE = { Problem: 'rgba(201,60,50,.30)', Approach: 'rgba(125,147,255,.28)', Result: 'rgba(48,209,88,.22)', Screens: 'rgba(125,147,255,.2)' };
    var pages = p.steps.map(function (s) { return { name: s[0], text: s[1], pic: s[0] === 'Result' }; });
    if (p.shots.length > 1) pages.push({ name: 'Screens', shots: p.shots });
    if (!pages.length) { openOriginal(p); return; }
    var root = el('div', 'pa-story'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', p.title + ' story');
    var bars = el('div', 'pa-bars'), fills = pages.map(function () { var b = el('i'); var f = el('u'); b.appendChild(f); bars.appendChild(b); return f; });
    var head = el('div', 'pa-head');
    var who = el('div', 'pa-who'); who.appendChild(el('b', null, p.title)); who.appendChild(el('span', null, [p.tag, p.year].filter(Boolean).join(' · '))); head.appendChild(who);
    var share = el('button', 'pa-ib'); share.type = 'button'; share.setAttribute('aria-label', 'Share project'); share.innerHTML = ICON_SHARE;
    var x = el('button', 'pa-ib'); x.type = 'button'; x.setAttribute('aria-label', 'Close story'); x.innerHTML = ICON_X;
    head.appendChild(share); head.appendChild(x);
    var stage = el('div', 'pa-stage'), live = el('div', 'pa-live'); live.setAttribute('aria-live', 'polite');
    var zl = el('button', 'pa-zone l'); zl.type = 'button'; zl.setAttribute('aria-label', 'Previous');
    var zr = el('button', 'pa-zone r'); zr.type = 'button'; zr.setAttribute('aria-label', 'Next');
    var foot = el('div', 'pa-foot'); var more = el('button', 'pa-more', 'Open full case study'); more.type = 'button'; foot.appendChild(more);
    root.appendChild(bars); root.appendChild(head); root.appendChild(stage); root.appendChild(zl); root.appendChild(zr); root.appendChild(foot);
    document.body.appendChild(root); lock(true);
    requestAnimationFrame(function () { root.classList.add('on'); });

    var idx = 0, t0 = 0, elapsed = 0, raf = 0, paused = false, closed = false;
    function render() {
      stage.textContent = '';
      var pg = pages[idx];
      var card = el('div', 'pa-pg');
      card.appendChild(el('small', null, 'Step ' + (idx + 1) + ' of ' + pages.length));
      card.appendChild(el('h3', null, pg.name === 'Screens' ? 'Screens' : pg.name));
      if (pg.text) card.appendChild(el('p', null, pg.text));
      if (pg.shots) { var g = el('div', 'pa-shots'); pg.shots.slice(0, 4).forEach(function (s) { var im = el('img'); im.src = s.src; im.alt = s.caption || ''; im.loading = 'lazy'; g.appendChild(im); }); card.appendChild(g); }
      else if (pg.pic && p.shots[0]) { var im2 = el('img', 'pa-pimg'); im2.src = p.shots[0].src; im2.alt = ''; card.appendChild(im2); }
      stage.appendChild(card);
      root.style.setProperty('--pa-g', TONE[pg.name] || TONE.Screens);
      fills.forEach(function (f, i) { f.style.transform = 'scaleX(' + (i < idx ? 1 : 0) + ')'; });
      elapsed = 0; t0 = performance.now();
    }
    function tick(now) {
      if (closed) return;
      if (!paused && !REDUCE.matches) {
        elapsed += now - t0; var k = Math.min(1, elapsed / STEP_MS);
        fills[idx].style.transform = 'scaleX(' + k + ')';
        if (k >= 1 && idx < pages.length - 1) { idx++; render(); }
        else if (k >= 1) { fills[idx].style.transform = 'scaleX(1)'; }
      } else if (REDUCE.matches) fills[idx].style.transform = 'scaleX(1)';
      t0 = now; raf = requestAnimationFrame(tick);
    }
    function go(n) { if (n < 0) { idx = 0; render(); return; } if (n >= pages.length) return; idx = n; render(); }
    zr.addEventListener('click', function () { go(idx + 1); });
    zl.addEventListener('click', function () { go(idx - 1); });
    [zl, zr, stage].forEach(function (z) {
      z.addEventListener('pointerdown', function () { paused = true; root.classList.add('hold'); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { z.addEventListener(ev, function () { paused = false; root.classList.remove('hold'); }); });
    });
    function close(then) {
      if (closed) return; closed = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', key);
      root.classList.remove('on');
      setTimeout(function () { root.remove(); lock(false); if (then) then(); else if (from && from.focus) from.focus(); }, REDUCE.matches ? 0 : 240);
    }
    function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(idx + 1); else if (e.key === 'ArrowLeft') go(idx - 1); }
    document.addEventListener('keydown', key);
    x.addEventListener('click', function () { close(); });
    more.addEventListener('click', function () { close(function () { openOriginal(p); }); });
    share.addEventListener('click', function () {
      var url = location.origin + location.pathname + '#projects';
      if (navigator.share) navigator.share({ title: p.title, text: p.title + ' by Maverick Torres', url: url }).catch(function () {});
      else copy(url, 'link');
    });
    render(); raf = requestAnimationFrame(function (n) { t0 = n; tick(n); });
    setTimeout(function () { x.focus({ preventScroll: true }); }, 260);
  }

  /* ---------- tapping a project opens the story instead of the plain dialog ---------- */
  document.addEventListener('click', function (e) {
    if (!MQ.matches || bypass) return;
    var b = e.target.closest && e.target.closest('.card-open'); if (!b) return;
    var card = b.closest('.card'); if (!card) return;
    var p = projectOf(card);
    e.preventDefault(); e.stopImmediatePropagation();
    openStory(p, b);
  }, true);

  /* ---------- start ---------- */
  var started = false, tries = 0;
  function init() { if (started || !MQ.matches) return; started = true; walletCard(); }
  var t = setInterval(function () {
    if ($('.orb') || ++tries > 60) { clearInterval(t); init(); }
  }, 150);
  MQ.addEventListener('change', function () { init(); });
})();