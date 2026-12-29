export function cueAt(cues, audioTime, offset = 0) {
  const time = audioTime - offset;
  // Half-open intervals: at a boundary, show the new cue, never the old one.
  let low = 0, high = cues.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1, cue = cues[mid];
    if (time < cue.start) high = mid - 1;
    else if (time >= cue.end) low = mid + 1;
    else return cue.value;
  }
  return 'X';
}
export function clamp(value, min, max) { return Math.max(min, Math.min(value, max)); }
export function formatTime(seconds) {
  const ms = Math.round(Math.max(0, seconds) * 1000);
  return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
