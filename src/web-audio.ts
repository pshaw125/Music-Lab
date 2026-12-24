import { midiFrequency, type stepAt } from "./music";
import type { PlaybackOutput, PlaybackRun } from "./transport";

type GrooveStep = ReturnType<typeof stepAt>;
type MixChannel = "drums" | "synth";
type MixLevels = Record<MixChannel, number>;
type ScheduledVoice = {
  startTime: number;
  endTime: number;
  toneFilter?: BiquadFilterNode;
};
const stopFade = 0.01;
const controlSmoothing = 0.005;

function synthTone(brightness: number) {
  return {
    cutoffOffset: (brightness - 0.5) * 3800,
    resonance: 1 + 6 * brightness,
  };
}

export class WebAudioOutput implements PlaybackOutput<GrooveStep> {
  private context: AudioContext | null = null;
  private run: WebAudioRun | null = null;
  private readonly levels: MixLevels = { drums: 1, synth: 1 };
  private brightness = 0.5;

  setLevel(channel: MixChannel, level: number): void {
    if (!Number.isFinite(level) || level < 0 || level > 1) {
      throw new RangeError("Volume must be between 0 and 1");
    }
    this.levels[channel] = level;
    this.run?.setLevel(channel, level);
  }

  setBrightness(brightness: number): void {
    if (!Number.isFinite(brightness) || brightness < 0 || brightness > 1) {
      throw new RangeError("Brightness must be between 0 and 1");
    }
    this.brightness = brightness;
    this.run?.setBrightness(brightness);
  }

  async resume(): Promise<void> {
    this.context ??= new AudioContext();
    await this.context.resume();
  }

  createRun(): PlaybackRun<GrooveStep> {
    if (!this.context) throw new Error("Audio has not been initialized");
    const run = new WebAudioRun(
      this.context,
      this.levels,
      this.brightness,
      () => {
        if (this.run === run) this.run = null;
      },
    );
    this.run = run;
    return run;
  }
}

class WebAudioRun implements PlaybackRun<GrooveStep> {
  private readonly output: GainNode;
  private readonly channels: Record<MixChannel, GainNode>;
  private readonly nodes = new Map<AudioScheduledSourceNode, ScheduledVoice>();
  private stopped = false;

  constructor(
    private readonly context: AudioContext,
    levels: Readonly<MixLevels>,
    private brightness: number,
    private readonly onStop: () => void,
  ) {
    this.output = context.createGain();
    this.output.gain.value = 0.45;
    this.output.connect(context.destination);
    this.channels = {
      drums: context.createGain(),
      synth: context.createGain(),
    };
    this.channels.drums.gain.value = levels.drums;
    this.channels.synth.gain.value = levels.synth;
    this.channels.drums.connect(this.output);
    this.channels.synth.connect(this.output);
  }

  get currentTime(): number {
    return this.context.currentTime;
  }

  setLevel(channel: MixChannel, level: number): void {
    this.channels[channel].gain.setTargetAtTime(
      level,
      this.currentTime,
      controlSmoothing,
    );
  }

  setBrightness(brightness: number): void {
    this.brightness = brightness;
    const { cutoffOffset, resonance } = synthTone(brightness);
    const now = this.currentTime;
    for (const { toneFilter } of this.nodes.values()) {
      if (!toneFilter) continue;
      toneFilter.detune.setTargetAtTime(cutoffOffset, now, controlSmoothing);
      toneFilter.Q.setTargetAtTime(resonance, now, controlSmoothing);
    }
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
    this.onStop();
    if (this.nodes.size === 0) {
      this.disconnect();
      return;
    }
    const now = this.currentTime;
    const silenceTime = now + stopFade;
    this.output.gain.setValueAtTime(this.output.gain.value, now);
    this.output.gain.linearRampToValueAtTime(0, silenceTime);
    for (const [node, { startTime, endTime }] of this.nodes) {
      const cutoff = startTime > now ? now : silenceTime;
      if (cutoff < endTime) node.stop(cutoff);
    }
  }

  private disconnect(): void {
    this.channels.drums.disconnect();
    this.channels.synth.disconnect();
    this.output.disconnect();
  }

  private playVoice(
    source: AudioScheduledSourceNode,
    voice: ScheduledVoice,
  ): void {
    source.onended = () => {
      this.nodes.delete(source);
      if (this.stopped && this.nodes.size === 0) this.disconnect();
    };
    source.start(voice.startTime);
    this.nodes.set(source, voice);
    source.stop(voice.endTime);
  }

  private kick(time: number): void {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.13);
    gain.gain.setValueAtTime(0.8, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(gain).connect(this.channels.drums);
    this.playVoice(osc, { startTime: time, endTime: time + 0.21 });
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
    source.connect(filter).connect(gain).connect(this.channels.drums);
    this.playVoice(source, { startTime: time, endTime: time + length });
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
    const { cutoffOffset, resonance } = synthTone(this.brightness);
    filter.detune.value = cutoffOffset;
    filter.Q.value = resonance;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.13, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    osc.connect(filter).connect(gain).connect(this.channels.synth);
    this.playVoice(osc, {
      startTime: time,
      endTime: time + 0.21,
      toneFilter: filter,
    });
  }
}
