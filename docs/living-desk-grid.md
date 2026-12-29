# Living Grid V01 — Elastic Reflow

The study in `src/living-desk/motion-study.js` pairs three authored openings
with Tactile Snap camera moves. The camera leads and settles before the grid.
The final move returns to the resting grid. All holds are stationary.

`living-grid.js` exposes `reflowGrid(current, stageRect)`, `makeGridTrack(events)`
and `createLivingGrid(svg, events)`. A target has a stage-space top-left
and width and height measured along the mat's axes in stage pixels.
`stageRegionFromMat` helps author targets in the printed mat's coordinates.

The reflow selects a resting division index near the requested center, then
places its two lines around the target size. On each side, available space is
distributed preferentially to nearby cells using exponentially decreasing
weights. A minimum gap prevents crossings. The next move starts from the
preceding arrangement. Ticks interpolate between adjacent divisions and
numbers follow their corresponding divisions.

The motion uses 100 ms anticipation, a 450 ms smootherstep release, a 330 ms
settle, and up to 80 ms of distance-based line stagger. Overshoot is 2.8%.
Sampling uses absolute timeline time, including during scrubbing.

This is a separable rectangular reflow. Opening a cell moves entire rows and
columns, so the surrounding cells also change size. Targets near an edge may
be clamped to leave room for ordered divisions. The study has one opening at a
time and uses no physical simulation.
