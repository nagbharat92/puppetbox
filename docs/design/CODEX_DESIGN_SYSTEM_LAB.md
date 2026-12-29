# Codex brief: interactive Design System Lab

**Historical handoff, completed.** Codex built the isolated Lab; Forge reviewed its handoff and completed the missing shared contracts and build registration on 2026-12-22 at Bharat's request. Current implementation/ownership is documented in DECISIONS F09–F11, FOUNDATION_CONTRACTS v2 and COMPONENT_INVENTORY. The scope and missing-capability statements below describe the original assignment, not current blockers.

## Outcome and scope

Build one compact interactive review surface using **actual imported shared components**, not screenshots, copy-pasted markup or CSS lookalikes. This is a separate development entry, not a redesign of Audio, Character, Director or experimental labs. Start from this inventory and contracts. Forge's foundation is ready for review, not permission to execute the remaining UX backlog.

## Exclusive file ownership

Codex may create/edit only:

- `design-system.html`
- `src/design-lab/lab.js`
- `src/design-lab/style.css`
- `src/design-lab/fixtures.js`
- `tests/design-system-browser.mjs`

These paths did not exist at foundation handoff. Do not overwrite unexpected files if another worker has created them. All other files are read-only to Codex, including `src/shared/**`, `docs/design/**`, current HTML entries, all existing tests, package files, Vite config, scripts, assets and saved data. No simultaneous shared-file writes. No new dependencies. No pushes/deployments.

Forge retains shared tokens/components/timeline API and tests; all production and experimental composition; data/clock/model/service behavior; root documentation and design decision reconciliation; Vite/package integration. If a shared primitive is missing or faulty, report the smallest required contract change to Forge, do not fork or patch it. Forge subsequently handles workspace integration; Codex's isolated Lab files will not conflict.

## Sequential implementation tasks

### C1: Isolated entry and layout

Owner files: `design-system.html`, `lab.js`, `style.css`.

Create `/design-system.html` with restrained graphite layout, one concise heading, compact sections and responsive stacking. Scope Lab CSS to `.design-lab`; import real factories and their styles. Do not import production lab entry modules because they initialize services/storage. Keep reviewer controls visibly separate from component specimens. No global resets that reach other pages. Provide meaningful native labels, visible focus and useful empty/loading/error states.

Acceptance: desktop/narrow layout has no horizontal page overflow; modules import without errors; existing routes/navigation are untouched.

### C2: Real control/state specimens

Owner files: `lab.js`, `fixtures.js`.

Import `createButton`, `createField`, `createSection`, `createStatus`, `createTransport`. Show default, selected/toggled, disabled and focusable actions; text/number/range/checkbox/select fields; collapsible sections; status success/error feedback. Interaction updates plain Lab-local state and reports the current value. One actual instance per specimen is sufficient; don't build a generic schema-driven gallery. Use shared tokens for typography/spacing/control styling; no independent control/timeline designs.

Acceptance: controls work by pointer and keyboard, disabled actions do not emit, field values remain correct, text is safe textContent, sections use native semantics. Proposed menus/dialogs/shell/preset cards are listed pending rather than fake implemented specimens.

### C3: Controlled timeline/transport specimen

Owner files: `lab.js`, `fixtures.js`.

Import `createTimeScale`, `formatTime`, `createTimelineView` and `createTransport`. Use a small deterministic in-memory waveform fixture, e.g. 8 seconds and a handful of amplitude values. This fixture is not a saved production project. Mount then measure the timeline and build a zero-origin fit scale. Resize changes geometry; seek requests clamp Lab-local time. Use updateTime during playhead-only changes to avoid repainting waveforms. Transport and timeline share Lab-local time and display state.

A simulated playback preview is allowed but label it **simulation, no audio**. If simulated, use one owned timer/RAF only while active and clean up on pagehide; don't claim actual audio-clock or audible-scrub validation. Restart/seek/toggle must be explicit Lab callbacks. Do not use Izwi, AudioContext, narration records, localStorage, production schemas, character assets or existing projects. No snap/protection/intensity logic, event editor or second production timeline.

Acceptance: pointer and keyboard seeking agree with scale, playhead/time/transport are synchronized, disabled/empty view is clear, resize is stable, stationary simulation consumes no unnecessary frame work.

### C4: Focused browser validation and handoff

Owner file: `tests/design-system-browser.mjs`.

Use installed Playwright Core and isolated ephemeral Chrome like existing focused suites. No user browser tabs/storage. Cover imports/page errors, pointer and keyboard controls, disabled state, select/range/checkbox, accordion, error status, timeline pointer/keyboard seek, transport synchronization and desktop/narrow overflow. Screenshots only to diagnose a specific failure; no recordings. Run `node tests/design-system-browser.mjs` against the existing dev server, plus `npm test` and `npm run build`.

Vite serves arbitrary project HTML in development, so no Vite/package edit is needed to develop/test the Lab. The current production build checks the seven existing entries **and does not yet include the new Lab**. At handoff, Forge alone adds `designSystem: resolve('design-system.html')` to the Vite build input and an optional package test script, then verifies the eight-entry build. Codex must clearly distinguish dev-Lab validation from production build inclusion.

Report only: changed files, shared imports used, checks/results, exact limitations and any requested Forge API/integration change. Stop when the Lab works and is ready for Bharat's review.

## Do not implement

Any workspace redesign or UX issues 01–07; menus or controls directly in production; audio services/scrub playback; stick defaults; motion/intensity semantics; protected revision policies; production schema/model/storage; imports/exports/backups; character assets or registration; experimental lab changes. Preserve Codex's Audio cold/refresh/navigation regression test unchanged.
