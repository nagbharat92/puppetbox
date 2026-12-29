# Living Type V01

Living Type is a scene node in Living Desk. Its studies include Independent
Type, Grid-led, Type-led, Synchronized, Composition and Play Showcase.

## Implementation

- `type-fonts.js` loads the locally hosted fonts and measures SVG glyph bounds.
  Anybody uses its native `wdth` and `wght` axes.
- `type-renderer.js` fits single lines and explicit multiline text to rectangles.
  Uniform scaling preserves letterforms. Solid, outline and echo treatments
  share the same renderer.
- `type-compositions.js` defines the word hierarchy and relative boxes.
- `type-grid.js` identifies the shared grid cell and supplies the expansion
  curve used by the type-led grid response.
- `type-studies.js` owns the authored timing and camera choreography.

The 15-second poster moves through GOOD THINGS, TAKE TIME., MAKE ROOM.
and FOR PLAY. The final hold includes Caveat and IBM Plex Mono annotations.
The poster uses the existing grid's reflow and mat perspective. Its SVG ink
sits beneath Living Light.

Fonts and their SIL Open Font License files are in
`public/living-assets/fonts/`, sourced from the Google Fonts repository.
The implementation supports authored rectangles and explicit line breaks.
It does not provide automatic editorial layout or a typography editor.

For deterministic capture, await `window.livingDesk.seek(t)`. It waits for
local fonts and the foliage frame before resolving.
