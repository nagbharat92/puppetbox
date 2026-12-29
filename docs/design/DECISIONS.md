# Design decisions and reconciliation

## F01: Preserve authority and provenance

The three supplied files are copied verbatim using their original filenames under `docs/design/`. The root `DESIGN_BIBLE.md` remains the implemented architectural contract. README links and historical records remain valid. A nearby design pack is not an approval to execute all its proposed features.

## F02: Headerless now, compact shell later

The root bible describes current headerless labs. The supplied product bible intentionally proposes compact top navigation for production spaces. This is a future workspace refinement, not a conflict to resolve by silently adding a header now. Preserve current routes and grouped navigation, including all experiments and legacy previews. Codex may demonstrate components only inside its isolated Lab, not recompose the production spaces.

## F03: Original foundation tokens (superseded by F09 for the Lab)

`src/shared/ui/tokens.css` names the current graphite vocabulary. Text, panel, controls, radius, density and spacing follow existing Head/Character controls. Track tokens name current Director fill colors; narration/pose sharing a color reflects the current implementation, not the proposed semantic palette. The draft blue action accent and green/blue/violet/amber track proposals remain unapproved. Tokens define values only; scoped `.pb-*` component styles opt into them. No bare-element/global reset was introduced.

## F04: Reuse native DOM, no new framework (icon choice extended by F10)

Current labs are vanilla JavaScript, native controls and Canvas 2D. Small DOM factories and plain controlled objects are sufficient. No component framework, custom event bus, state store, icon library, generic schema renderer or new dependency. Button, field, section, status and transport are implemented; menus, dialogs, shell and advanced selectors are proposed. Avoid abstracting every existing helper just to reduce line count.

## F05: Share presentation, not incompatible timeline models

Audio already reuses Character `NarrationPreview`. Director's zoomed editable multi-lane timeline and Character's legacy beat sequence are not the same domain model. New geometry uses recording seconds and content pixels; a controlled view supplies ruler, waveform and playhead only. Existing production anchor resolution, snap, drag commit, validation and history remain in Director. No adapters are wired into existing labs in this pass. Future migration must retain each owner’s existing seek/transport policy before separately implementing any UX change.

## F06: Preserve Codex initialization fix

Audio imports Head styles and narration styles synchronously; its headline retains available width. Existing narration CSS declarations were moved unchanged to `src/shared/timeline/narration.css`; `src/character/narration.css` remains a synchronous CSS-import compatibility entry. Both Audio's direct import and Character's existing import continue to load it. New token declarations have no global rendering effects. Do not remove the compatibility entry during Codex work or duplicate timeline CSS in the Lab.

## F07: Backlog semantics are not foundation fixes

The draft describes audible scrubbing, 0–10 intensity and compatible protected-event skipping, while the current implementation pauses on seek, uses existing capability ranges and atomically rejects protected conflicts. These are consequential behavior/compatibility tasks. Foundation preparation does not alter them. No schema, animation engine, audio middleware, cached recordings, saved projects, authored defaults, example parameters, assets or registration changes are authorized here. All seven open UX issues remain pending reproduction/implementation in a later pass.

## F08: Original Codex handoff ownership (completed; current integration in F11)

Forge owns shared foundation APIs/styles and all existing production/experimental files. Codex owns only the new Lab files listed in its brief. Codex consumes real factories, does not fork them or extend their public API silently. Integration edits to Vite and package scripts remain Forge-owned and sequential. No Codex agent is launched by this pass.

## F09: Lab visual language v2 · 2026-12-22

Bharat explicitly authorized completing shared components and refining the Lab before production adoption. Graphite remains the editing surface. New semantic track accents are green narration, neutral transcript, blue pose, violet motion and amber accents, with darker related fills. Color supplements labelled tracks, event text, selected outlines and focus rings; it is not the only cue. Blue is reserved for interactive toggles/focus. Borders are removed from ordinary controls and panel stacks; typography, spacing and subtle surface contrast establish hierarchy. These scoped classes do not redesign production pages. Narrow Lab timelines scroll horizontally at a readable minimum width, with pinned labels, instead of compressing event text to single letters.

## F10: Accessible native controls and licensed icons

One ten-icon Lucide static subset (0.468.0) is vendored with upstream ISC license and attribution, served under `/licenses/lucide.txt`. No npm/runtime dependency. SVGs are trusted bundled sources, never user input. Icon buttons require labels and tooltips. Segmented controls use radio semantics and roving focus; menus use native button/menuitem actions, viewport-aware anchoring, dismissal and focus restoration. Sliders, toggles and numeric fields remain native inputs with scoped styling, not a custom input engine.

## F11: Complete Lab, defer production adoption

Codex's Lab and Forge handoff were reviewed. Missing shared contracts are implemented in `ui/icons.js`, `ui/segmented.js`, `ui/menu.js` and `timeline/lanes.js`. Existing control and transport factories are extended compatibly. The Lab is registered as the eighth Vite build entry and has a focused package test script. Current ownership is Forge integration across these files; original Codex-exclusive handoff is historical, not a present write restriction against the requested integration.

The representative timeline supplies five labelled fixture lanes. Geometry, ruler, waveform and playhead reuse the existing shared view. Lane components emit selection/drag phase requests; fixture code owns snapping candidates and commits. Dotted guides are transient and distinct from playheads. No second animation/timeline engine, production snapping repair, protection policy change, intensity remap, audio scrub, schema migration or real project edit. All seven functional UX issues remain deferred.


## D12: Director production adoption · 2026-12-22

Bharat approved the Lab V02 visual foundation and explicitly authorized Director V02. This supersedes F02/F07/F11's deferred-Director status only. Audio/Character and all experimental pages retain their existing layouts and routes. Director imports actual shared components, not lookalike implementations: menus, buttons/icons, fields/sections, segmented workspace navigation and controlled timeline lanes.

The project-name menu owns new/open/recent/rename/duplicate/example/backup/restore. Direction owns context copy, file/paste instruction import, current/original export and secondary catalogue/script exports. Narration's track menu opens recording/script/generation/alignment controls or Audio. Composition controls sit beneath the preview. Focused native modal dialogs replace the overlapping Project & labs panel.

## D13: Workspace and editing boundaries

Desktop: timeline upper-left, resizable/collapsible contextual properties below, fitted composition right, transport/time/aspect directly beneath it. Default 9:16; 1:1 and 16:9 preserved. The horizontal divider and lower-left grip preserve saved dimensions; narrow windows stack preview and timeline without overlap, and their divider adjusts preview height. Timeline zoom/fit is independent of composition scale. No transport seek slider: ruler, waveform and playhead are the scrubbing surfaces.

Director supplies resolved intervals and retains validation, word anchors, event timing/duration, history and persistence. Shared lanes own presentation and provisional pointer feedback only. Director's duration handles remain domain-owned. The fixed 112px lane origin now matches pinned headers at every width. Fit redraws the waveform using its new width before painting, and numeric zoom stays synchronized. Protected events use a licensed lock SVG, not a label suffix. Advanced parameters are collapsed; practical intensity exposes a slider and editable number.

## D14: Practical intensity without migration

UI 0–10 maps linearly to the existing engine 0–3: stored = display × 0.3. Zero contributes no motion; pose switching still occurs. Legacy engine intensity 1 appears as 3.333… in the UI and remains exactly 1 unless edited. Pure conversion helpers are tested, used by Director, and described by catalogue `intensityControl` metadata. Production schema V01, engine identity, imported/original/current exports, presets and resolved authored defaults retain the existing numeric interpretation. No destructive project migration or Character control redesign.

## D15: Protected revisions are planned and atomic

`planTrackReplacement` returns `{package,report}` after full candidate validation/resolution. Selected tracks replace their unprotected events; protected events remain, even when incoming instructions change the same ID. The report distinguishes applied IDs, preserved protected events and skipped protected revisions. Protected IDs cannot be overwritten by changing their track. Same-time/anchor collisions, unresolved anchors, overlapping triggered events/pose transitions and incompatible script revisions still reject the entire candidate. No mutation on failure.

The import dialog chooses new/current-revision/independent-variation explicitly. Track choices appear only for revision/variation. A review confirmation shows counts and protected skips before apply. Successful revision status reports applied/preserved/skipped results. Undo, original import retention, unrelated tracks, narration references and independent variations remain intact. `replaceTracks` retains its package-returning API with a non-enumerable compatibility report.

## D16: Reusable audible scrub

`shared/timeline/scrub-audio.js` decodes and caches the current local narration and emits short 90ms excerpts through a cancellable Web Audio source with a short gain envelope. There is at most one snippet at a time; direction changes replace it, stationary input does not repeatedly pronounce a word, release/cancel/Escape/blur/source change stops it. Throttling and generation/request tokens prevent pileup and stale async decoding. The ordinary HTMLAudioElement clock remains authoritative, pauses on seeking, and never autoplays because of scrub feedback.

Shared views emit optional scrub lifecycle callbacks for pointer and keyboard seeking; they do not create audio or storage. Director adopts the capability now, with a saved default-on Scrub sound toggle in Narration. Audio adoption is explicitly deferred. Missing scrub audio reports a recoverable error without disabling ordinary playback. Tests observe actual decoded narration with nonzero output samples in the Web Audio graph. This is technical sound-output verification, not human listening/taste approval.

## D17: Hop investigation completed; acting refinement remains open

The real example schedules a pose-hop and triggered hop together at 17.52s. The pose transition ends at 17.97s; its displacement approaches zero, then the already-running accent resumes at approximately −8.11 source-coordinate pixels. This follows the documented transition > accent > persistent priority and continuing underlying event clock. The accent ends at 18.62s and persistent state resumes. Exact/repeated seeking is deterministic and registration is unchanged; no timing or registration corruption was reproduced.

The double-hop/handoff can read unnaturally. It is retained in V02 because smoothing, resetting the accent phase, or removing the sample instruction would change approved motion semantics or existing production instructions. Subjective acting polish and any explicitly versioned motion change remain for Bharat's review. No global engine curve, registration or sample instruction was silently rewritten.

## D18: Preservation and stopping point

Director and Character defaults already set stick off. Director's new-project snapshot inherits deliberate saved Character appearance/registration/paper choices; existing projects keep their own snapshots. No forced reset of saved visible-stick choices. Director's composition dialog can deliberately toggle the stick for that project. Tests cover default-off, saved-on inheritance/reopen and an unchanged prior project.

All assets/registrations, production exchange formats, narration services/cache, authored defaults, independent storage and experimental routes remain available. The real Kokoro generation/Qwen alignment regression passes without new AI functionality. No video export, unrelated production feature, new package dependency, publication, deployment or Git operation. Work stops at Director Lab V02; Audio/Character redesign and subjective motion approval are not claimed complete.

## PF01: Production Foundation V01 supersedes top-level Character/Director (2026-12-23)

Audio / Storyboard / Production are primary. Library is contextual; Character and all historical demos remain Labs. `director.html` and its existing project, clock, performance engine and renderer remain the production owner. No independent Shot Studio, project system, playback clock or character renderer. Earlier proposals and D12–D18 remain historical except where this foundation explicitly supersedes their navigation/stopping point.

## PF02: Shots, references, instances and definitions are distinct

Film-document V2 migrates the twelve-panel animatic non-destructively. Contiguous shot cuts do not own the existence of reference artwork: independently timed frames and layered production content coexist. Library definitions are reusable; instance transforms, timing, appearance and keys are independent. Originals and pre-migration documents remain recoverable.

## PF03: Master-time keys favor preservation

Absolute-film-time curves make playback and seeking identical and preserve split boundaries. Trimmed-out keys are retained; moving a shot shifts its visual content/keys, while global narration/performance anchors stay unchanged. Invalid shifts reject. Duplication partitions the existing temporal interval; deletion explicitly redistributes it to a neighbor. These operations never extend, cut or regenerate narration.

## PF04: Reuse existing engines and manual parity

PuppetRenderer gains composition rendering using registered assemblies. Character performance remains the original pose/state/accent engine and inspector, now available contextually inside a film focus. Film/performance edits share undo snapshots. A strict matched-narration film envelope extends, rather than replaces, V01 production exchange; manual controls use the same model. Audio opens the project's selected take/time and requires explicit handoff. Film narration replacement is deliberately protected in this V01 foundation.

## PF05: Deliberately small local library

Only registered character poses, original PNG/JPG/WebP assets and image/color backgrounds are exposed. `.assets/` holds content-addressed originals with metadata; localStorage holds references and project data only. No asset deletion API, no empty future categories, no video/AI service additions. Selection overlays remain outside canvas output.

## PF06: Validation and handoff

Current Foundation acceptance replaces the historical fixed-twelve-shot editing assumptions. Test edits happen in an independent variation; original frames/narration remain unchanged. Unit/build and existing live Chrome regressions pass. Rendered 1440px/900px layouts are inspected for functionality, not subjective design approval. No videos/GIFs/artwork generation. Task preview uses 5180 to preserve the existing stale server process; normal fresh `npm run dev` uses 5178. Historical research is retained.
