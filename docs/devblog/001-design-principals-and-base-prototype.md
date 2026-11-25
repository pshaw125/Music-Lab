# Dev Blog 001 - Design Principals and Base Prototype

## Goal

I wanted an offline tool for making electronic music that I would actually use. I play bass and enjoy effects pedals, so the ability to shape a sound by turning a control mattered as much as arranging it on a screen. I wanted to get to sound quickly, build songs from reusable musical ideas, and offer more control as someone gets curious. I also wanted a substantial TypeScript project where I could apply the design habits I’d built in Java.

## What we achieved

Music Lab can play two original grooves in a Mac browser. **Night Drive** and **Side Street** each pair drums with a synth riff. You can switch between them while playing, change tempo and key, and stop or restart. The browser synthesizes every sound locally. I heard the drums and synth on my Mac and verified that the production preview ran with the internet disconnected.

We also left a clearer foundation for the next iteration. Musical data defines what plays, the transport determines when it plays, and Web Audio produces and cleans up the sound. The project has a repeatable check command, seven tests, a production build, and a GitHub Actions workflow configured to run the same checks. The workflow for future agents now includes both a design check before changing module boundaries and an independent review afterward.

## 1. Decide what kind of music tool to build

### Four references that shaped the design

**Punk-o-matic — arrange reusable Parts.** The grid makes a band arrangement readable at a glance. Each instrument has its own row, and some Parts take up multiple bars. That’s the packing I want at the song level: audition an idea, place it where it belongs, and hear what it does alongside the other Parts.

![Punk-o-matic arrangement grid with numbered Parts across drum and guitar rows](assets/001-punk-o-matic.png)

**Figure — play the screen.** Figure’s BASS view puts a large pitch surface below rhythm, range, and scale-step controls. It shows how a few musical constraints can turn the screen into something you play. I want Music Lab’s preset controls to have that immediacy and leave room to open up the underlying sound later.

![Figure’s Raw Bass screen with a large pitch surface and rhythm, range, and scale-step controls](assets/001-figure-bass.png)

**Switch Angel in Strudel — compose at a finer level.** To me, Switch Angel’s _In the beginning_ was a masterclass in trance composition. In this fragment, she shapes scale-relative patterns, voices them with saw and supersaw sounds, and adjusts how they sit against the beat. Strudel works at a much finer level than Music Lab’s starting workflow. It’s a keystone reference for what I want our patterns and sounds to make possible as users go deeper. [Watch _In the beginning_](https://www.youtube.com/watch?v=hFSwWzxrqUA).

![Fragment from Switch Angel’s Strudel session with live-coded patterns, piano-roll displays, and an audio scope](assets/001-switch-angel-strudel.png)

**Audacity — see what’s playing and where.** Audacity puts tracks on horizontal lanes against a common ruler and gives playback a shared point in time. Music Lab’s first timeline will use that orientation with blocks for musical events such as drum hits and synth phrases. Waveform manipulation sits at the deepest level of the model.

![Audacity with stacked stereo waveform tracks aligned to a shared time ruler](assets/001-audacity-tracks.png)

### The intended model, from Songs to waveforms

| Tier  | Level                     | What the user can do                                                                                                                                                    |
| ----- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | **Songs and arrangement** | Order sections into a song. Each section layers Parts across instrument lanes, and a Part can span several bars.                                                        |
| **2** | **Parts**                 | Pair musical material with a sound for one channel. Choose presets, chain patterns into a riff, and vary the result with a few expressive controls.                     |
| **3** | **Patterns**              | Edit the notes, rests, timing, and duration that make up a phrase. Reuse the phrase with a different sound.                                                             |
| **4** | **Sound and waveform**    | Go deeper into synthesis and signal shaping through controls such as oscillators, envelopes, filters, and effects. Waveform manipulation is the finest level of detail. |

These tiers let someone choose how much attention and effort each decision deserves. A casual session can stay at Songs and Parts. Someone refining a specific phrase or sound can go down to the relevant tier. We chose **assemble and vary** for v0.1, with presets supplying the initial patterns and sounds and the deeper editing tools still ahead.

Several constraints came directly from how I wanted to make music. A key change should move scale-relative pitches and leave the drums alone. Pitch and rhythm need their own representation. A sequence of numbers can mean semitone offsets or scale degrees, and that choice changes what comes out of the speakers. Reusing a Part also requires a deliberate editing choice. **Update existing** should propagate to references, while **Save as new** creates an independent Part. We left the exact replacement scope open.

Mac playback was the first test. Local project storage, editable project files, stereo audio export, and a future iPhone experience describe the direction beyond the spike.

## 2. Build and listen to the first groove

The first prototype put the musical rules to work in a single loop. We used TypeScript and native Web Audio to synthesize drums and a riff, with enough controls to test whether tempo and key changes felt natural during playback. Type checking, formatting, linting, tests, and the production build became one local command. Then I listened on my Mac and loaded the production preview with the internet disconnected.

## 3. Use independent review as the outer loop

We gave a fresh reviewer the changes and nearby code without the implementation discussion. It found two concrete playback problems. Stopping during a note could cut a waveform abruptly enough to click. A tempo change following a scheduler delay could also count missed steps at the new tempo and jump ahead in the groove.

I asked to see the findings and proposed fixes before anything changed, as a one-time exception. My default expectation is that the implementing agent evaluates feedback, fixes what holds up, reruns the checks, and comes back with the result. After I approved the fixes, Stop gained a short fade isolated from any immediate restart, and timing recovery began counting missed steps on the old tempo grid before applying the new rate.

## 4. Test a second groove, then split the engine

I asked for a second preset before refactoring. Side Street gave us a real switch to test and helped surface my next product priority. I could hear the groove change, but I wanted to **see what each instrument was doing**. The next iteration starts with horizontal instrument lanes, blocks that convey musical roles, and a shared playhead that follows the audible position. Audacity was the reference for the moving playhead. The blocks describe musical events such as drum hits and synth phrases.

I also pushed on how much the engine owned this early. The transport should handle timing, tempo, and playback state. Web Audio should handle sounds and resource cleanup. The visualization should be able to read what is playing without taking over scheduling. The refactor put those boundaries into code. The browser supplies the selected musical events, and the transport depends on a small output interface. Tests can drive it with a fake clock. Each Web Audio playback run owns its voices and fade, so finishing one run cannot disconnect the next. That is a useful translation of Java-style dependency inversion into TypeScript without introducing a class for every musical concept.

## 5. Carry the design lesson into future agent sessions

I pushed back twice on the guidance that came out of the refactor. First, checking ownership before changing **playback** was too specific. The useful rule applies whenever a change crosses module boundaries: identify who owns the new behavior or state, which way dependencies flow, and how to verify the boundary. The implementation agent does that before coding. The independent reviewer checks the result and ties each finding to a concrete consequence.

Second, we had briefly put the same rule in both the agent entry point and the engineering guide. That would make the two copies drift as more agents contributed. We removed the duplicate. The entry point tells agents where to read, the engineering guide owns the standing rule, the roadmap holds open work, and the development log records decisions and milestones. A fresh or resumed session can recover the rule from the repository. Its handoff only needs to preserve the decisions and unfinished work specific to the task.

The next test of both foundations is the playback timeline. It should make the music easier to understand while keeping the timing and audio responsibilities where they belong.
