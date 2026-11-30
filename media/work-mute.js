(function() {
  var muteBtn = document.getElementById('workMute');
  var muteFrameImg = document.getElementById('workMuteFrame');
  var videoFrame = document.getElementById('workVideoFrame');
  if (!muteBtn || !muteFrameImg || !videoFrame) return;

  // Same reference element the home page uses (media/home.js): the first SVG
  // inside the scrolling content, whose top edge marks where the hero video
  // starts getting covered as you scroll.
  var workContentSvg = document.querySelector('.work-content-svg');

  // Same icon system as the home page (media/home.js): a 22-frame bounce plays
  // once on load to draw the eye, a matching black-icon animation continues
  // seamlessly if clicked mid-bounce, and after that it's just two static
  // icons swapping per mute state. Paths are relative to /pages/, hence "../".
  var MUTE_FRAME_COUNT = 22;
  var MUTE_FRAME_FPS = 24;
  var muteFrameTimer = null;
  var muteFrameIndex = 0;
  var hollowLoopActive = false;
  var MUTE_ICON_HOLLOW_STATIC = '../media/icons/Speaker-2--Streamline-Core-Remix.png';
  var MUTE_ICON_BLACK = '../media/icons/Speaker-2--Streamline-Plump.png';

  function hollowFrameUrl(i) {
    return '../media/icons/icon animation/icon_' + String(i).padStart(5, '0') + '.png';
  }

  function blackFrameUrl(i) {
    return '../media/icons/black icon animation/Speaker-2--Streamline-Plump_' + String(i).padStart(5, '0') + '.png';
  }

  // Each frame is fetched ONCE into memory (blob: URL) and the loop swaps between
  // those — swapping plain file URLs re-requests the file on every swap when the
  // host doesn't allow caching, and the icon looks frozen (same fix as home.js).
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
  var muteLoopPending = false;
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
    muteFrameImg.classList.add('work-mute-frame--anim');
    muteFrameTimer = window.setInterval(function() {
      muteFrameIndex = (muteFrameIndex + 1) % MUTE_FRAME_COUNT;
      muteFrameImg.src = hollowFramePath(muteFrameIndex);
    }, 1000 / MUTE_FRAME_FPS);
  }

  function stopMuteFrameLoop() {
    hollowLoopActive = false;
    muteLoopPending = false;
    if (muteFrameImg) muteFrameImg.classList.remove('work-mute-frame--anim');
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
      muteFrameImg.src = MUTE_ICON_BLACK;
      muteFrameImg.classList.remove('work-mute-frame--anim');
      muteFrameImg.classList.add('work-mute-frame--black-static');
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

  // --- YouTube IFrame Player API: controls the existing embed (autoplay=1&mute=1
  // already in its src), no reload. iframe needs enablejsapi=1 in its src for this to work. ---
  var ytPlayer = null;
  var isMuted = true;
  var playerReady = false;

  // Scroll-linked volume: same linear 0-100% fade as the home page (media/home.js),
  // driven by YouTube's own setVolume(0-100) — no native <video>/iOS quirks to work
  // around here since the player API handles that internally.
  var scrollVolRaf = null;

  function applyScrollVolume() {
    if (!workContentSvg || !playerReady || isMuted) return;
    var rect = workContentSvg.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    var factor = Math.max(0, Math.min(1, rect.top / vh));
    try { ytPlayer.setVolume(Math.round(factor * 100)); } catch (_) {}
  }

  function scheduleScrollVolume() {
    if (scrollVolRaf != null) return;
    scrollVolRaf = window.requestAnimationFrame(function() {
      scrollVolRaf = null;
      applyScrollVolume();
    });
  }

  window.addEventListener('scroll', scheduleScrollVolume, { passive: true });
  window.addEventListener('resize', scheduleScrollVolume, { passive: true });

  function loadYouTubeApiAndAttach() {
    function attach() {
      ytPlayer = new window.YT.Player('workVideoFrame', {
        events: {
          onReady: function() {
            if (isMuted) { ytPlayer.mute(); } else { ytPlayer.unMute(); }
            playerReady = true;
            applyScrollVolume();
          }
        }
      });
    }
    if (window.YT && window.YT.Player) {
      attach();
      return;
    }
    var prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function() {
      if (prevReady) prevReady();
      attach();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  }

  loadYouTubeApiAndAttach();

  muteBtn.addEventListener('click', function() {
    isMuted = !isMuted;
    muteBtn.setAttribute('aria-label', isMuted ? 'Unmute video' : 'Mute video');
    if (ytPlayer) {
      if (isMuted) { ytPlayer.mute(); } else { ytPlayer.unMute(); }
    }
    applyScrollVolume();

    if (!isMuted && hollowLoopActive) {
      finishIntoBlackTail();
    } else {
      stopMuteFrameLoop();
      muteFrameImg.src = isMuted ? MUTE_ICON_HOLLOW_STATIC : MUTE_ICON_BLACK;
      muteFrameImg.classList.toggle('work-mute-frame--black-static', !isMuted);
    }
  });

  startMuteFrameLoop();
})();
