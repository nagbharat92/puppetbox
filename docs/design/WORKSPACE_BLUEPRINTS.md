# Puppet Box — Workspace Blueprints

> Current production architecture: **Production Foundation V01**, documented in the current section below. Earlier milestone descriptions are retained as history.
Version 0.1 · 2026-12-22 · Draft for review

Companion to DESIGN_BIBLE.md. These are layout and interaction blueprints, not pixel-perfect mockups or authorization to rebuild working subsystems. Screen geometry, exact controls and component naming can be refined with rendered prototypes; the overall organization reflects the agreed direction.

## A. Shared shell

```text
┌──────────────────────────────────────────────────────────────────┐
│ Context / project          Audio | Character | Director     Labs ▾ │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│                       Workspace content                          │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

One compact shared toolbar, centered primary workspace navigation, context-specific actions. Menus dismiss outside/on Escape, stay anchored, fit within the viewport and do not cover their own triggers. No large Project & labs flyout. Active workspace clear. Preserve direct routes and experimental pages. Actual control placement should be checked with long project names and narrow windows.

## B. Director — assemble and direct a production

**Main job:** turn aligned narration, a pose vocabulary and motion into a coherent, editable performance. Project controls, direction import/export, and composition settings support the task, but shouldn't dominate the interface.

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Project ▾  saved           Audio | Character | Director    Labs ▾  │
├──────────────────────────────────────┬──────────────────────────────┤
│ Direction ▾       Fit / zoom         │                              │
│ Time ruler       |                   │      Fitted vertical         │
│ Audio       waveform                 │      composition             │
│ Transcript  word timings             │      preview                 │
│ Pose        [pose       ][pose    ]   │                              │
│ Motion      [sustained state      ]   │                              │
│ Accents             [event]          │                              │
├──────────────────────────────────────┤                              │
│ Contextual properties                │                              │
│ Selected item / relevant controls   ├──────────────────────────────┤
│ Advanced (collapsed)                 │ Playback / time / aspect     │
└──────────────────────────────────────┴──────────────────────────────┘
```

- Resizable horizontal split; right preview fits entire composition; 9:16 default, also 1:1 and 16:9. Resizable/collapsible lower-left contextual properties. Avoid a permanent third column reducing composition area. Keep timeline track headers fixed relative to horizontally scrolling content.
- There are five synchronized tracks: narration, word-aligned transcript, pose, persistent motion, triggered motion. Use shared timeline primitives and semantic track colors. Existing track semantics remain unchanged; do not replace the persistent/triggered/transition engine.
- Selecting a timeline item updates properties with the human-readable type and associated controls: pose, anchor/offset, duration where applicable, motion/preset, practical intensity, protection, actions. Empty selection shows an unobtrusive useful state. Existing drag/edit/duplicate/delete/undo/redo operations remain available. Show protected status visibly on events.
- Scrub on ruler/playhead, with immediate visual and short audio feedback. Drag events with visible provisional snapping guide. Keep current time and timeline/preview synchronized. Fit/zoom controls operate independently of preview scale.
- Playback controls directly beneath preview: play/pause, time, restart and available stepping/loop/speed controls grouped coherently; aspect ratio belongs here or immediately adjacent. Preview expansion is desirable if it does not complicate the pass.
- Narration track menu: choose/change narration, open appropriate take in Audio, remove if supported and safe. Replacing narration should preserve existing stable word-anchor remapping and report incompatibilities.
- Project menu: existing new/open/recent/rename/duplicate/example/backup/restore operations; no permanent panel.
- Direction menu: Copy project context (actual catalogue, schema, approved indexed script/anchors, current performance and relevant defaults); Import instructions; Export instructions (original/current where supported); advanced separate exports. No new inference dependency.
- Import flow: file or paste; validation summary before apply; choose current project/revision, variation or new project as supported by existing contract. Reveal track choices only when replacing selected tracks. Explain protected event skips and genuine conflicts, and offer clear cancel/apply. Preserve original imported instructions and current editable representation. Do not invent an incompatible exchange format.
- Appearance/composition controls contextual to preview or selected scene, not permanently scattered among project settings.
- Captions remain simple during this pass. Typography treatment and more sophisticated scene/world authoring are deferred.

## C. Audio — prepare and audition narration

**Main job:** make the right recording of a script and produce trustworthy word-level alignment for Director.

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Audio context             Audio | Character | Director     Labs ▾  │
├─────────────────┬─────────────────────────────┬─────────────────────┤
│ Recordings      │ Script                      │ Voice / delivery    │
│ / takes         │                             │                     │
│ Take A          │ Editable source text        │ Voice + preview     │
│ Take B          │ Aligned words highlighted   │ Supported settings  │
│ Import audio    │ during audition             │ Generate take       │
│                 │                             │ Advanced ▸          │
├─────────────────┴─────────────────────────────┴─────────────────────┤
│ Shared waveform, ruler and playhead             Playback / time     │
└─────────────────────────────────────────────────────────────────────┘
```

- Script-centered workflow: one script may have multiple takes. Nondestructive generation preserves existing audio, transcript/alignment, requests/results and metadata. Determine how to associate existing recordings and scripts using actual current storage; don't fabricate migration mappings.
- Recordings library: choose/import, audition, rename where supported, compare takes quickly; indicate which take is selected and its readiness. Existing saved auditions remain discoverable.
- Central editable script with word-timed highlighting and click-to-seek for aligned takes. Distinguish draft script edits from the approved text and saved recording; changing draft text must not quietly relabel the old audio as matching.
- Right controls: voice selector, voice preview, delivery instruction if model supports it, pace/speed only where supported, primary Generate take. Qwen3-TTS stays default, Kokoro available as lightweight alternative, with existing Izwi local bridge and model contracts. Transcribe imported recordings and align generated/approved speech using existing processing. Fold technical model settings and diagnostics into Advanced.
- Meaningful progress, elapsed time where useful, clear failure and recovery (including local service unavailable), existing take audition remains usable while service is unavailable. Generate/save must make how to listen immediately obvious; no automatic regeneration.
- Shared timeline foundation at bottom: waveform, ruler, playhead, word seeking/highlighting, time, play/pause, restart, zoom/fit and audible scrubbing. Reuse same functional primitives and visual treatment as Director, not a parallel custom implementation.
- Explicit **Use in Director** (or equivalent clearly worded action) to select the intended take for the intended project. Do not automatically swap narration in an existing project on generation, selection or edit. Keep existing audio/analysis export accessible but secondary.
- Caption design, pose direction and composition settings belong to Director, not Audio.
- **Regression guard:** Codex fixed a post-initialization layout shift caused by missing NarrationPreview styles plus excessive headline wrapping. The redesigned shared timeline must keep cold-load, refresh, navigation and saved-recording initialization stable. See UX_REFINEMENT_V01.md.

## D. Character — author reusable performance vocabulary

**Main job:** make and inspect character assets, style, movement and stage defaults independently of any story. The current character appearance and assets should be preserved.

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Character context          Audio | Character | Director    Labs ▾  │
├─────────────────────────────────────────────┬───────────────────────┤
│                                             │ Poses | Style |       │
│                                             │ Motion | Stage        │
│           Large character viewport          │                       │
│                                             │ Contextual controls   │
│                                             │ Presets first          │
│                                             │ Advanced ▸             │
│                                             │ Save defaults / reset │
└─────────────────────────────────────────────┴───────────────────────┘
```

One large viewport, persistent contextual right inspector, no always-present audio/project timeline. Four clear working categories:
- **Poses:** actual asset thumbnails grouped semantically (reaction, explanation, action, etc. as useful with real pose catalogue); select a pose to inspect full-size. Registration and advanced per-asset controls remain accessible. Preserve all existing pose IDs/assets, not just current favorites.
- **Style:** cutout treatment; appearance presets such as Cutout, Sticker and Puppet (proposed preset labels; map to actual current appearance settings). Paper texture, outline/white border, shadows, cutout scale, stick option. Stick off for new/default performance; preserve deliberate saved stick choices and availability of historical demo appearance. Presets and easy actions first; detailed tuning folded.
- **Motion:** existing state/accents/transitions, preview and tune behavior with practical controls. Visual examples or hover/loop preview when feasible; compare a transition using two poses as an optional scoped interaction. Ensure previews use the same runtime math as Director; persistent state, triggered motion and transitions retain existing priorities and semantics. Avoid building an independent animation engine.
- **Stage:** background/treatment, character positioning, canvas fitting, registration/origins and precise parameters as appropriate. Preserve foot-center and crotch registration, existing source-pixel coordinates and saved corrections. Direct positioning on viewport when feasible. Technical registration/copy attributes remain accessible, collapsed or in dedicated editing mode.

Preview tuning should not mutate existing projects. Save authored defaults deliberately; new projects inherit approved defaults while existing projects remain stable. Clear reset actions must be scoped to the correct layer and not erase registration or the library inadvertently.

Existing legacy sequence/narration previews remain available via Labs/legacy previews, not removed or silently merged. Speech, Head, Talking Head and Facial Performance retain their unique experiments and routes. Apply common shell/tokens where safe but do not give them intrusive production features.

## E. Acceptance journey

Use the existing sample project and supported recordings, not new content requirements:
1. Open Audio. Select an audition, scrub/listen, see aligned words, generate/save another take if Izwi is available, explicitly hand off the intended take.
2. Open Character. Inspect poses, try an appearance/motion preset, preview a transition and verify a deliberate default save (or a harmless preview-only change).
3. Open Director. Load existing/sample project. Play the scene, scrub with audible feedback, select pose/event, edit timing and intensity, verify snap guide and protection.
4. Import a compatible revision with protected and unprotected events and verify the intended unprotected changes, preserved event and clear outcome. Undo/redo and reopen.
5. Navigate back and forth, then inspect narrow layout, loading/empty/error states and legacy labs.

End state: the three spaces feel like one product with recognizable component behavior. No requirements for new content generation, advanced typography, multi-character scenes, 3D, local directing models or video-file export in this refinement.

## Production Foundation V01 implemented blueprint (supersedes earlier primary navigation)

Compact project context + Library icon | Audio / Storyboard / Production | Labs.

**Storyboard:** left timeline with separate Shots, Storyboard references, Narration and Transcript; contextual lower-left shot/frame properties; right fitted preview and unchanged transport beneath. Visual actions/context menus provide add/split/duplicate/remove/reorder/import. Frames are not shots.

**Production full film:** same shot sequence/audio clock, composition preview or storyboard fallback. Double-click a shot to enter temporal focus.

**Production focus:** previous/back/next and Reference/Composition switch above the preview; focused timeline subset and layers; contextual selected-instance attributes and one animation channel at a time. Optional authored character performance exposes the original three performance lanes/inspector. No separate Shot Studio.

**Audio:** existing recordings/script/voice/transcript tools and preview remain; shared project context selects the film recording/time, explicit Use in project prevents automatic substitution. Character Lab keeps reusable authoring independent of film performances.

Library is an accessible contextual dialog with only populated/supported categories. Layer selection/movement is direct on the canvas; other transforms, timing, keys, order, locks, visibility and replacement are contextual. Selection guides do not become rendered film content. Earlier blueprints above are preserved as historical design proposals.
