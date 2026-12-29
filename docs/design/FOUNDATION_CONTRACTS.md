# Shared foundation contracts v3

## Current adoption and extensions · Director V02

Director now adopts these actual components. Audio and Character retain their previous owners and synchronous narration styles. Historical foundation-only adoption statements below describe the pre-Director baseline and are superseded by this section.

- `createWorkspaceShell({workspace,projectMenu}) → {element,destroy}` from `ui/workspace-shell.js`: compact project context, controlled segmented Audio/Character/Director routing and anchored Labs menu. It does not initialize other workspaces or change their layouts.
- `createIcon` additionally supports `lock` from the same pinned Lucide 0.468.0 licensed subset. Protected lane buttons prepend a decorative lock; their accessible names still announce protection. No “Locked” suffix.
- `createTimelineView({onSeek,onScrub?,onScrubEnd?,label?})`: pointer seeking also emits optional scrub time. Release/pointercancel/lost capture/Escape emits scrub end. Keyboard seeking emits optional scrub time; it does not create audio. Owners must avoid double-handling already-prevented keyboard events.
- `createTimelineLanes({onSeek,onScrub?,onScrubEnd?,onSelect,onDrag,label?})` forwards those callbacks and supports waveform/playhead dragging with matching cancel lifecycle. Domain state, snapping and duration edits remain caller-owned.
- `createScrubAudio({contextFactory?,fetchAudio?,onError?,snippet=.09,throttle=.035}) → {setSource,scrub,stop,setEnabled,destroy,context,active}` from `timeline/scrub-audio.js`. Source URL changes invalidate decoded/pending work. `scrub(seconds)` emits feedback without advancing the owner's audio clock; `stop()` cancels audio/pending requests and starts a fresh gesture. Source output has a short gain envelope, is clamped at recording boundaries, and never stacks. `destroy()` also closes its owned context. `context`/`active` allow technical output checks, not alternate playback control.
- Director `planTrackReplacement` returns a completely validated candidate plus out-of-band report; `replaceTracks` remains compatible. `displayIntensityToEngine`/`engineIntensityToDisplay` adapt UI 0–10 to stored 0–3; catalogue metadata describes the mapping. Neither shared view nor field factory performs this conversion.
- Director fits/redraws before waveform painting; origin stays 112px, and both ruler and waveform pointer mapping account for scrolling via actual content rects. Fit/zoom does not change narration time, anchors or preview scale.

## Historical foundation contracts


Imports (Vite/browser): `src/shared/ui/components.js`, `src/shared/timeline/view.js`. They import their own scoped CSS. Pure tests may import `timeline/geometry.js` without DOM/CSS. No package dependency added.

## DOM controls

Factories create disconnected DOM nodes. Caller mounts them. Ordinary controls install local listeners only. Menus temporarily install document/window listeners while open and expose `destroy()` for cleanup. No factory creates audio, storage or an animation clock.

- `createButton({label,onClick,pressed?,disabled?,title?}) → HTMLButtonElement`. Label is required readable text/accessibility name. Omit pressed for ordinary actions. Update normal DOM properties/ARIA when externally controlled state changes.
- `createIconButton({icon,label,...buttonOptions}) → HTMLButtonElement`. Required accessible label also supplies the native tooltip; SVG is decorative. Fixed Lucide icon keys: play, pause, restart, chevron, check, plus, minus, close, more, volume, lock. Unknown icons reject. The eleven-icon licensed subset is local, not fetched at runtime.
- `createField({label,type?,value?,options?,min?,max?,step?,disabled?,onChange?}) → {element,input}`. Supported examples: text, number, range, checkbox, select. Select options: strings or `[value,label]`. `onChange(value,event)` yields number/boolean/string, ignores nonfinite numeric edits. Input/change event choice follows native control. Wrapping label and accessible name are provided. Domain validation is caller-owned.
- `createSection({label,open?}) → {element,body}`. Native details/summary. Append content to body. No saved accordion state.
- `createStatus({text?,error?}) → {element,update({text,error})}`. Native role=status, textContent only.
- `createTransport({onToggle,onRestart,onSeek,formatTime}) → {element,update}`. Supply formatter (e.g. shared `formatTime`); `update({time,duration,paused,ready})` syncs presentation. `onSeek(number)` comes from native range input. Ready=false disables actions. Play/pause and restart use the same shared icon buttons; accessible names and tooltips track state. Repeated clock updates do not rebuild unchanged SVGs. Owner decides pause/play, range clamping, async failures and restart behavior. No implicit autoplay or audio.

Add `.pb-ui` to a scoped parent for foundation typography. Native number/select/text fields have filled graphite styling; range uses a compact track/thumb and checkbox uses a compact switch visual while retaining native checkbox semantics/keyboard behavior. New semantic token values are adopted only by shared Lab components, not production workspaces. No production values/DOM are migrated.

## Geometry and coordinate contract

- `createTimeScale({pixelsPerSecond,origin=0})`: immutable `{pixelsPerSecond,origin,timeToX,xToTime}`. Positive finite scale, finite pixel origin. Seconds and pixel coordinates are not rounded.
- `pointerTime(clientX,{left,scrollLeft=0},scale,duration)`: viewport pointer → content pixel → clamped recording seconds. Pass the scrolling viewport rect and its scrollLeft when mapping a scrolled timeline. Never apply scroll twice.
- `clampTime(time,duration)`: safe bounded recording seconds, zero for unavailable/invalid duration.
- `rulerTicks(duration,scale,minSpacing=60)`: `{time,x}[]`, 1/2/5/10 spacing. Nonnegative finite duration. This is new presentation policy, not a change to Director's existing ticks.
- `formatTime(time,precision=2)`: rounded display only, precision 0–3, handles minute rollover. Never feed formatted time back into anchors/audio.

Existing mappings remain valid: Director uses origin=112, pixelsPerSecond=editing.zoom; Audio's fitted narration track uses origin=0, pixelsPerSecond=trackWidth/duration. Director's existing responsive header mismatch is not repaired here. Character legacy sequences remain beats, not production events. No migration is required because production code does not adopt the new geometry yet.

## Controlled timeline view

`createTimelineView({onSeek,label?}) → {element,update,updateTime}`.

`update({time,duration,scale,peaks=[],ready=false})` updates geometry, ticks and existing normalized mono-magnitude waveform. Mount first so Canvas CSS dimensions are measurable. Use a zero-origin fit scale for the simple full-width view. Content extent/scroll container/track headers belong to the caller; the factory isn't an editable five-lane Director replacement. Call update on source, scale, duration or dimensions change, not on every animation frame. `updateTime(time)` moves only the playhead and current-time accessibility attributes.

Pointer drag and local Left/Right (50 ms, Shift 500 ms), Home/End emit seek requests; they never mutate audio. No Space handling, snap, event editing, scrub sound or resume policy. Disabled view emits no seek. Caller handles ResizeObserver/window resize and cleanup. Waveform peaks are consumed, never generated/decoded here. Caller owns empty/loading/error text and ready state.

## Production invariants and future adapters

Audio clock remains `HTMLAudioElement.currentTime`; no second clock or audio service. Keep existing NarrationPreview pause-on-seek and Director save/seek policies unchanged until a separately authorized behavior task. Raw alignment, exact word tokens, stable event IDs, schema, priority and history are domain-owned and untouched. A future adapter must be display-only first, with focused regressions before replacement. Snap/protection/intensity changes are not component work.

Compatibility stylesheet path `src/character/narration.css` remains available synchronously. No deferred style loading, duplicated narration selectors or removal of Audio headline sizing.

## Segmented controls and anchored menus

- `createSegmentedControl({label,options,value,onChange}) → {element,update(value)}` from `ui/segmented.js`. Options are strings or `{value,label,disabled?}`. Radio group semantics, one roving tab stop, Left/Right/Up/Down with wrap and Home/End; disabled choices are skipped. Pointer/Space selection emits the value. Caller updates controlled state explicitly; this is not a workspace router.
- `createMenu({label,items,trigger?,contextTarget?}) → {element,open(point?),close(restoreFocus=true),destroy()}` from `ui/menu.js`. Items: `{label,onSelect,disabled?,danger?}` or `{separator:true}`. Optional trigger is a native shared button. Default trigger includes a chevron. Menu opens anchored to trigger or explicit `{x,y}` viewport coordinates; `contextTarget` supplies right-click positioning. Context item selection belongs to caller, not menu.
- Open menus use menu/menuitem semantics, `aria-expanded/controls/haspopup`, initial enabled-item focus, Up/Down/Home/End and first-letter navigation. Enter/Space activate native buttons. Escape restores trigger/prior focus; Tab closes and resumes focus navigation; outside pointer closes without stealing focus. Resize or external scroll dismisses rather than leaving detached menus. Menu scrolling itself remains possible. Disabled actions are skipped. Viewport clamping, bounded width/height and scrolling avoid clipping. Always call destroy on owner teardown. Action callbacks own application errors/confirmation/data mutation.

## Controlled lane presentation

`createTimelineLanes({onSeek,onSelect,onDrag,label?}) → {element,update,updateTime,updateSelection,previewEvent,updateSnapGuide}` from `timeline/lanes.js`.

`update({lanes,scale,duration,time=0,peaks=[],selectedId=null,ready=true})` accepts resolved display intervals only:

- Lane: `{id,label,items:[]}`; semantic IDs narration, transcript, pose, state, accent.
- Item: `{id,label,start,end,protected?}`. Stable unique IDs, finite recording seconds and valid resolved intervals are caller-owned. This is not a schema validator.
- Use `origin=112` for the labelled lane header. The existing shared view supplies ruler, waveform and playhead; waveform local coordinates subtract the scale origin. Caller owns extent/fit/zoom/scroll and resize. The Lab uses a 760px minimum content width inside horizontal scroll for readable narrow layouts; this is Lab policy, not a component requirement. Track labels pin to the nearest scrolling viewport.
- `updateTime(time)` moves playhead/accessibility only, without rerendering lanes or waveform.
- `updateSelection(id)` changes accessible pressed states/selection outlines. `onSelect(id)` comes from native event buttons; labels/type/protection accessibility names and lock icons complement semantic colors.
- `onDrag({phase,id,time})` emits move/commit/cancel requests. No event times or project state are committed by the component. Primary-pointer drag requests are clamped to the displayed duration; protected items can be selected but not dragged. Escape, pointercancel and lost capture cancel. No resize/anchor/duration/history engine.
- Caller computes snap candidates and invokes `previewEvent(id,time)` and `updateSnapGuide(time|null)`. Guide is dotted amber, distinct from solid playhead, and automatically cleared on release/cancel/update. On commit, owner validates/applies and calls update; on cancel no data mutation. Do not rebuild lane DOM on every pointermove.

The Lab implements only an in-memory fixture adapter: nearest displayed word-start snapping, transient feedback and fixture commits. These are demonstrations, not production snapping/protection fixes. No event resolution, animation schedule, audio snippets, schema migration, localStorage or new playback service. Real Director integration must retain its domain resolver, word anchors, validation, locked-event policy and undo/history.

## Production Foundation V01 contracts (current)

- `createWorkspaceShell({workspace,projectMenu,onWorkspace?})`: Audio/Storyboard/Production routing; callback retains project context when supplied. Character authoring and legacy Director/performance remain Labs. Existing independent lab internals are not unified.
- `director/film.js`: migrateFilm, resolvedShots/resolvedFrames, validateFilm, atomic changeFilm, split/delete/move operations, instance creation/replacement, sampleLayer/setKey and matched film exchange. Version-2 storyboard document separates cuts, reference frames, composition instances and project asset definitions.
- `director/foundation-editor.js`: contextual UI adapter over the existing project, shared timeline lanes, master audio and renderer; no independent store/clock. Full-film/shot focus share state. Existing performance inspector/commit methods are reused.
- `PuppetRenderer.renderComposition(instances,view)`: same renderer/assembly cache/registration/shadows; stable 9:16/1:1/16:9 authored coordinate sizes. Returns hit geometry for DOM-only selection overlays.
- `audio/project.js`: selected-project context over existing storage and NarrationPreview, explicit validated recording handoff, selected-record master-time preservation on navigation. Assembled-film audio replacement is protected in V01.
- `scripts/asset-api.js`: project-local `.assets/` originals and atomic metadata/backups; same-origin raw image imports with content hashes, signature/size checks, catalog/files/rename endpoints, no delete endpoint. Both dev and preview mount the plugin.
- Film structural schema is `public/production/film-schema-v01.json`; runtime validates semantic references, locks, exact identities and temporal constraints. Keys use master-film seconds and outgoing interpolation; out-of-shot data is retained.

These current contracts supersede the earlier fixed workspace navigation and deferred production adoption statements; the historical component/domain separation and existing protected-event/engine contracts remain intact.
