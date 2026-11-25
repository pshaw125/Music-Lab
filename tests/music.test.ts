import { describe, expect, it } from "vitest";
import { degreeToMidi, midiFrequency, stepAt } from "../src/music";

describe("musical material", () => {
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
