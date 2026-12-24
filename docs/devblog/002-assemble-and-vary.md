# Dev Blog 002 - Assemble and Vary

## Goal

The first Music Lab prototype could play two grooves. For this iteration, I wanted to see what each instrument was doing and mix/match styles while it played. That meant choosing a drum pattern and synth phrase independently, balancing them, and finding a useful way to change the sound before moving on to full song arrangement.

## What we built

Starting: One of two preset grooves **Night Drive** or **Side Street**, permitting swaps for grooves' drums or synth. The loop timeline shows Kick, Snare, Hi-hat, and Synth on separate lanes. A shared playhead moves across the event blocks and wraps at the end of the loop. Drum and synth levels are independent, and **Synth brightness** sweeps from Mellow to Bright. A second preset bar can follow the opening groove for a longer loop. This sets the stage for longer compositions, tracking progress through the song and fine-tuning fragments.

## Design decisions

Timeline first. Drawing from industry-standard concepts, the stacked tracks and a moving playhead took inspiration from Audacity and other apps. Each block marks a musical event, like a kick hit or the start of a synth note, specifically simplified from the full waveform visual Audacity shows.

Notes alone do not yet make a tune; adding a brightness slider moves filter cutoff and resonance together; a key point here intending that deeper apps exist for enthusiasts that want to tune every dial every time, but applying some choice simplifications can give audible variance while keeping the UI more minimal. Adjusting the controls while the playback is running is essential for real time feedback.

CRUD ops on bars and ultimately whole sections are on the roadmap.

## Review strategy

After the first pass, a checkpoint commit and a agent self-review gave a clean step before bringing in an independent reviewer agent.

The self-review found some clutter and edge cases: consolidating the browser’s playback controls around one state, gaving audio voices one scheduling path. If a short voice was about to end naturally, the stop fade could reschedule it to end a little later; Stop now preserves the original end if it comes sooner than the fade. Tests added to bolster.

The independent reviewer got the diff and project requirements. The reviewer independently reproduced a timing mismatch. Switching drum patterns could redraw the timeline immediately even though the old drum hits were already queued and would still play.

The controls still show my selection as soon as I make it. During playback, the lanes follow the groove attached to the step at the current audio-clock position. They switch when the first step from the new selection reaches the playhead. While stopped, the timeline previews the selected groove. A test with a controlled audio clock covers the gap between selecting a pattern and hearing it.

## What comes next

**Arrange** will take these playable loops toward sections and songs. Dragging phrases into place and editing bars during playback are the next tests of the model. The two-bar prototype gives us a way to hear and see a sequence before we build those editing tools.
