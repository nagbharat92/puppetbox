# Living Type V01.1 motion stability

The approved Tactile Snap camera, Elastic Reflow timing, compositions, palette
and lighting remain unchanged. Typography and grid are sampled from the same
timeline position.

## Diagnosis and implementation

The previous fitter rounded width and weight cache keys before measuring SVG
text. Crossing a cache boundary could abruptly change the fitted size and
position even with a continuous input. SVG bounds at small sizes also showed
rounding. Repeated fitting and occasional synchronous SVG measurements added
main-thread work. Axis-only and size-only probes separated these effects.
Grid motion and the camera contribute intentional movement; neither required
retiming to remove the fitting discontinuities.

The renderer now measures native Anybody glyph bounds at a large em size after
font loading and interpolates the cached width/weight samples continuously.
It solves the width fit within each sampled interval, scales uniformly and
keeps alignment anchors in mat space. SVG still renders the native width and
weight axes. Text and grid SVG elements are retained and updated in place.
Grid path coordinates retain their precision. Centered multiline text shares
a font size and horizontal center. New words are measured once on first use
after font loading; prewarm them before playback to avoid that initial cost.

## Validation

Run `node tests/living-type-motion-browser.mjs` and
`node tests/living-type-seek-browser.mjs` against the running Vite lab.
Set DESK_URL and CHROME_PATH to override the defaults.

The first test compares a reconstruction of the previous fitter with the new
renderer at 120 samples per second over motion windows. It measures the largest
second difference of the first word's SVG x, y and font size, in user units.
Values include intended easing and grid motion, so they are not pixel jitter
measurements. Spikes count samples above 0.5 units.

| Study | Previous max | New max | Previous spikes | New spikes |
| --- | ---: | ---: | ---: | ---: |
| Independent Type | 9.939 | 1.122 | 62 | 2 |
| Grid-led | 7.482 | 4.417 | 32 | 6 |
| Type-led | 7.611 | 1.891 | 37 | 4 |
| Synchronized | 0.245 | 0.245 | 0 | 0 |
| Composition | 0 | 0 | 0 | 0 |
| Play Showcase | 10.630 | 3.277 | 49 | 6 |

Composition samples mostly cover holds. Headless Chrome playback generally
reported 16.7 ms median frame intervals over two seconds per study. One
Synchronized run reported 33.3 ms at the 95th percentile. These intervals
measure scheduling and do not establish GPU performance on other machines.
The browser test verifies repeatable scene SVG and camera transforms after
out-of-order seeks, native axis settings, restart and replay in all six
studies. A centered multiline test checks shared size and center alignment.

Remaining limits include small interpolation errors between measured font
samples, browser font rasterization differences and velocity changes at grid
minimum-gap constraints. Video decoding is asynchronous and is excluded from
the SVG equality comparison.
