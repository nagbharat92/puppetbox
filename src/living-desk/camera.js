// Camera poses are in stage pixels, degrees and scale. Times are seconds.
const mix = (a, b, t) => Object.fromEntries(
  Object.keys(a).map(key => [key, a[key] + (b[key] - a[key]) * t])
);
const smooth = t => t * t * (3 - 2 * t);
const travelEase = t => t * t * t * (t * (6 * t - 15) + 10);

export const timings = Object.freeze({
  anticipation: .125, snapPan: .375, pushIn: .3125,
  pullBack: .55, pivot: .45, settle: .15
});

// A move anticipates by a small fraction, lands just past its target, then settles.
// Holds are explicit and return an identical pose at every sample.
function move(start, from, to, travel, overshoot = .008) {
  const anticipation = mix(from, to, -.012);
  const landing = mix(from, to, 1 + overshoot);
  const a = timings.anticipation, s = timings.settle;
  return [
    { start, end: start + a, from, to: anticipation, ease: smooth },
    { start: start + a, end: start + a + travel, from: anticipation, to: landing, ease: travelEase },
    { start: start + a + travel, end: start + a + travel + s, from: landing, to, ease: smooth }
  ];
}

// Reusable primitives return time segments that can be composed into a study.
export const cameraMotion = Object.freeze({
  snapPan: (start, from, to) => move(start, from, to, timings.snapPan),
  pushIn: (start, from, to) => move(start, from, to, timings.pushIn, .006),
  pullBack: (start, from, to) => move(start, from, to, timings.pullBack, .004),
  pivot: (start, from, to) => move(start, from, to, timings.pivot, .008),
});

// Sample any authored, non-overlapping sequence of motion segments.
export function sampleCamera(initial, segments, t) {
  let pose = initial;
  for (const segment of segments) {
    if (t < segment.start) return pose;
    if (t < segment.end) {
      const u = (t - segment.start) / (segment.end - segment.start);
      return mix(segment.from, segment.to, segment.ease(u));
    }
    pose = segment.to;
  }
  return pose;
}
