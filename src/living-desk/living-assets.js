// First Living Assets motion source. Placement is fixed in physical stage pixels.
const willow = Object.freeze({
  src: '/living-assets/environment/shadow_foliage_willow_breeze_v01.mp4',
  x: 1190, y: 440, width: 1300, height: 1300 * 16 / 9,
  duration: 8, timelineDuration: 10, opacity: .48
});

export function createFoliagePlayback(host) {
  const video = document.createElement('video');
  video.className = 'living-foliage';
  video.defaultMuted = true;
  video.muted = true;
  video.src = willow.src;
  video.preload = 'auto';
  video.playsInline = true;
  video.preservesPitch = true;
  video.playbackRate = willow.duration / willow.timelineDuration;
  video.setAttribute('aria-hidden', 'true');
  Object.assign(video.style, {
    left: willow.x + 'px', top: willow.y + 'px',
    width: willow.width + 'px', height: willow.height + 'px',
    opacity: String(willow.opacity)
  });
  // Insert between sunlight and window shadows, all in stage coordinates.
  host.querySelector('.light-environment').before(video);

  let target = 0, shouldPlay = false, pendingPlay = false;
  let rate = willow.duration / willow.timelineDuration;
  function update() {
    if (video.readyState < 1) return;
    const desired = Math.min(willow.duration - 1 / 24, target * rate);
    if (Math.abs(video.currentTime - desired) > (shouldPlay ? .10 : .008)) {
      video.currentTime = desired;
    }
    if (shouldPlay && video.paused && !pendingPlay) {
      pendingPlay = true;
      video.play().then(() => {
        if (!shouldPlay) video.pause();
      }).catch(() => {
        // Playback may be blocked until a user gesture. The timeline remains seekable.
      }).finally(() => { pendingPlay = false; });
    } else if (!shouldPlay && !video.paused) {
      video.pause();
    }
  }
  video.addEventListener('loadedmetadata', update);
  return {
    setDuration(seconds) {
      // Keep the original breeze pace for short studies and stretch the
      // source across longer showcases so the endpoint fades remain intact.
      rate = willow.duration / Math.max(willow.timelineDuration, seconds);
      video.playbackRate = rate;
    },
    seek(t, playing = false) {
      target = Math.max(0, t);
      shouldPlay = playing;
      if (!playing) video.pause();
      update();
      // Allow offline callers to await the decoded frame after a seek.
      if (playing) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const ready = () => {
          if (video.readyState >= 2 && !video.seeking) { cleanup(); resolve(); }
        };
        const fail = () => { cleanup(); reject(new Error('Willow video failed to load')); };
        const cleanup = () => {
          video.removeEventListener('loadeddata', ready);
          video.removeEventListener('seeked', ready);
          video.removeEventListener('error', fail);
        };
        video.addEventListener('loadeddata', ready);
        video.addEventListener('seeked', ready);
        video.addEventListener('error', fail);
        if (video.error) fail(); else ready();
      });
    }
  };
}
