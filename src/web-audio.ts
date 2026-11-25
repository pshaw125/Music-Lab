import { midiFrequency, type stepAt } from "./music";
import type { PlaybackOutput, PlaybackRun } from "./transport";

type GrooveStep = ReturnType<typeof stepAt>;
const stopFade = 0.01;

export class WebAudioOutput implements PlaybackOutput<GrooveStep> {
  private context: AudioContext | null = null;

  async resume(): Promise<void> {
    this.context ??= new AudioContext();
    await this.context.resume();
  }

  createRun(): PlaybackRun<GrooveStep> {
    if (!this.context) throw new Error("Audio has not been initialized");
    return new WebAudioRun(this.context);
  }
}

class WebAudioRun implements PlaybackRun<GrooveStep> {
  private readonly output: GainNode;
  private readonly nodes = new Map<AudioScheduledSourceNode, number>();
  private stopped = false;

  constructor(private readonly context: AudioContext) {
    this.output = context.createGain();
    this.output.gain.value = 0.45;
    this.output.connect(context.destination);
  }

  get currentTime(): number {
    return this.context.currentTime;
  }

  schedule(event: GrooveStep, time: number): void {
    if (event.kick) this.kick(time);
    if (event.snare) this.noise(time, 0.13, 0.18, 1800);
    if (event.hat) this.noise(time, 0.045, 0.055, 6500);
    if (event.note !== null) this.lead(time, event.note);
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    if (this.nodes.size === 0) {
      this.output.disconnect();
      return;
    }
    const now = this.currentTime;
    const silenceTime = now + stopFade;
    this.output.gain.setValueAtTime(this.output.gain.value, now);
    this.output.gain.linearRampToValueAtTime(0, silenceTime);
    for (const [node, startTime] of this.nodes) {
      node.stop(startTime > now ? now : silenceTime);
    }
  }

  private track(source: AudioScheduledSourceNode, time: number): void {
    this.nodes.set(source, time);
    source.onended = () => {
      this.nodes.delete(source);
      if (this.stopped && this.nodes.size === 0) this.output.disconnect();
    };
  }

  private kick(time: number): void {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.13);
    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(gain).connect(this.output);
    this.track(osc, time);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  private noise(
    time: number,
    length: number,
    level: number,
    cutoff: number,
  ): void {
    const ctx = this.context;
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * length),
      ctx.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = buffer;
    filter.type = "highpass";
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    source.connect(filter).connect(gain).connect(this.output);
    this.track(source, time);
    source.start(time);
    source.stop(time + length);
  }

  private lead(time: number, note: number): void {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = midiFrequency(note);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1700, time);
    filter.frequency.exponentialRampToValueAtTime(380, time + 0.18);
    filter.Q.value = 4;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.13, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(filter).connect(gain).connect(this.output);
    this.track(osc, time);
    osc.start(time);
    osc.stop(time + 0.21);
  }
}
