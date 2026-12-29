/** Recording seconds ↔ content pixels. Scroll is a separate viewport concern.
 * No rounding of recording time, anchors or production events.
 */
export function createTimeScale({pixelsPerSecond, origin = 0}) {
  if (!Number.isFinite(pixelsPerSecond) || pixelsPerSecond <= 0 || !Number.isFinite(origin)) {
    throw new RangeError('Timeline scale requires a positive finite pixelsPerSecond and finite origin');
  }
  return Object.freeze({
    pixelsPerSecond, origin,
    timeToX: time => origin + time * pixelsPerSecond,
    xToTime: x => (x - origin) / pixelsPerSecond,
  });
}

export function clampTime(time, duration) {
  return Math.max(0, Math.min(Number.isFinite(duration) ? Math.max(0, duration) : 0, Number.isFinite(time) ? time : 0));
}

export function pointerTime(clientX, {left, scrollLeft = 0}, scale, duration) {
  return clampTime(scale.xToTime(clientX - left + scrollLeft), duration);
}

export function rulerTicks(duration, scale, minSpacing = 60) {
  if (!Number.isFinite(duration) || duration < 0 || !Number.isFinite(minSpacing) || minSpacing <= 0) {
    throw new RangeError('Ruler requires a nonnegative finite duration and positive spacing');
  }
  const desired = minSpacing / scale.pixelsPerSecond;
  const power = 10 ** Math.floor(Math.log10(desired));
  const step = [1, 2, 5, 10].map(v => v * power).find(v => v >= desired);
  const ticks = [];
  for (let i = 0; i <= Math.floor(duration / step); i++) {
    const time = i * step;
    ticks.push({time, x: scale.timeToX(time)});
  }
  return ticks;
}

export function formatTime(time, precision = 2) {
  if (!Number.isInteger(precision) || precision < 0 || precision > 3) throw new RangeError('Precision must be 0–3');
  const factor = 10 ** precision;
  const units = Math.round(Math.max(0, Number.isFinite(time) ? time : 0) * factor);
  const minutes = Math.floor(units / (60 * factor));
  const seconds = ((units % (60 * factor)) / factor).toFixed(precision);
  return `${minutes}:${seconds.padStart(precision ? precision + 3 : 2, '0')}`;
}
