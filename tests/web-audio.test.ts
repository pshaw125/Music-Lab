import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stepAt } from "../src/music";
import { Transport } from "../src/transport";
import { WebAudioOutput } from "../src/web-audio";

const starts: number[] = [];
const stops: number[] = [];
let context: FakeContext;
class FakeParam {
  value = 0;
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
  linearRampToValueAtTime = vi.fn();
  setTargetAtTime = vi.fn();
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  detune = new FakeParam();
  Q = new FakeParam();
  type = "";
  buffer: unknown;
  onended: (() => void) | null = null;
  destination?: FakeNode;
  connect(destination: FakeNode) {
    this.destination = destination;
    return destination;
  }
  disconnect = vi.fn();
  start(time: number) {
    starts.push(time);
  }
  stop = vi.fn((time = 0) => {
    stops.push(time);
  });
}
class FakeContext {
  currentTime = 0;
  sampleRate = 44100;
  destination = new FakeNode();
  gains: FakeNode[] = [];
  sources: FakeNode[] = [];
  filters: FakeNode[] = [];
  constructor() {
    // The test advances the audio clock independently of timer callbacks.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    context = this;
  }
  resume() {
    return Promise.resolve();
  }
  createGain() {
    const gain = new FakeNode();
    this.gains.push(gain);
    return gain;
  }
  createOscillator() {
    const source = new FakeNode();
    this.sources.push(source);
    return source;
  }
  createBiquadFilter() {
    const filter = new FakeNode();
    this.filters.push(filter);
    return filter;
  }
  createBufferSource() {
    return this.createOscillator();
  }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
}

describe("Web Audio playback", () => {
  beforeEach(() => {
    starts.length = 0;
    stops.length = 0;
    vi.useFakeTimers();
    vi.stubGlobal("AudioContext", FakeContext);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it("sweeps cutoff and resonance on the synth without changing the drums", async () => {
    const output = new WebAudioOutput();
    const transport = new Transport(output, (step) => stepAt(step, 2));
    await transport.start();
    const [hat, lead] = context.filters;
    expect(lead?.detune.value).toBe(0);
    expect(lead?.Q.value).toBe(4);

    context.currentTime = 0.06;
    output.setBrightness(1);
    expect(lead?.detune.setTargetAtTime).toHaveBeenCalledWith(
      1900,
      0.06,
      0.005,
    );
    expect(lead?.Q.setTargetAtTime).toHaveBeenCalledWith(7, 0.06, 0.005);
    expect(hat?.detune.setTargetAtTime).not.toHaveBeenCalled();
    expect(hat?.Q.setTargetAtTime).not.toHaveBeenCalled();
    expect(starts).toHaveLength(3);

    transport.stop();
    output.setBrightness(0);
    await transport.start();
    const newLead = context.filters.at(-1);
    expect(newLead?.detune.value).toBe(-1900);
    expect(newLead?.Q.value).toBe(1);
    transport.stop();
  });
  it("routes drums and synth through independent levels that carry into a restart", async () => {
    const output = new WebAudioOutput();
    output.setLevel("drums", 0.6);
    const transport = new Transport(output, (step) => stepAt(step, 2));
    await transport.start();
    const [master, drums, synth, kickGain, hatGain, leadGain] = context.gains;
    expect(kickGain?.destination).toBe(drums);
    expect(hatGain?.destination).toBe(drums);
    expect(leadGain?.destination).toBe(synth);
    expect(drums?.destination).toBe(master);
    expect(synth?.destination).toBe(master);
    expect(drums?.gain.value).toBe(0.6);
    expect(synth?.gain.value).toBe(1);

    context.currentTime = 0.06;
    output.setLevel("synth", 0);
    expect(synth?.gain.setTargetAtTime).toHaveBeenCalledWith(0, 0.06, 0.005);
    expect(drums?.gain.setTargetAtTime).not.toHaveBeenCalled();

    transport.stop();
    output.setLevel("drums", 0.25);
    expect(drums?.gain.setTargetAtTime).not.toHaveBeenCalled();
    const newMasterIndex = context.gains.length;
    await transport.start();
    expect(context.gains[newMasterIndex + 1]?.gain.value).toBe(0.25);
    expect(context.gains[newMasterIndex + 2]?.gain.value).toBe(0);
    transport.stop();
  });

  it("fades the outgoing playback without disconnecting an immediate restart", async () => {
    const engine = new Transport(new WebAudioOutput(), (step) =>
      stepAt(step, 2),
    );
    await Promise.all([engine.start(), engine.start()]);
    expect(starts.length).toBe(3);
    const outgoing = context.gains[0]!;
    const sources = [...context.sources];
    context.currentTime = 0.06;
    const before = stops.length;
    engine.stop();
    const fadeEnd = stops[before]!;
    expect(fadeEnd).toBeCloseTo(0.07);
    expect(stops.slice(before)).toEqual([fadeEnd, fadeEnd, fadeEnd]);
    expect(outgoing.gain.linearRampToValueAtTime).toHaveBeenCalledWith(
      0,
      fadeEnd,
    );
    expect(outgoing.disconnect).not.toHaveBeenCalled();
    const nextGain = context.gains.length;
    await engine.start();
    expect(starts.length).toBe(6);
    for (const source of sources) source.onended?.();
    expect(outgoing.disconnect).toHaveBeenCalledOnce();
    expect(context.gains[nextGain]!.disconnect).not.toHaveBeenCalled();
    engine.stop();
  });

  it("keeps a short voice's original end when stopping near its tail", async () => {
    const engine = new Transport(new WebAudioOutput(), (step) =>
      stepAt(step, 2),
    );
    await engine.start();
    const [kick, hat, lead] = context.sources;
    context.currentTime = 0.09;
    engine.stop();

    expect(hat?.stop).toHaveBeenCalledOnce();
    expect(hat?.stop).toHaveBeenCalledWith(expect.closeTo(0.095, 5));
    expect(kick?.stop).toHaveBeenLastCalledWith(expect.closeTo(0.1, 5));
    expect(lead?.stop).toHaveBeenLastCalledWith(expect.closeTo(0.1, 5));
  });
});
