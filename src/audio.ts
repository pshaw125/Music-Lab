import { midiFrequency, stepAt } from "./music.js";

const stopFade = 0.01;

export class AudioEngine {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private timer: number | null = null;
  private generation = 0;
  private starting = false;
  private step = 0;
  private nextTime = 0;
  private tempo = 128;
  private scheduledStepDuration = 60 / this.tempo / 4;
  private root = 2;
  private nodes = new Map<AudioScheduledSourceNode, number>();

  setTempo(tempo: number) {
    this.tempo = tempo;
  }
  setRoot(root: number) {
    this.root = root;
  }

  async start(): Promise<void> {
    if (this.timer !== null || this.starting) return;
    this.starting = true;
    const generation = ++this.generation;
    let context: AudioContext;
    try {
      context = this.context ?? new AudioContext();
      this.context = context;
      await context.resume();
    } catch (error) {
      if (generation === this.generation) this.starting = false;
      throw error;
    }
    if (generation !== this.generation) return;
    this.starting = false;
    const output = context.createGain();
    output.gain.value = 0.45;
    output.connect(context.destination);
    this.output = output;
    this.step = 0;
    this.nextTime = context.currentTime + 0.05;
    this.scheduledStepDuration = 60 / this.tempo / 4;
    this.schedule();
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stop(): void {
    this.generation++;
    this.starting = false;
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    const output = this.output;
    this.output = null;
    if (!output || !this.context) return;
    const nodes = this.nodes;
    this.nodes = new Map();
    if (nodes.size === 0) {
      output.disconnect();
      return;
    }
    const now = this.context.currentTime;
    const silenceTime = now + stopFade;
    output.gain.setValueAtTime(output.gain.value, now);
    output.gain.linearRampToValueAtTime(0, silenceTime);
    for (const [node, startTime] of nodes) {
      node.stop(startTime > now ? now : silenceTime);
    }
  }

  private schedule(): void {
    const context = this.context;
    if (!context || !this.output) return;
    const now = context.currentTime;
    if (this.nextTime < now) {
      // The pending step and any missed steps still belong to the previous tempo grid.
      const missed = Math.ceil(
        (now - this.nextTime) / this.scheduledStepDuration,
      );
      this.step += missed;
      this.nextTime += missed * this.scheduledStepDuration;
    }
    const stepDuration = 60 / this.tempo / 4;
    while (this.nextTime < now + 0.12) {
      const event = stepAt(this.step, this.root);
      if (event.kick) this.kick(this.nextTime);
      if (event.snare) this.noise(this.nextTime, 0.13, 0.18, 1800);
      if (event.hat) this.noise(this.nextTime, 0.045, 0.055, 6500);
      if (event.note !== null) this.lead(this.nextTime, event.note);
      this.nextTime += stepDuration;
      this.scheduledStepDuration = stepDuration;
      this.step++;
    }
  }

  private track(source: AudioScheduledSourceNode, time: number): void {
    const nodes = this.nodes;
    const output = this.output!;
    nodes.set(source, time);
    source.onended = () => {
      nodes.delete(source);
      if (nodes.size === 0 && this.output !== output) output.disconnect();
    };
  }

  private kick(time: number): void {
    const ctx = this.context!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.13);
    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(gain).connect(this.output!);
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
    const ctx = this.context!;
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
    source.connect(filter).connect(gain).connect(this.output!);
    this.track(source, time);
    source.start(time);
    source.stop(time + length);
  }

  private lead(time: number, note: number): void {
    const ctx = this.context!;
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
    osc.connect(filter).connect(gain).connect(this.output!);
    this.track(osc, time);
    osc.start(time);
    osc.stop(time + 0.21);
  }
}
