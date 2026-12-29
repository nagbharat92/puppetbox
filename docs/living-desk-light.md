# Living Light

Living Light is the slow, organic environmental counterpart to Tactile Snap.
Designed elements use precise motion while daylight and foliage remain
independent of the camera's motion vocabulary.

The authored setup lives in `src/living-desk/living-light.js`. Its layers share
the 3400 × 3400 stage coordinate system.

- **Ambient** adds a very light neutral fill to preserve material detail.
- **Sun** uses screen blending and a warm gradient within a softly edged,
  projected window pool.
- **Environment** multiplies cool window and foliage shadows over the scene.
  The window mullions share the sun projection and combine two blur radii. The willow video supplies
  foliage motion in stage coordinates.
- **Object shadows** separate near-contact occlusion from the softer
  directional cast. The mat uses a silhouette mask for its cast shadow.
  The light direction in stage space is approximately (0.53, 0.85), toward
  the lower right.

Future physical elements can sit beneath the environment layers and use the
same cast direction. Keep their contact shadows close to their silhouettes.
The camera transforms the whole stage, including its lighting. Call
`createDeskLight(host).seek(t)` to sample the same lighting at any time.

## First Living Assets motion source

The original `shadow_foliage_willow_breeze_v01.mp4` is stored in
`public/living-assets/environment/`. Its placement and playback live in
`src/living-desk/living-assets.js`. The 720 × 1280 H.264 source includes
stereo AAC audio. The video is multiplied over the stage at 48% opacity
with a small brightness lift to normalize its near-white background.

The eight-second source is mapped across the ten-second study at 0.8×
playback speed with pitch preservation. A single video element carries
both image and the original audio stream. The lab mutes the element by default
while retaining the source audio. A 2.5 px stage-space blur softens the
foliage layer only. Scrubbing pauses playback, and
`window.livingDesk.seek(t)` returns a promise that resolves when the
requested video frame is available. Endpoint fades are retained.
