# Active work and roadmap

## Completed milestone: assemble and vary

**Goal:** make preset loops easy to see, assemble and vary in the playable Mac prototype.

- [x] Capture the vision, layered composition model and offline requirement.
- [x] Record part editing and save-as-new behavior.
- [x] Record expressive tactile controls and preset macros.
- [x] Initialize Git and make an initial commit.
- [x] Record engineering and independent review practices.
- [x] Establish a TypeScript and native Web Audio playback spike with tempo and key controls.
- [x] Audition the spike on a Mac.
- [x] Verify the production build offline.
- [x] Complete the independent spike review and address its findings.
- [x] Add a second groove to compare preset selection during playback.
- [x] Audition both grooves during playback.
- [x] Separate playback timing from browser audio rendering before adding a timeline.
- [x] Add a playback timeline with instrument lanes, musical events and a shared playhead that wraps with the loop.
- [x] Make the preset drum patterns and synth phrases independently selectable during playback.
- [x] Add independent level controls for drums and synth.
- [x] Add a synth brightness macro that can be adjusted during playback.
- [x] Audition the brightness range and independent mix levels on a Mac.
- [x] Chain two patterns into a longer loop and show the sequence on the timeline.
- [x] Complete the independent Assemble and Vary review and address its findings.
- [ ] Compare bundled synth/effect capabilities and audition candidate sounds.
- [ ] Define rhythm representation and the pattern/part boundaries with the project owner.

## Proposed iterations

1. **Mac audio spike:** play a synchronized drum groove and pitched synth riff with tempo and key controls. Test local playback without a network.
2. **Assemble and vary:** start with a playback timeline, then choose preset parts and patterns, adjust volume and a small number of tactile macros, and chain patterns into a loop.
3. **Arrange:** combine channels into sections; duplicate, reorder and play sections as a song. When the timeline supports dragging and dropping phrases, allow bars to be added, inserted or removed during playback. Apply live arrangement edits when playback transitions between bars. Implement explicit shared-part editing and save-as-new semantics when the relevant editing workflow exists.
4. **Preserve and share:** save and reopen locally; import/export a versioned project file and render a stereo audio file offline.
5. **Polish and evaluate:** refine touch-friendly and desktop interactions, sounds and onboarding; decide whether the next iteration should emphasize pattern editing, sound design or phone support.

Milestones are a direction, not a promise that each feature will land in isolation. Keep the smallest end-to-end path playable as the design evolves.

## Proposed technical direction

- TypeScript for application logic and UI.
- The spike uses native Web Audio and original synthesis. Evaluate additional audio or theory libraries when a concrete need justifies them.
- Separate the versioned project model, musical interpretation, playback planning, audio engine and UI. Schedule audio using the audio clock rather than UI timers.
- Derive the playback timeline from musical material and synchronize its playhead to the audio clock. The display represents musical events and their roles.
- Start with Mac; defer iPhone packaging and device-specific work. Keep a backend boundary in mind, but avoid speculative abstractions until a concrete need emerges.

## Open questions

- How should rhythm and rests be represented and edited?
- Where should playback continue at the next bar boundary if an edit removes the currently playing bar?
- What are the minimum useful controls on a preset, and what should each macro do?
- Is a part library project-local, shared across projects, or both? What exactly does replacing a reference affect?
- What content and licenses can be bundled, including synth presets, samples, effect impulse responses and dependencies?
- What export format and limits are appropriate for the first release?
- Which desktop packaging strategy, if any, is justified after the Mac spike?
