// The poster occupies the same single cell that Elastic Reflow opens.
export const posterCell = Object.freeze({ x:606, y:844, w:80, h:80 });
export const posterRegion = posterCell;

const clamp = t => Math.max(0,Math.min(1,t));
export const typeExpansion = (t, start, end) => {
  const u = clamp((t-start)/(end-start));
  return u*u*u*(u*(u*6-15)+10);
};
