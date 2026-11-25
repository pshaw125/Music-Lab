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
    return new FakeNode();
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
});
