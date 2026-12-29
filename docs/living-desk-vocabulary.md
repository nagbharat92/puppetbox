# Living Grid motion vocabulary

The Living Desk stack selects a curated study or the 14.5-second Showcase.
Scene switches independently hide the workbench, lighting and grid, or
freeze the camera at its opening pose. Selecting a behavior enables its node.

`studies.js` owns the authored timing, camera poses, reflow targets and graphic
cues. `living-grid.js` samples Elastic Reflow and maps resting divisions into
the current arrangement. `grid-graphics.js` uses that mapping for all active
marks. Its cues can overlap and are sampled directly from timeline time.

Make Room redistributes space across whole rows and columns. Trace travels
along edges and pulses at arrival. Highlight snaps four brackets into place
and fills the region. Outline draws two perimeter strokes. Measure grows
anchors, extensions and ticks. Focus emphasizes selected axes. Spread
activates neighboring cells in distance order.

The study uses authored rectangular regions and a single reflow opening at
a time. It has no physics simulation or free-form editing. Active ink is
under the stage lighting and follows the mat perspective.
