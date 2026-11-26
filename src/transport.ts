export interface PlaybackRun<Event> {
  readonly currentTime: number;
  schedule(event: Event, time: number): void;
  stop(): void;
}

export interface PlaybackOutput<Event> {
  resume(): Promise<void>;
  createRun(): PlaybackRun<Event>;
}

type StepTiming = { step: number; time: number; duration: number };

export const stepsPerBeat = 4;
const lookahead = 0.12;

export class Transport<Event> {
  private run: PlaybackRun<Event> | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private generation = 0;
  private starting = false;
  private step = 0;
  private nextTime = 0;
  private tempo = 128;
  private scheduledStepDuration = 60 / this.tempo / stepsPerBeat;
  private stepTimings: StepTiming[] = [];

  constructor(
    private readonly output: PlaybackOutput<Event>,
    private readonly eventAt: (step: number) => Event,
  ) {}

  setTempo(tempo: number): void {
    if (!Number.isFinite(tempo) || tempo <= 0) {
      throw new RangeError("Tempo must be a positive finite number");
    }
    this.tempo = tempo;
  }

  /** Fractional step since the current run started, or null when stopped. */
  get position(): number | null {
    if (!this.run) return null;
    const now = this.run.currentTime;
    let current: StepTiming | undefined;
    for (const timing of this.stepTimings) {
      if (timing.time > now) break;
      current = timing;
    }
    return current ? current.step + (now - current.time) / current.duration : 0;
  }

  async start(): Promise<void> {
    if (this.run || this.starting) return;
    this.starting = true;
    const generation = ++this.generation;
    try {
      await this.output.resume();
      if (generation !== this.generation) return;
      const run = this.output.createRun();
      this.run = run;
      this.step = 0;
      this.nextTime = run.currentTime + 0.05;
      this.scheduledStepDuration = 60 / this.tempo / stepsPerBeat;
      this.schedule(run);
      this.timer = setInterval(() => this.schedule(run), 25);
    } catch (error) {
      if (generation === this.generation) this.stop();
      throw error;
    } finally {
      if (generation === this.generation) this.starting = false;
    }
  }

  stop(): void {
    this.generation++;
    this.starting = false;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    const run = this.run;
    this.run = null;
    this.stepTimings = [];
    run?.stop();
  }

  private schedule(run: PlaybackRun<Event>): void {
    const now = run.currentTime;
    // Keep the current step and the scheduled steps that may still be ahead of the audio clock.
    while (this.stepTimings[1] && this.stepTimings[1].time <= now) {
      this.stepTimings.shift();
    }
    if (this.nextTime < now) {
      // Missed steps still belong to the previous tempo grid.
      const missed = Math.ceil(
        (now - this.nextTime) / this.scheduledStepDuration,
      );
      this.step += missed;
      this.nextTime += missed * this.scheduledStepDuration;
    }
    const stepDuration = 60 / this.tempo / stepsPerBeat;
    while (this.nextTime < now + lookahead) {
      run.schedule(this.eventAt(this.step), this.nextTime);
      this.stepTimings.push({
        step: this.step,
        time: this.nextTime,
        duration: stepDuration,
      });
      this.nextTime += stepDuration;
      this.scheduledStepDuration = stepDuration;
      this.step++;
    }
  }
}
