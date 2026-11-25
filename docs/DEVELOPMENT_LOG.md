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
