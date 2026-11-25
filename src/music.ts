export const roots = [
  "C",
  "C♯",
  "D",
  "E♭",
  "E",
  "F",
  "F♯",
  "G",
  "A♭",
  "A",
  "B♭",
  "B",
] as const;
const minor = [0, 2, 3, 5, 7, 8, 10];

type Groove = {
  name: string;
  kick: readonly number[];
  hat: readonly number[];
  snare: readonly number[];
  riff: readonly (number | null)[];
};

export const grooves: readonly [Groove, Groove] = [
  {
    name: "Night Drive",
    kick: [0, 4, 8, 12],
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    snare: [4, 12],
    riff: [
      0,
      null,
      2,
      null,
      4,
      null,
      2,
      null,
      0,
      null,
      5,
      null,
      4,
      2,
      null,
      null,
    ],
  },
  {
    name: "Side Street",
    kick: [0, 6, 10, 14],
    hat: [2, 6, 10, 14, 15],
    snare: [8],
    riff: [
      -7,
      null,
      null,
      0,
      null,
      4,
      null,
      2,
      null,
      null,
      -3,
      null,
      0,
      null,
      null,
      2,
    ],
  },
];

export function degreeToMidi(root: number, degree: number): number {
  const octave = Math.floor(degree / minor.length);
  const index = ((degree % minor.length) + minor.length) % minor.length;
  return 48 + root + octave * 12 + minor[index]!;
}

export function stepAt(step: number, root: number, groove = grooves[0]) {
  const length = groove.riff.length;
  const position = ((step % length) + length) % length;
  const degree = groove.riff[position]!;
  return {
    kick: groove.kick.includes(position),
    hat: groove.hat.includes(position),
    snare: groove.snare.includes(position),
    note: degree === null ? null : degreeToMidi(root, degree),
  };
}

export function midiFrequency(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}
