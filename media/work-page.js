// --- Frame-sequence helper (used by page scripts, e.g. Chasing Stars' PNG loops) ---
// Swapping img.src between plain file URLs re-requests the file on every swap when the
// host doesn't allow caching (claude.ai artifact preview, slow networks) and the loop
// looks frozen. preloadFrames() fetches each frame ONCE into memory (blob: URL) and
// returns frameAt(i): the in-memory URL when ready, otherwise the plain file URL.
window.preloadFrames = function (urls) {
  var blobs = new Array(urls.length);
  if (window.fetch && window.URL && URL.createObjectURL) {
    urls.forEach(function (u, i) {
      fetch(u).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      }).then(function (b) {
        blobs[i] = URL.createObjectURL(b);
      }).catch(function () {});
    });
  }
  return function frameAt(i) { return blobs[i] || urls[i]; };
};

(function () {
  var fixed = document.querySelector(".work-video-fixed");
  if (!fixed) return;

  var frame = fixed.querySelector(".work-video-frame");
  if (!frame) return;

  var readyMarked = false;

  function markReady() {
    if (readyMarked) return;
    readyMarked = true;
    fixed.classList.add("video-ready");
  }

  frame.addEventListener("load", markReady, { once: true });
  window.setTimeout(markReady, 3500);

  if (window.Vimeo) {
    try {
      var player = new window.Vimeo.Player(frame);
      player.ready().then(markReady).catch(function () {});
    } catch (_) {}
  }

})();

// --- Tap the hero video to expand it to fullscreen (mobile only — desktop's
// .work-video-fixed already covers the full viewport by default); swipe down
// or tap again to shrink it back to its place at the top of the page.
(function () {
  var container = document.querySelector(".work-video-fixed");
  var trigger = document.querySelector(".work-video-expand-trigger");
  if (!container || !trigger) return;

  var EXPANDED = "is-expanded";
  function isMobile() {
    return window.matchMedia("(max-width: 900px)").matches;
  }

  function collapse() {
    container.classList.remove(EXPANDED);
  }

  trigger.addEventListener("click", function () {
    if (!isMobile()) return;
    container.classList.toggle(EXPANDED);
  });

  var touchStartY = null;
  container.addEventListener(
    "touchstart",
    function (e) {
      if (!container.classList.contains(EXPANDED)) return;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  container.addEventListener(
    "touchmove",
    function (e) {
      if (touchStartY === null) return;
      var dy = e.touches[0].clientY - touchStartY;
      if (dy > 70) {
        collapse();
        touchStartY = null;
      }
    },
    { passive: true }
  );

  container.addEventListener("touchend", function () {
    touchStartY = null;
  });

  window.addEventListener("resize", function () {
    if (!isMobile()) collapse();
  });
})();
