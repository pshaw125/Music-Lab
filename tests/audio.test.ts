import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioEngine } from "../src/audio";

const starts: number[] = [];
const stops: number[] = [];
let context: FakeContext;
let resume: () => Promise<void>;
class FakeParam {
  value = 0;
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
  linearRampToValueAtTime = vi.fn();
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  Q = new FakeParam();
  type = "";
  buffer: unknown;
  onended: (() => void) | null = null;
  connect() {
    return this;
  }
  disconnect = vi.fn();
  start(time: number) {
    starts.push(time);
  }
  stop(time = 0) {
    stops.push(time);
  }
}
class FakeContext {
  currentTime = 0;
  sampleRate = 44100;
  destination = new FakeNode();
  gains: FakeNode[] = [];
  sources: FakeNode[] = [];
  constructor() {
    // The test advances the audio clock independently of timer callbacks.
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    context = this;
  }
  resume() {
    return resume();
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
    return new FakeNode();
  }
  createBufferSource() {
    return this.createOscillator();
  }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
}

describe("audio transport", () => {
  beforeEach(() => {
    starts.length = 0;
    stops.length = 0;
    resume = () => Promise.resolve();
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("AudioContext", FakeContext);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it("fades the outgoing playback without disconnecting an immediate restart", async () => {
    const engine = new AudioEngine();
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
  it("does not start after being stopped while audio is resuming", async () => {
    let finish!: () => void;
    resume = () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      });
    const engine = new AudioEngine();
    const pending = engine.start();
    engine.stop();
    finish();
    await pending;
    expect(starts).toHaveLength(0);
  });
  it("skips missed steps after a delayed scheduler tick", async () => {
    const engine = new AudioEngine();
    await engine.start();
    const before = starts.length;
    context.currentTime = 10;
    vi.advanceTimersByTime(25);
    expect(starts.length - before).toBeLessThanOrEqual(4);
    expect(starts.slice(before).every((time) => time >= 10)).toBe(true);
    engine.stop();
  });
  it("skips missed steps on the old tempo grid before applying a new tempo", async () => {
    const engine = new AudioEngine();
    engine.setTempo(70);
    await engine.start();
    const before = starts.length;
    context.currentTime = 1;
    engine.setTempo(180);
    vi.advanceTimersByTime(25);
    expect(starts).toHaveLength(before);

    context.currentTime = 1.1;
    vi.advanceTimersByTime(25);
    // Step 5 is a rest. The hat and riff on step 6 follow it at the new tempo.
    expect(starts.slice(before)).toHaveLength(2);
    expect(starts[before]).toBeCloseTo(0.05 + 5 * (15 / 70) + 15 / 180);
    engine.stop();
  });
});
