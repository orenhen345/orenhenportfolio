(function() {
  var heroVid = document.querySelector('.hero-video');
  var muteBtn = document.getElementById('heroMute');
  var muteFrameImg = document.getElementById('heroMuteFrame');

  // Hand-animated mute-icon loop (22 PNG frames, 24fps) — plays once on load to
  // draw the eye to the button. After the first click it's done for good; from
  // then on the button just swaps between two static icons per mute state.
  //
  // If the click lands mid-bounce, we don't cut it off — there's a matching
  // 22-frame black-icon animation, and we ride the same motion into it from
  // whatever frame we're already on, play it out once, then settle static.
  var MUTE_FRAME_COUNT = 22;
  var MUTE_FRAME_FPS = 24;
  var muteFrameTimer = null;
  var muteFrameIndex = 0;
  var hollowLoopActive = false;
  var MUTE_ICON_HOLLOW_STATIC = 'media/icons/Speaker-2--Streamline-Core-Remix.png';
  var MUTE_ICON_BLACK = 'media/icons/Speaker-2--Streamline-Plump.png';

  function hollowFrameUrl(i) {
    return 'media/icons/icon animation/icon_' + String(i).padStart(5, '0') + '.png';
  }

  function blackFrameUrl(i) {
    return 'media/icons/black icon animation/Speaker-2--Streamline-Plump_' + String(i).padStart(5, '0') + '.png';
  }

  // Swapping img.src every ~41ms (24fps) re-requests the file on every swap when the
  // host doesn't allow caching (seen on the claude.ai artifact preview, and possible
  // on any slow network) — the icon then looks frozen. So every frame is fetched ONCE
  // into memory (blob: URL) and the loop swaps between those; no network per frame.
  // If fetching fails (e.g. file://), we fall back to the plain file paths.
  var hollowBlobUrls = [];
  var blackBlobUrls = [];
  function hollowFramePath(i) { return hollowBlobUrls[i] || hollowFrameUrl(i); }
  function blackFramePath(i) { return blackBlobUrls[i] || blackFrameUrl(i); }

  function fetchFrame(url, store, i) {
    if (!window.fetch || !window.URL || !URL.createObjectURL) return Promise.resolve();
    return fetch(url).then(function(r) {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    }).then(function(b) {
      store[i] = URL.createObjectURL(b);
    }).catch(function() {});
  }

  var hollowFetches = [];
  for (var _pf = 0; _pf < MUTE_FRAME_COUNT; _pf++) {
    hollowFetches.push(fetchFrame(hollowFrameUrl(_pf), hollowBlobUrls, _pf));
    fetchFrame(blackFrameUrl(_pf), blackBlobUrls, _pf);
  }

  var hollowFramesLoaded = false;
  var muteLoopPending = false; // start was requested before the frames finished loading
  Promise.race([
    Promise.all(hollowFetches),
    new Promise(function(res) { setTimeout(res, 3000); })
  ]).then(function() {
    hollowFramesLoaded = true;
    if (muteLoopPending) { muteLoopPending = false; runMuteFrameLoop(); }
  });

  function startMuteFrameLoop() {
    if (muteFrameTimer || !muteFrameImg) return;
    if (!hollowFramesLoaded) { muteLoopPending = true; return; }
    runMuteFrameLoop();
  }

  function runMuteFrameLoop() {
    if (muteFrameTimer || !muteFrameImg) return;
    hollowLoopActive = true;
    muteFrameImg.classList.add('hero-mute-frame--anim');
    muteFrameTimer = window.setInterval(function() {
      muteFrameIndex = (muteFrameIndex + 1) % MUTE_FRAME_COUNT;
      muteFrameImg.src = hollowFramePath(muteFrameIndex);
    }, 1000 / MUTE_FRAME_FPS);
  }

  function stopMuteFrameLoop() {
    hollowLoopActive = false;
    muteLoopPending = false;
    if (muteFrameImg) muteFrameImg.classList.remove('hero-mute-frame--anim');
    if (muteFrameTimer) {
      window.clearInterval(muteFrameTimer);
      muteFrameTimer = null;
    }
  }

  function finishIntoBlackTail() {
    hollowLoopActive = false;
    muteLoopPending = false;
    if (muteFrameTimer) {
      window.clearInterval(muteFrameTimer);
      muteFrameTimer = null;
    }
    if (!muteFrameImg) return;

    function settleOnStaticBlack() {
      // Land on the exact same static file the instant-swap path uses (not the
      // animation's own last frame — that's a different, bigger transparent
      // canvas and never quite lines up pixel-for-pixel with the static icon).
      muteFrameImg.src = MUTE_ICON_BLACK;
      muteFrameImg.classList.remove('hero-mute-frame--anim');
      muteFrameImg.classList.add('hero-mute-frame--black-static');
    }

    muteFrameImg.src = blackFramePath(muteFrameIndex);
    if (muteFrameIndex >= MUTE_FRAME_COUNT - 1) {
      settleOnStaticBlack();
      return;
    }
    muteFrameTimer = window.setInterval(function() {
      muteFrameIndex++;
      if (muteFrameIndex >= MUTE_FRAME_COUNT - 1) {
        window.clearInterval(muteFrameTimer);
        muteFrameTimer = null;
        settleOnStaticBlack();
      } else {
        muteFrameImg.src = blackFramePath(muteFrameIndex);
      }
    }, 1000 / MUTE_FRAME_FPS);
  }

  if (heroVid && muteBtn) {
    /* Scroll-linked volume: linear 0–100% as .hero-frame-svg top moves from viewport top to bottom.
       iOS/Safari ignore video.volume — use Web Audio GainNode when needed. */
    var heroFrameSvg = document.querySelector('.hero-frame-svg');
    var scrollVolRaf = null;
    var scrollVolDebugHud = null;
    var scrollVolMode = null; /* null | 'volume' | 'gain' */
    var scrollGainCtx = null;
    var scrollGainNode = null;
    try {
      var _u = new URLSearchParams(window.location.search);
      if (_u.get('scrollVolDebug') === '1') {
        scrollVolDebugHud = document.createElement('div');
        scrollVolDebugHud.id = 'scrollVolDebugHud';
        scrollVolDebugHud.setAttribute('aria-hidden', 'true');
        scrollVolDebugHud.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:10060;padding:6px 10px;font:12px/1.2 system-ui,sans-serif;background:rgba(15,28,38,.85);color:#e8f0ff;border-radius:6px;pointer-events:none;';
        document.body.appendChild(scrollVolDebugHud);
      }
    } catch (_) {}

    function prefersScrollGainPath() {
      try {
        var ua = navigator.userAgent || '';
        if (/iPhone|iPad|iPod/i.test(ua)) return true;
        if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return true;
      } catch (_) {}
      return false;
    }

    function testVolumePropertyWorks() {
      try {
        var saved = heroVid.volume;
        heroVid.volume = 0.314159;
        var ok = Math.abs(heroVid.volume - 0.314159) < 0.02;
        heroVid.volume = saved;
        return ok;
      } catch (_) {
        return false;
      }
    }

    function tryCreateScrollGainGraph() {
      if (scrollGainNode) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        scrollGainCtx = new AC();
        var src = scrollGainCtx.createMediaElementSource(heroVid);
        scrollGainNode = scrollGainCtx.createGain();
        src.connect(scrollGainNode);
        scrollGainNode.connect(scrollGainCtx.destination);
        scrollGainNode.gain.value = 1;
        heroVid.volume = 1;
        return true;
      } catch (_) {
        scrollGainCtx = null;
        scrollGainNode = null;
        return false;
      }
    }

    function ensureScrollVolumePath() {
      if (scrollVolMode !== null) return;
      if (prefersScrollGainPath()) {
        if (tryCreateScrollGainGraph()) {
          scrollVolMode = 'gain';
          return;
        }
      }
      if (testVolumePropertyWorks()) {
        scrollVolMode = 'volume';
        return;
      }
      if (tryCreateScrollGainGraph()) {
        scrollVolMode = 'gain';
        return;
      }
      scrollVolMode = 'volume';
    }

    function resumeScrollAudioIfNeeded() {
      try {
        if (scrollGainCtx && scrollGainCtx.state === 'suspended') {
          scrollGainCtx.resume().catch(function() {});
        }
      } catch (_) {}
    }

    function applyHeroScrollVolume() {
      if (!heroFrameSvg) return;
      var rect = heroFrameSvg.getBoundingClientRect();
      var vh = window.innerHeight || 1;
      var factor = Math.max(0, Math.min(1, rect.top / vh));
      if (scrollVolDebugHud) {
        var modeLabel = scrollVolMode === 'gain' ? 'gain' : scrollVolMode === 'volume' ? 'vol' : '…';
        scrollVolDebugHud.textContent = 'Scroll: ' + Math.round(factor * 100) + '% [' + modeLabel + ']';
      }
      if (heroVid.muted) {
        if (scrollGainNode) scrollGainNode.gain.value = 0;
        return;
      }
      ensureScrollVolumePath();
      resumeScrollAudioIfNeeded();
      if (scrollVolMode === 'gain' && scrollGainNode) {
        scrollGainNode.gain.value = factor;
        heroVid.volume = 1;
      } else {
        heroVid.volume = factor;
      }
    }

    function scheduleHeroScrollVolume() {
      if (scrollVolRaf != null) return;
      scrollVolRaf = window.requestAnimationFrame(function() {
        scrollVolRaf = null;
        applyHeroScrollVolume();
      });
    }

    window.addEventListener('scroll', scheduleHeroScrollVolume, { passive: true });
    window.addEventListener('resize', scheduleHeroScrollVolume, { passive: true });
    applyHeroScrollVolume();

    muteBtn.addEventListener('click', function() {
      heroVid.muted = !heroVid.muted;
      muteBtn.setAttribute('aria-label', heroVid.muted ? 'Unmute video' : 'Mute video');

      if (!heroVid.muted && hollowLoopActive) {
        finishIntoBlackTail();
      } else {
        stopMuteFrameLoop();
        if (muteFrameImg) {
          muteFrameImg.src = heroVid.muted ? MUTE_ICON_HOLLOW_STATIC : MUTE_ICON_BLACK;
          muteFrameImg.classList.toggle('hero-mute-frame--black-static', !heroVid.muted);
        }
      }

      if (!heroVid.muted) {
        ensureScrollVolumePath();
        resumeScrollAudioIfNeeded();
      }
      applyHeroScrollVolume();
    });

    heroVid.play().catch(function() {});
    applyHeroScrollVolume();
    startMuteFrameLoop();
  }

  // --- Tap the hero video to expand it to fullscreen (mobile only — desktop's
  // .hero-video-fixed already covers the full viewport by default); swipe
  // down or tap again to shrink it back to its place at the top of the page.
  (function () {
    var container = document.querySelector('.hero-video-fixed');
    var trigger = document.querySelector('.hero-video-expand-trigger');
    if (!container || !trigger) return;

    var EXPANDED = 'is-expanded';
    function isMobile() {
      return window.matchMedia('(max-width: 900px)').matches;
    }

    function collapse() {
      container.classList.remove(EXPANDED);
    }

    trigger.addEventListener('click', function () {
      if (!isMobile()) return;
      container.classList.toggle(EXPANDED);
    });

    var touchStartY = null;
    container.addEventListener('touchstart', function (e) {
      if (!container.classList.contains(EXPANDED)) return;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    container.addEventListener('touchmove', function (e) {
      if (touchStartY === null) return;
      var dy = e.touches[0].clientY - touchStartY;
      if (dy > 70) {
        collapse();
        touchStartY = null;
      }
    }, { passive: true });

    container.addEventListener('touchend', function () {
      touchStartY = null;
    });

    window.addEventListener('resize', function () {
      if (!isMobile()) collapse();
    });
  })();

  var welcomeFonts = [
    "Welcome-Bernhc",
    "Welcome-Showg",
    "Welcome-Broadw",
    "Welcome-Bauhs93",
    "Welcome-Segmdl2",
    "Welcome-Coopbl",
    "Welcome-Latinwd"
  ];
  var letters = document.querySelectorAll('.hero-welcome-title .welcome-letter');
  if (letters.length && welcomeFonts.length) {
    var timeIndex = 0;
    var n = welcomeFonts.length;
    setInterval(function() {
      for (var i = 0; i < letters.length; i++) {
        var fontIndex = ((timeIndex - i) % n + n) % n;
        letters[i].style.fontFamily = '"' + welcomeFonts[fontIndex] + '", sans-serif';
      }
      timeIndex++;
    }, 1000);
  }

  var welcomeSection = document.querySelector('.hero-welcome');
  if (welcomeSection && 'IntersectionObserver' in window) {
    var welcomeAnimated = false;
    var welcomeObserver = null;
    function markWelcomeInView() {
      if (welcomeAnimated) return;
      welcomeSection.classList.add('welcome-in-view');
      welcomeAnimated = true;
      if (welcomeObserver) welcomeObserver.disconnect();
    }
    welcomeObserver = new IntersectionObserver(function(entries) {
      var ent = entries[0];
      if (ent.isIntersecting) markWelcomeInView();
    }, { root: null, rootMargin: '0px', threshold: 0 });
    welcomeObserver.observe(welcomeSection);
    function fallbackWelcomeIfVisible() {
      if (welcomeAnimated) return;
      var r = welcomeSection.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) markWelcomeInView();
    }
    window.addEventListener('scroll', fallbackWelcomeIfVisible, { passive: true });
    window.addEventListener('resize', fallbackWelcomeIfVisible);
    window.requestAnimationFrame(fallbackWelcomeIfVisible);
    setTimeout(fallbackWelcomeIfVisible, 0);
  } else if (welcomeSection) {
    welcomeSection.classList.add('welcome-in-view');
  }

  // --- Contact: letter-by-letter drop-in when reaching bottom quarter ---
  try {
    var contactAbout = document.querySelector('#contact .home-contact-about');
    var contactTalk = document.querySelector('#contact .home-contact-talk');
    if (contactAbout && contactTalk && 'IntersectionObserver' in window) {
      function splitTextToLetters(container) {
        if (!container || container.dataset.lettersSplit === '1') return;
        // Split ONLY the big titles (h2). Do not touch the smaller text/links.
        var nodes = container.querySelectorAll('h2');
        for (var n = 0; n < nodes.length; n++) {
          var el = nodes[n];
          if (!el || el.dataset.lettersSplit === '1') continue;
          var txt = el.textContent || '';
          el.textContent = '';
          var letterIndex = 0;
          for (var i = 0; i < txt.length; i++) {
            var ch = txt[i];
            if (ch === ' ') {
              el.appendChild(document.createTextNode(' '));
              continue;
            }
            var span = document.createElement('span');
            span.className = 'contact-letter';
            span.textContent = ch;
            span.style.setProperty('--i', letterIndex);
            el.appendChild(span);
            letterIndex++;
          }
          el.dataset.lettersSplit = '1';
        }
        container.dataset.lettersSplit = '1';
      }

      splitTextToLetters(contactAbout);
      splitTextToLetters(contactTalk);

      var revealObserver = new IntersectionObserver(function(entries) {
        for (var i = 0; i < entries.length; i++) {
          var ent = entries[i];
          if (ent.isIntersecting) {
            if (ent.target === contactAbout) contactAbout.classList.add('contact-revealed');
            if (ent.target === contactTalk) contactTalk.classList.add('contact-revealed');
            revealObserver.unobserve(ent.target);
          }
        }
      }, { root: null, rootMargin: '0px 0px -25% 0px', threshold: 0 });

      revealObserver.observe(contactAbout);
      revealObserver.observe(contactTalk);
    }
  } catch (_) {}
})();
