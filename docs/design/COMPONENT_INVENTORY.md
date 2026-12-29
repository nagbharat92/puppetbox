# Component inventory

Status legend: **existing** = currently used by workspaces; **shared** = implemented foundation (production adoption only where explicitly noted); **proposed** = not built. Existing components are often inline native markup/helpers, not standalone modules.

## Current implementation and duplication

| Area | Status and source | Reuse / boundary |
| --- | --- | --- |
| Production/experimental navigation | existing `src/demo-navigation.js`, `.css`, page HTML | Already shared except Audio's static links; no navigation redesign now. |
| Graphite controls and layout | existing `src/style.css`, `src/head/style.css` | Global experimental styles; don't edit to restyle production. |
| Audio shell/hero/transport | existing `audio.html`, `src/audio/lab.js`, `style.css` | Own initialization, transcript strip and transport synchronization. Preserve Codex fix. |
| Character authoring inspector | existing `src/character/lab.js`, `style.css` | Inline `section`, `field`, `button`, pose grids, presets, technical tools. Styles inherit Facial → Talking → Head → Speech. |
| Director inspector/properties | existing `src/director/lab.js`, `style.css`, `director.html` | Inline `field`, native details/buttons, pose picker, resize grips. Separate Director palette and layout. |
| Narration/captions inspector | existing `src/character/narration.js` | Reused by Audio and Character already; not a second audio service. |
| Narration timeline | existing `NarrationPreview.setupTimeline/drawTimeline/update` | Waveform, word intervals, playhead, keyboard/pointer seeking. Shared by Audio and Character. |
| Director timeline | existing `renderTimeline/dragEvent/timelineX/frame` in `src/director/lab.js` | Ruler, waveform, word/event rows, playhead; editing and commits stay domain-owned. |
| Character legacy sequence | existing `src/character/lab.js`, `engine.js` | Native range and editable beats; not a multi-track timeline. Preserve independently. |
| Timing helpers | existing `src/timing.js`, `src/character/narration-timing.js`, Director local `fmt` | Display formatting duplicates; precision differs. `displayWords`, word/caption intervals and waveform analysis already shared. No replacement now. |
| Playback | existing `NarrationPreview`, Director audio, Character sequence clock | UI repeats play/restart/seek/time; clocks and pause policies must not be unified into a new service. |
| Selection, loading/error feedback | existing local classes, status functions, disabled controls | Similar presentation, different state owners. |

Duplicated presentation: button/control styles, section construction, labels, status text, pose-grid selection, transport formatting, waveform painting and playhead coordinates. Repeated domain-specific behavior is not automatically duplication worth extracting. Director persistent/triggered/pose events must not be converted into narration word intervals.

## Implemented shared foundation

| Component | Files / export | Adoption |
| --- | --- | --- |
| Design tokens | `src/shared/ui/tokens.css` | Graphite, blue interaction focus and five semantic track roles; Lab adoption only, no production restyling. |
| Button | `ui/components.js`: `createButton` | Native text/toggle button, disabled/focus state; Lab-ready, production migration pending. |
| Labelled field | `createField` | Text/number/range/checkbox/select; native semantics and explicit callback. |
| Accordion section | `createSection` | Native details/summary, content body; no persistence. |
| Status | `createStatus` | Live status, updateable error state; no service calls. |
| Transport | `createTransport` | Shared icon play/pause/restart, compact range/time; no audio or global shortcuts. |
| Timeline geometry | `timeline/geometry.js` | Scale/inverse, pointer coordinate conversion, clamp, ticks, rollover-safe format. Pure, Node-testable. |
| Timeline view | `timeline/view.js`, `view.css`: `createTimelineView` | Controlled ruler, normalized-magnitude waveform and playhead, local seek input. No editable lanes/snapping. |
| Narration style compatibility | `timeline/narration.css`; `src/character/narration.css` | **Used in production** by unchanged Audio/Character imports. All old declarations retained. |

## Completed Lab integration · 2026-12-22

| Component | Files / export | Adoption |
| --- | --- | --- |
| Icon button / library | `ui/components.js`: `createIconButton`; `ui/icons.js`, `ui/icons/` | Accessible native buttons; ten licensed Lucide SVGs, no runtime dependency. |
| Segmented choice | `ui/segmented.js`: `createSegmentedControl` | Radio semantics, keyboard navigation, controlled state. |
| Action/context menus | `ui/menu.js`: `createMenu` | Anchoring, viewport bounds, dismissal, focus, disabled actions and cleanup. |
| Compact fields | `createField`, `ui/components.css` | Custom-styled native sliders, checkbox toggles and numeric/select/text inputs. |
| Five-track lanes | `timeline/lanes.js`, `lanes.css`: `createTimelineLanes` | Resolved fixture intervals, semantic fills, labelled headers, event selection, transient controlled drag/guide feedback. Reuses view/geometry. |
| Interactive Design System Lab | `design-system.html`, `src/design-lab/**` | Actual shared imports; five-track Director fixture, no production model/service. Eighth build entry. |
| Lab acceptance | `tests/design-system-browser.mjs` | Icons, segmented keyboard, menu focus/dismissal, controls, lanes, drag/snap/cancel, transport, desktop/narrow. |

## Proposed, not implemented

Production compact shell/Labs navigation, workspace composition/adapters, dialogs/import summary, preset/pose-card extraction, production split pane, production fit/zoom integration and all functional UX backlog. Shared lane presentation does not repair Director's snapping or modify protected-event policies. Codex's original brief is a historical handoff; Forge has completed the requested integration. Production adoption remains a separate authorized task.


## Director V02 production adoption · 2026-12-22

This current table supersedes earlier pending-Director rows; their foundation/Lab history is retained.

| Component | Production adoption |
| --- | --- |
| `ui/workspace-shell.js`, segmented navigation and menus | Director project-name context, workspace switching and Labs; other workspaces unchanged. |
| Shared buttons/icons/fields/sections | Director actions, compact inspector, practical slider+numeric intensity, collapsed advanced parameters. Lock added to pinned icon subset. |
| `timeline/lanes.js` / `view.js` / geometry | Director resolved five-track adapter, semantic colors, waveform/ruler/playhead, transient snap guide. Existing model/anchors/history/duration handles remain Director-owned. |
| `timeline/scrub-audio.js` | Reusable cancellable decoded-audio feedback adopted by Director only. Audio adoption deferred. |
| Native focused dialogs | Director project, narration, direction import/review and composition. Existing actions/controls retained. No permanent third pane. |
| Planned protected revision + intensity adapter | `director/model.js`: atomic selected-track replacement/report, backwards-compatible UI intensity mapping. |
| Validation | Existing Director browser/audio suites adapted to current IA; new `director-v02-browser.mjs`, scrub audio unit coverage, expanded domain tests. |

## Production Foundation V01 current adoption

The previous proposed/pending navigation statements are superseded. Shared shell, menu/segmented controls, fields, icons, lanes and scrub audio are reused by the film editor. Library has a static licensed library icon with tooltip/accessibility label. `film.js` owns temporal/model validation; `foundation-editor.js` supplies contextual UI; existing `PuppetRenderer.renderComposition` owns layered drawing; Audio's project bridge reuses existing storage/NarrationPreview. No new framework, dependency, AI service, project store or playback engine. Character and experimental labs retain their existing authoring/rendering implementations.
