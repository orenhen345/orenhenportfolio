/*
  Mosaic hover previews (home page)
  ---------------------------------
  Each work card can play a short muted loop on hover: my_web/previews/<slug>.mp4.
  If the clip file doesn't exist yet, the card simply stays a static image.

  Per-card tuning — data attributes on the <a class="mosaic-card">:
    data-preview="sunset"            clip name (= the work's slug)
    data-preview-start="0"           seconds: where the loop starts (and restarts)
    data-preview-pos="50% 50%"       which part of the frame shows inside the card (X% Y%)
    data-preview-zoom="1"            1 = fill the card, >1 = zoom in
    data-preview-fade="350"          ms: cross-fade from the still image to the video

  Calibration: open index.html?calibrate — click a card, move the sliders, then
  "Copy" and paste the line into index.html (or send it to Claude).

  Desktop (mouse): plays on hover / keyboard focus.
  Touch devices: plays the card closest to the middle of the screen, one at a time.
  prefers-reduced-motion: no previews (except in calibration mode).
*/
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll('.mosaic-card[data-preview]'));
  if (!cards.length) return;

  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var calibrate = /[?&#]calibrate\b/.test(location.search + location.hash);
  var reduceMotion = mq('(prefers-reduced-motion: reduce)');
  var canHover = mq('(hover: hover) and (pointer: fine)');
  if (reduceMotion && !calibrate) return;

  var DEFAULTS = { start: 0, pos: '50% 50%', zoom: 1, fade: 350 };

  function cfg(card) {
    var d = card.dataset;
    return {
      start: Math.max(0, parseFloat(d.previewStart) || DEFAULTS.start),
      pos: d.previewPos || DEFAULTS.pos,
      zoom: parseFloat(d.previewZoom) || DEFAULTS.zoom,
      fade: isNaN(parseInt(d.previewFade, 10)) ? DEFAULTS.fade : parseInt(d.previewFade, 10)
    };
  }

  function applyStyle(card) {
    var c = cfg(card);
    card.style.setProperty('--preview-pos', c.pos);
    card.style.setProperty('--preview-zoom', String(c.zoom));
    card.style.setProperty('--preview-fade', c.fade + 'ms');
  }

  function ensureVideo(card) {
    if (card._pvState === 'missing') return null;
    if (card._pv) return card._pv;
    var v = document.createElement('video');
    v.className = 'mosaic-preview';
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.loop = false; // looped by hand, so the loop restarts at data-preview-start
    v.preload = 'auto';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.addEventListener('error', function () {
      card._pvState = 'missing';
      card._pv = null;
      card.classList.remove('is-previewing');
      if (v.parentNode) v.parentNode.removeChild(v);
      if (calibrate) updatePanel();
    });
    v.addEventListener('ended', function () {
      try { v.currentTime = cfg(card).start; } catch (e) {}
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    v.src = 'my_web/previews/' + card.dataset.preview + '.mp4';
    card.querySelector('.mosaic-cover').appendChild(v);
    card._pv = v;
    return v;
  }

  function start(card) {
    var v = ensureVideo(card);
    if (!v) return;
    clearTimeout(card._pvTimer);
    if (!card.classList.contains('is-previewing')) {
      try { v.currentTime = cfg(card).start; } catch (e) {}
    }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    card.classList.add('is-previewing');
  }

  function stop(card) {
    card.classList.remove('is-previewing');
    var v = card._pv;
    if (!v) return;
    clearTimeout(card._pvTimer);
    // let the fade-out finish before pausing / rewinding
    card._pvTimer = setTimeout(function () {
      v.pause();
      try { v.currentTime = cfg(card).start; } catch (e) {}
    }, cfg(card).fade + 50);
  }

  cards.forEach(applyStyle);

  if (calibrate) { initCalibration(); return; }

  if (canHover) {
    cards.forEach(function (card) {
      card.addEventListener('mouseenter', function () { start(card); });
      card.addEventListener('mouseleave', function () { stop(card); });
      card.addEventListener('focus', function () { start(card); });
      card.addEventListener('blur', function () { stop(card); });
    });
    return;
  }

  // Touch: play the card nearest the vertical middle of the screen
  if (!('IntersectionObserver' in window)) return;
  var visible = new Set();
  var active = null;
  function pickActive() {
    var mid = window.innerHeight / 2, best = null, bestDist = Infinity;
    visible.forEach(function (card) {
      var r = card.getBoundingClientRect();
      var dist = Math.abs((r.top + r.bottom) / 2 - mid);
      if (dist < bestDist) { bestDist = dist; best = card; }
    });
    if (best === active) return;
    if (active) stop(active);
    active = best;
    if (active) start(active);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.intersectionRatio >= 0.6) visible.add(e.target); else visible.delete(e.target);
    });
    pickActive();
  }, { threshold: [0, 0.6, 1] });
  cards.forEach(function (c) { io.observe(c); });
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; pickActive(); });
  }, { passive: true });

  // ---------------- calibration mode ----------------
  var panel, selected, fields;

  function attrLine(card) {
    var c = cfg(card);
    return 'data-preview="' + card.dataset.preview + '" data-preview-start="' + round(c.start, 2) +
      '" data-preview-pos="' + c.pos + '" data-preview-zoom="' + round(c.zoom, 2) +
      '" data-preview-fade="' + c.fade + '"';
  }
  function round(n, d) { var k = Math.pow(10, d); return Math.round(n * k) / k; }
  function parsePos(pos) {
    var m = String(pos).match(/(-?[\d.]+)%\s+(-?[\d.]+)%/);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [50, 50];
  }

  function select(card) {
    if (selected && selected !== card) { selected.classList.remove('is-calibrating'); stop(selected); }
    selected = card;
    card.classList.add('is-calibrating');
    start(card);
    updatePanel();
  }

  function updatePanel() {
    if (!panel) return;
    var has = !!selected;
    panel.querySelector('.pvc-name').textContent = has ? (selected.querySelector('.mosaic-cta') || {}).textContent || selected.dataset.preview : 'לחץ על כרטיס';
    panel.querySelector('.pvc-body').hidden = !has;
    if (!has) return;
    var c = cfg(selected), xy = parsePos(c.pos);
    fields.x.value = xy[0]; fields.y.value = xy[1];
    fields.zoom.value = c.zoom; fields.start.value = c.start; fields.fade.value = c.fade;
    Object.keys(fields).forEach(function (k) {
      panel.querySelector('[data-out="' + k + '"]').textContent = fields[k].value;
    });
    var v = selected._pv;
    if (v && v.duration) fields.start.max = Math.max(0, Math.floor(v.duration * 10) / 10);
    panel.querySelector('.pvc-missing').hidden = selected._pvState !== 'missing';
    panel.querySelector('.pvc-line').value = attrLine(selected);
  }

  function onInput() {
    if (!selected) return;
    var d = selected.dataset;
    d.previewPos = fields.x.value + '% ' + fields.y.value + '%';
    d.previewZoom = fields.zoom.value;
    d.previewFade = fields.fade.value;
    var startChanged = parseFloat(d.previewStart || '0') !== parseFloat(fields.start.value);
    d.previewStart = fields.start.value;
    applyStyle(selected);
    if (startChanged && selected._pv) { try { selected._pv.currentTime = parseFloat(fields.start.value); } catch (e) {} }
    updatePanel();
  }

  function copy(text, btn) {
    var done = function () { var t = btn.textContent; btn.textContent = 'הועתק ✓'; setTimeout(function () { btn.textContent = t; }, 1400); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text); done();
  }
  function fallbackCopy(text) {
    var ta = panel.querySelector('.pvc-line');
    ta.value = text; ta.focus(); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
  }

  function initCalibration() {
    document.documentElement.classList.add('preview-calibrating');
    cards.forEach(function (card) {
      ensureVideo(card);
      card.addEventListener('click', function (e) { e.preventDefault(); select(card); });
    });
    panel = document.createElement('div');
    panel.className = 'pvc-panel';
    panel.setAttribute('dir', 'rtl');
    panel.innerHTML =
      '<div class="pvc-head"><strong>כיול תצוגה מקדימה</strong> · <span class="pvc-name"></span></div>' +
      '<p class="pvc-missing" hidden>אין עדיין קליפ לעבודה הזו (my_web/previews/…mp4).</p>' +
      '<div class="pvc-body" hidden>' +
      slider('x', 'מיקום אופקי (%)', 0, 100, 1) +
      slider('y', 'מיקום אנכי (%)', 0, 100, 1) +
      slider('zoom', 'זום', 1, 2, 0.01) +
      slider('start', 'נקודת התחלה (שניות)', 0, 30, 0.1) +
      slider('fade', 'משך מעבר (ms)', 0, 1500, 50) +
      '<textarea class="pvc-line" rows="2" readonly></textarea>' +
      '<div class="pvc-btns"><button type="button" class="pvc-copy">העתק כרטיס זה</button>' +
      '<button type="button" class="pvc-copy-all">העתק את כולם</button></div>' +
      '</div>';
    document.body.appendChild(panel);
    fields = {};
    ['x', 'y', 'zoom', 'start', 'fade'].forEach(function (k) {
      fields[k] = panel.querySelector('[name="' + k + '"]');
      fields[k].addEventListener('input', onInput);
    });
    panel.querySelector('.pvc-copy').addEventListener('click', function (e) { copy(attrLine(selected), e.currentTarget); });
    panel.querySelector('.pvc-copy-all').addEventListener('click', function (e) {
      copy(cards.map(attrLine).join('\n'), e.currentTarget);
    });
    cards.forEach(function (card) {
      if (card._pv) card._pv.addEventListener('loadedmetadata', function () { if (card === selected) updatePanel(); });
    });
    updatePanel();
  }

  function slider(name, label, min, max, step) {
    return '<label class="pvc-row"><span>' + label + '</span>' +
      '<input type="range" name="' + name + '" min="' + min + '" max="' + max + '" step="' + step + '" />' +
      '<output data-out="' + name + '"></output></label>';
  }
})();
