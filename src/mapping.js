// Zero-based, row-major cells. The original photograph is never extracted.
export const SPRITES = [
  { name: 'Relaxed rest', short: 'Rest' },
  { name: 'Lip seal · M/B/P', short: 'M/B/P' },
  { name: 'Narrow spread · EE', short: 'EE' },
  { name: 'Medium open · EH', short: 'EH' },
  { name: 'Wide open · AH', short: 'AH' },
  { name: 'Soft round · OH', short: 'OH' },
  { name: 'Tight round · OO', short: 'OO' },
  { name: 'Lip to teeth · F/V', short: 'F/V' },
];
export const CUE_TO_CELL = Object.freeze({ X: 0, A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 3 });
export function cellForCue(cue) { return CUE_TO_CELL[cue] ?? 0; }
