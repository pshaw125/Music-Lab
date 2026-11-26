import { describe, expect, it } from "vitest";
import {
  chainGrooves,
  combineGroove,
  degreeToMidi,
  grooves,
  midiFrequency,
  stepAt,
} from "../src/music";

describe("musical material", () => {
  it("plays both patterns in order before wrapping the chained loop", () => {
    const first = combineGroove(grooves[0], grooves[1]);
    const second = grooves[1];
    const loop = chainGrooves(first, second);
    const boundary = first.riff.length;
    const length = boundary + second.riff.length;

    expect(loop.riff).toHaveLength(length);
    for (let step = 0; step < length; step++) {
      const expected =
        step < boundary
          ? stepAt(step, 2, first)
          : stepAt(step - boundary, 2, second);
      expect(stepAt(step, 2, loop)).toEqual(expected);
      expect(stepAt(step + length, 2, loop)).toEqual(expected);
    }
  });
  it("plays the selected drum pattern and synth phrase together", () => {
    const mix = combineGroove(grooves[0], grooves[1]);
    expect(mix.name).toBe("Custom mix");

    // Night Drive plays all three drums on step 4. Side Street has no synth there.
    expect(stepAt(4, 2, mix)).toEqual({
      kick: true,
      hat: true,
      snare: true,
      note: null,
    });
    // The mixed groove keeps Side Street's lower opening note.
    expect(stepAt(0, 2, mix).note).toBe(38);
  });
  it("maps scale degrees across octaves, including negative degrees", () => {
    expect(degreeToMidi(0, 0)).toBe(48);
    expect(degreeToMidi(0, 7)).toBe(60);
    expect(degreeToMidi(0, -1)).toBe(46);
    expect(midiFrequency(69)).toBe(440);
  });
  it("transposes the riff without changing the drums", () => {
    for (let step = 0; step < 16; step++) {
      const c = stepAt(step, 0);
      const d = stepAt(step, 2);
      expect([d.kick, d.snare, d.hat]).toEqual([c.kick, c.snare, c.hat]);
      expect(d.note).toBe(c.note === null ? null : c.note + 2);
      expect(stepAt(step + 16, 0)).toEqual(c);
    }
  });
});
