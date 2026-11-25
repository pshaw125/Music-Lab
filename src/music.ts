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
const riff: (number | null)[] = [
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
];

export function degreeToMidi(root: number, degree: number): number {
  const octave = Math.floor(degree / minor.length);
  const index = ((degree % minor.length) + minor.length) % minor.length;
  return 48 + root + octave * 12 + minor[index]!;
}

export function stepAt(step: number, root: number) {
  const position = ((step % 16) + 16) % 16;
  const degree = riff[position]!;
  return {
    kick: position % 4 === 0,
    hat: position % 2 === 0,
    snare: position === 4 || position === 12,
    note: degree === null ? null : degreeToMidi(root, degree),
  };
}

export function midiFrequency(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}
