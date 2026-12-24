# Development log

Broad milestones, decisions and changes of direction belong here. Keep detailed current tasks in [ROADMAP.md](ROADMAP.md).

## 2026-11-24 — Project direction and initial documentation

- Established Music Lab as a working name for an offline-first electronic music composition tool, inspired by Figure, Punk-o-matic and Strudel.
- Defined four levels of composition, prioritizing song arrangement and preset-based parts for v0.1. Individual note and rhythm editing, and deep sound design, follow later.
- Chose Mac as the first development target, with iPhone deferred. TypeScript and Web Audio/Tone.js are candidates for an initial feasibility spike rather than settled implementation decisions.
- Specified shared-part edits and save-as-new behavior, with an optional replacement in the current project. Exact replacement scope remains open.
- Emphasized tactile controls and expressive preset macros that can eventually expose underlying parameters.
- Recorded an offline asset requirement and the need to evaluate sound/effect libraries and redistribution rights.
- Attempted `git init`; the execution environment denied creation of `.git`. Repository initialization and the initial commit remain to be performed locally.

## 2026-11-24 — Development practices

- Initialized the repository and established its GitHub remote.
- Adopted a cost-conscious review process: routine local checks, independent review for meaningful changes and broader review at milestones or on demand.
- Established a matter-of-fact writing rule for agent instructions, documentation and code comments.

## 2026-11-24 — Audio spike

- Built a TypeScript browser spike with native Web Audio synthesis, a synchronized drum groove and scale-relative riff, and live tempo and key controls. Native synthesis keeps the required sounds local without bundled samples.
- Added strict type checking, formatting, linting, transport and music tests, a production build and CI checks. The project owner confirmed that the beats and tones are audible in the browser on a Mac. The project owner also verified the production preview offline.
- The independent review found an abrupt stop and a timing error when changing tempo after a scheduler delay. Stop fades the outgoing audio over 10 ms, and the scheduler counts missed steps at the previous tempo before applying the new tempo. Transport tests cover immediate restart and the combined delay and tempo change.
- Added Side Street, a second groove with a sparse beat and a lower opening synth note. Preset changes take effect at the next unscheduled step while preserving the current tempo, key and position.
- The project owner auditioned the presets and prioritized a playback timeline with instrument lanes, blocks that show musical roles and a playhead synchronized to the audio.
- Separated transport timing from Web Audio rendering. The transport schedules events supplied by the caller against an audio clock. Each Web Audio playback run owns its voices, output and stop fade. Timing tests use a fake output without browser audio nodes.
- Established a design check for changes that cross module boundaries and added the same focus to independent review. The check covers ownership, dependency direction and verification.

## 2026-11-25 — Playback timeline

- The loop timeline shows kick, snare, hi-hat and synth events in separate lanes on a shared beat ruler. The view reads fractional step position from the transport and wraps it to the selected loop. Tempo changes use the timing of each scheduled step, and Stop returns the playhead to the start.
- Drum patterns and synth phrases can be selected independently. A full groove preset sets both choices. Playback and the timeline use the same assembled groove.
- Drum and synth volume can be adjusted independently during playback. Web Audio smooths level changes, and the current mix carries across preset changes and playback restarts.

## 2026-11-26 — Synth brightness

- The synth brightness macro changes filter cutoff and resonance together. The midpoint preserves the original synth tone. Changes apply to active and newly scheduled synth notes, and the setting carries across playback restarts.
- The project owner validated the brightness and mix controls in the browser on a Mac.

## 2026-11-26 — Two-bar loops

- An optional second preset bar follows the initial groove. The timeline marks the bar boundary and the playhead wraps after the full sequence. The second bar is selected while stopped so the loop length stays fixed for each playback run.
- The project owner confirmed the two-bar workflow in the live preview.
- The project owner accepted the stopped-only length control for the first pass and tied live bar insertion and removal to the future drag-and-drop phrase workflow. Live arrangement edits take effect when playback transitions between bars.

## 2026-11-26 — Assemble and Vary self-review

- The browser entry point derives playback controls from one state, and audio voices share one scheduling path. Stopping a run shortens voices that would outlast its fade and preserves earlier scheduled end times.

## 2026-11-26 — Assemble and Vary independent review

- The independent review verified that a live pattern change could redraw the timeline before audio already queued for playback had reached the playhead. During playback the timeline follows the groove attached to the current scheduled step. While stopped it previews the selected groove.
