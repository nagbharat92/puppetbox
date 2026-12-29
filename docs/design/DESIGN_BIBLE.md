# Puppet Box — Product & Design Bible

> Current production architecture: **Production Foundation V01**, documented in the current section below. Earlier milestone descriptions are retained as history.
Version 0.1 · 2026-12-22 · Draft for Bharat's review

This is the design-intent companion to Puppet Box's existing repository documentation, **not a replacement for the existing root DESIGN_BIBLE.md**. Integrate it under `docs/design/` after reviewing the repository. The current code and approved project documentation remain authoritative for implementation details. Decisions explicitly described as proposals below need review. See WORKSPACE_BLUEPRINTS.md for screen-specific guidance and UX_REFINEMENT_V01.md for the current pass.

## 1. Product intent

Puppet Box is a reusable production tool for original, entertaining, character-led videos. The aim is to make a real video, learn from it, and incrementally improve the tool: 20% of the effort for 80% of the practical outcome. It should also support reusable cutout characters for games and dialogue systems eventually, without making those use cases requirements of this pass.

- **Creative reasoning belongs upstream.** Dot, ChatGPT or another capable reasoning agent can research, script and direct. Puppet Box consumes explicit, versioned production instructions, resolves their references to assets and performs them deterministically. Keep local speech services reusable across projects. Do not introduce an LLM for decisions the production engine can execute from data.
- **Manual authorship is first class.** AI drafts are editable, inspectable and replaceable. A user must be able to correct timing, change a pose, adjust motion and protect decisions without learning the underlying schema.
- **Performance over literal lip-sync.** The current production direction is expressive photographic cutouts, deliberate posing and motion, narration and captions. Prior head/lip experiments are valuable independent demos, not mandatory components of production.
- **Reusable with taste.** Warm colorful 1990s-inspired wardrobe, simplified silhouettes, expressive photographs, tactile paper-cutout treatment and intentional restrained motion. Artistic style belongs to content; the editor remains neutral. Avoid generic visual noise, needless effects and AI-generated-code-per-video as a default.
- **Make use of existing capabilities.** Preserve assets, projects, registrations, voice takes, schemas, examples, tests, and experimental labs. Refactor the experience, not the creative engine merely for its own sake.

## 2. Experience principles

1. **Content first.** The video, character, script or timeline is the primary work surface. UI chrome should recede.
2. **One clear workflow per space.** Audio prepares narration; Character authors the visual performance vocabulary; Director assembles and refines the video. Do not duplicate full workflows between spaces. Preserve legacy previews as secondary destinations.
3. **Progressive disclosure.** Show what is needed for the current task, then contextual details, then advanced technical options. Rare actions live in appropriate menus. Never remove needed functionality just to make a screenshot simpler.
4. **Direct manipulation where feasible.** Select, drag, scrub and preview with immediate feedback. Editing a selected item exposes its meaningful controls, not every system parameter.
5. **Consistency over novelty.** Similar tasks use the same interaction and actual shared components across workspaces. Build one reusable timeline foundation rather than three similar-looking copies.
6. **Quiet precision.** Use restrained graphite surfaces, readable typography, clear focus, enough whitespace and coherent spacing. Borrow principles of clarity, restraint and direct manipulation from excellent professional creative software; do not reproduce a proprietary interface.
7. **Safe, reversible work.** Preserve originals, existing projects, authored defaults and protected choices. Distinguish preview edits from committed defaults. Explicitly confirm destructive actions. Undo and clear feedback are preferred to repetitive confirmations.
8. **Design for return visits.** A person arriving after weeks away should know what to do without reading a manual.

## 3. Information architecture

The main application has three production spaces: **Audio · Character · Director**. Use a minimal, shared top navigation strip for this particular application, with a centered space switcher, compact context-specific actions, and a Labs dropdown. This is an intentional refinement of the earlier headerless approach: use only the small toolbar needed to unify the three spaces, not a title block or second header.

- Audio: script, voice, recordings/takes, transcription, word timing, audition and handoff.
- Character: pose library, character appearance, motion presets/transitions, stage/registration and reusable authored defaults.
- Director: timeline-based project assembly, narration, words, poses, sustained motion, accents, preview, and structured directions exchange.
- Labs dropdown: preserve Speech, Head, Talking Head, Facial Performance and legacy Character previews, using their existing routes and workflows. They are experiments, not parallel production tools.
- Project management belongs to a compact project-name menu in Director (new, open/recent, rename, duplicate, load example, backup/restore as applicable). A subtle save indicator is sufficient.
- Structured production exchange is a contextual Direction menu, not an always-open engineering panel. Common actions first: copy project context, import instructions, export instructions. Individual schema/catalogue/script exports remain discoverable as advanced actions.
- Audio, Character and Director share the shell, typography, icons, controls, and interaction primitives. Context actions can differ. No unnecessary marketing text, duplicate titles, oversized headers, gratuitous numbering or filler badges.

## 4. Visual foundations

Graphite neutrals, restrained borders, subtle elevation on floating surfaces, a small consistent icon family, readable labels and a clear accent for selection. Prefer icons for familiar playback and editor controls; use text for ambiguous operations, menus and consequential actions. Provide accessible names and succinct tooltips for icon-only controls. Keep data readable at common desktop sizes; support smaller viewports without invisible essential actions or accidental overlays.

**Proposed starting tokens — illustrative, not yet approved as exact values.** Calibrate against actual rendered content before locking CSS tokens.

| Role | Example |
| --- | --- |
| Canvas | #1C1C1E |
| Panel | #252527 |
| Controls | #323234 |
| Border/divider | #48484A |
| Primary text | #E8E8ED |
| Action accent | #3478D4 |
| Audio track | muted green, #679B86 |
| Transcript track | neutral gray |
| Pose track | muted blue, #638DBF |
| Persistent motion | muted violet, #9B86BC |
| Triggered motion | muted amber, #C3A06B |
| Error | muted red, #D47B76 |

Track color communicates type, not selection alone. Selection uses a clear stroke/state and active focus is visibly distinguishable; avoid using color as the only cue. Text contrast, hit targets and spacing must be evaluated in running layouts. Use a common type hierarchy, control height/radius system, density and spacing rhythm. Do not hard-code independent variants in each lab.

## 5. Shared component and interaction grammar

Build/use real shared UI components or equivalent reusable primitives compatible with the existing repository. Design in the product's actual context; a compact component review page is a useful proposal, not a requirement to build a new large subsystem.

- Shell/navigation, menus, separators and split panes.
- Icon/text buttons, segmented controls, select menus, labelled numeric controls, sliders, toggles, preset cards, compact accordion sections.
- Contextual properties groups, dialogs, empty/loading/error states, inline confirmations and subtle status feedback.
- Timeline foundation: common scale and coordinate mapping, time ruler, playhead, waveform rendering and audio transport, time display, zoom/fit, drag/snapping feedback, track header layout and selection patterns. Audio and Director use these same primitives. Domain-specific rows retain their own data; don't force incompatible behaviors into one abstraction.
- Playback: Space toggles play/pause when focus isn't in text or awaiting another control. Scrubbing gives audible feedback where narration exists; a paused state stays paused after scrub, and a playing state follows explicit transport behavior. Prevent overlapping snippets and stop sound on stationary/released scrub unless playback intentionally continues. Precise details live in UX_REFINEMENT_V01.md.
- Dragging: show proposed snapped time using a contrasting dotted vertical guide distinct from the playhead while dragging; remove on release/cancel. Provide meaningful selection and concise feedback on invalid moves. Context menus expose useful local actions without permanently cluttering tracks.
- Editable values: human language and practical scales first. Advanced engine values are folded away. Intensity should expose 0–10 consistently after safe migration/adapter review, with zero meaning no motion contribution.
- Keyboard: consistent shortcuts, undo/redo, Escape dismisses transient menus/dialogs or cancels an active drag appropriately, text inputs retain ordinary editing shortcuts, visible keyboard focus. Preserve functional existing keyboard conventions; any new shortcut must be discoverable.
- Presets: offer usable choices before technical tuning. Selecting presets should visibly affect the preview. Save authored defaults explicitly; do not silently overwrite existing projects or character settings.

## 6. State, scope and compatibility

- Separate project-scoped data from shared libraries and future defaults. New projects inherit the current approved defaults; existing saved projects retain their resolved parameters, asset identities and authored appearance until an explicit compatible update.
- Preserve stable pose IDs, time/word anchors, source audio identity and timestamps, motion semantics, and production schema unless a deliberately versioned contract change is required.
- A protected event remains unchanged during relevant compatible AI revisions; unprotected changes should not be discarded merely because a protected item was skipped. Real unresolved conflicts must be made clear; never leave a damaged or half-validated project.
- Prioritize loading existing examples and actual saved projects, live audio, asset registration and manual editing. Avoid AI service or video export changes as incidental UI work.
- Document proposals separately from approved decisions. Keep implementation-specific component inventory with the code; record significant decisions and rejected alternatives in a design decision log.

## 7. Definition of a well-designed build

Before calling a workspace complete, inspect actual running screens at representative desktop and narrower viewport sizes and check:
- First run, existing project/recording, loading, empty, failure and selected-item states.
- Layout settles cleanly after initialization; content never reflows into the wrong pane or obscures controls.
- Global navigation and contextual actions are logically placed and consistent across spaces.
- No accidental clipping, permanent obstruction of the preview, overlapping menus/buttons or redundant copy.
- Playback, timeline/word selection, snapping, audible scrubbing, undo/redo and existing keyboard affordances work.
- Existing data opens correctly; protected content survives valid revisions; saved defaults and project settings behave correctly.
- All production features, legacy labs and shared local audio functionality still work; existing automated tests retained and extended around changed behavior.
- A person can prepare narration, author a character and assemble a simple video without a technical manual. Review performance craft separately from successful loading/engineering.

Implementation agents should propose any departures with the reason and acceptance criteria. Do not interpret this design bible as permission to implement deferred product scope.

## Current approved architecture: Production Foundation V01

The implementation now uses Audio / Storyboard / Production, with contextual Library and specialized Character/legacy tools under Labs. This supersedes the earlier top-level Character/Director proposal while retaining this document's history and visual principles. The root DESIGN_BIBLE.md's Production Foundation V01 section is the current model/migration/animation/validation contract. Shots, storyboard references, reusable definitions and independent instances are distinct. Manual and structured-agent editing share the same data and undo/import validation. Preview remains prominent, controls contextual, transport below, graphite UI restrained. Scope stops at basic layered/manual/keyframe production and complete-film review, not film polish or export.

## Shared workspace interface principles

Puppet Box uses one shared visual language. Living Desk provides a reference for inset surfaces, restrained spacing, warm interaction accents and compact controls. Shared tokens and components live in `src/shared/ui/`.

Before creating a workspace, inspect the shared design system and approved interfaces. Reuse existing components first. Give content precedence over controls and use progressive disclosure for secondary actions. Prefer direct manipulation to numerical inputs. Use recognizable icons with accessible labels and tooltips. Avoid unnecessary labels, borders, containers and nested panels. Keep panels compact, inset and collapsible. Technical implementation details belong in contextual controls where they are needed.
