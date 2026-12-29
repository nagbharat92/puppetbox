import { cameraMotion, sampleCamera } from './camera.js';
import { matToStage, stageRegionFromMat } from './living-grid.js';

const pose = (u, v, angle, zoom) => {
  const p = matToStage(u, v);
  return { x: p.x - 1700, y: p.y - 1700, angle, zoom };
};
const corner = pose(560, 460, 0, .86);
const landscape = pose(560, 460, 0, .90);
const portrait = pose(810, 850, 1.5, .90);
const square = pose(560, 1220, 0, .90);

const cameraSegments = [
  ...cameraMotion.pushIn(.9, corner, landscape),
  ...cameraMotion.snapPan(3, landscape, portrait),
  ...cameraMotion.snapPan(5.3, portrait, square),
  ...cameraMotion.pullBack(7.55, square, corner),
];

// Stage-space targets, authored in mat coordinates for easy art direction.
// Each release begins during the camera's travel deceleration.
export const gridEvents = [
  { start: 1.20, rect: stageRegionFromMat(350, 430, 360, 170) },
  { start: 3.35, rect: stageRegionFromMat(840, 820, 180, 360) },
  { start: 5.65, rect: stageRegionFromMat(420, 1300, 280, 280) },
  { start: 8.02 }
];

export const duration = 10;
export const cameraAt = t => sampleCamera(corner, cameraSegments, t);
