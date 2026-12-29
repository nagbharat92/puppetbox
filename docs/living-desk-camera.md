# Living Desk camera reference

## Tactile Snap

Tactile Snap is the canonical motion vocabulary for camera moves and future
typography, object and grid choreography. Reusable primitives and the deterministic
sampler live in `src/living-desk/camera.js`.

| Primitive | Travel |
| --- | ---: |
| Snap pan | 375 ms |
| Quick push-in | 312.5 ms |
| Pull back | 550 ms |
| Pivot | 450 ms |

Each move includes 125 ms of anticipation at −1.2% of the travel delta and
150 ms of settling. Travel uses quintic smootherstep
`6t⁵ − 15t⁴ + 10t³`. Anticipation and settling use cubic smoothstep
`3t² − 2t³`. Overshoot is 0.8% for pan and pivot, 0.6% for push-in and
0.4% for pull back. Holds return the exact target pose.

A camera pose contains stage-space center `x, y` in pixels, image rotation
`angle` in degrees and magnification `zoom`. The exported `cameraMotion`
functions accept a start time and two poses and return time segments. Keep
moves and their settles from overlapping. `sampleCamera` samples the segments
at any time. For other animated properties, retain the rhythm and choose
travel distances appropriate to the property.

## Intimate Framing

Intimate Framing keeps the viewer close to the physical surface. The lab applies
a fixed 1.55× framing scale to camera magnification. Lighting stays in stage
space. Check inverse-transformed frame corners against the 3400 × 3400 stage
throughout anticipation, travel and settling.

## Intentional Reframing

Choose each destination as an independently composed editorial close-up.
Use the mat's edges, ruler bands, numbers and occasional wood slivers as
compositional anchors. Check the path between destinations as well as the holds.
Avoid featureless central grid views and wide product-style establishing shots.

The current replaceable ten-second study uses upper-right corner, top ruler,
side ruler and pivoted side ruler poses from
`src/living-desk/camera-poses.js`. That file expresses the authored centers in
mat coordinates and converts them to stage coordinates using the mat's −5°
rotation. The motion primitives retain their approved timings and easing.

`src/living-desk/motion-study.js` assigns primitives to poses at authored times.
Future reels should supply their own shot-specific choreography based on their
typography, objects and story. No automatic tracking or composition selection
is involved.
