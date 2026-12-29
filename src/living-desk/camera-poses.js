// Authored poses in stage coordinates. The mat is rotated −5° on the stage.
// Coordinates below are chosen around its upper-right corner.
const matPose = (x, y, angle, zoom) => {
  const a = -5 * Math.PI / 180;
  return {
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
    angle, zoom
  };
};

export const deskPoses = Object.freeze({
  corner: matPose(75, -90, 0, .75),
  topRuler: matPose(48, -156, 0, .978),
  sideRuler: matPose(162, -63, 0, .978),
  sidePivot: matPose(162, -63, 1.5, .978),
});
