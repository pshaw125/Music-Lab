import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { grooves, stepAt } from "../src/music";
import { Transport } from "../src/transport";

function fakeOutput<Event>() {
  const run = {
    currentTime: 0,
    schedule: vi.fn<(event: Event, time: number) => void>(),
    stop: vi.fn(),
  };
  const output = {
    resume: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    createRun: vi.fn(() => run),
  };
  return { output, run };
}

describe("transport", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("reads the audible position on the scheduled tempo grid", async () => {
    const { output, run } = fakeOutput<number>();
    const transport = new Transport(output, (step) => step);
    expect(transport.playback).toBeNull();
    await transport.start();
    expect(transport.playback?.position).toBe(0);

    const oldDuration = 15 / 128;
    run.currentTime = 0.06;
    vi.advanceTimersByTime(25); // Queues step 1 at the old tempo.
    transport.setTempo(150);
    run.currentTime = 0.18;
    vi.advanceTimersByTime(25); // Queues step 2 at the new tempo.

    run.currentTime = 0.05 + 1.5 * oldDuration;
    expect(transport.playback?.position).toBeCloseTo(1.5);
    run.currentTime = 0.05 + 2 * oldDuration + 0.5 * (15 / 150);
    expect(transport.playback?.position).toBeCloseTo(2.5);

    transport.stop();
    expect(transport.playback).toBeNull();
    await transport.start();
    expect(transport.playback?.position).toBe(0);
    transport.stop();
  });

  it("does not create a run after playback is stopped during resume", async () => {
    const { output } = fakeOutput<number>();
    let finish!: () => void;
    output.resume.mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const transport = new Transport(output, (step) => step);
    const pending = transport.start();
    transport.stop();
    finish();
    await pending;
    expect(output.createRun).not.toHaveBeenCalled();
  });

  it("switches grooves at the next unscheduled step without restarting", async () => {
    const { output, run } = fakeOutput<ReturnType<typeof stepAt>>();
    let groove = grooves[0];
    const transport = new Transport(output, (step) => stepAt(step, 2, groove));
    await transport.start();
    expect(run.schedule).toHaveBeenCalledWith(stepAt(0, 2, grooves[0]), 0.05);
    run.schedule.mockClear();

    groove = grooves[1];
    run.currentTime = 0.18;
    vi.advanceTimersByTime(25);

    expect(run.schedule.mock.calls).toEqual([
      [
        { hat: true, kick: false, snare: false, note: null },
        expect.closeTo(0.05 + 2 * (15 / 128)),
      ],
    ]);
    expect(output.createRun).toHaveBeenCalledOnce();
    transport.stop();
    vi.advanceTimersByTime(25);
    expect(run.schedule).toHaveBeenCalledOnce();
  });

  it("reports the queued groove until the next groove reaches the audio clock", async () => {
    const { output, run } = fakeOutput<(typeof grooves)[number]>();
    let groove = grooves[0];
    const transport = new Transport(output, () => groove);
    await transport.start();

    run.currentTime = 0.06;
    vi.advanceTimersByTime(25);
    groove = grooves[1];
    run.currentTime = 0.18;
    vi.advanceTimersByTime(25);
    expect(run.schedule).toHaveBeenLastCalledWith(
      grooves[1],
      expect.closeTo(0.05 + 2 * (15 / 128)),
    );
    expect(transport.playback?.event).toBe(grooves[0]);

    run.currentTime = 0.29;
    expect(transport.playback?.event).toBe(grooves[1]);
    transport.stop();
  });

  it("skips missed steps after a delayed scheduler tick", async () => {
    const { output, run } = fakeOutput<number>();
    const transport = new Transport(output, (step) => step);
    await transport.start();
    run.schedule.mockClear();
    run.currentTime = 10;
    vi.advanceTimersByTime(25);
    expect(run.schedule.mock.calls).toEqual([
      [85, expect.closeTo(0.05 + 85 * (15 / 128))],
    ]);
    transport.stop();
  });

  it("skips missed steps on the old tempo grid before applying a new tempo", async () => {
    const { output, run } = fakeOutput<number>();
    const transport = new Transport(output, (step) => step);
    transport.setTempo(70);
    await transport.start();
    run.schedule.mockClear();

    run.currentTime = 1;
    transport.setTempo(180);
    vi.advanceTimersByTime(25);
    expect(run.schedule).not.toHaveBeenCalled();

    run.currentTime = 1.1;
    vi.advanceTimersByTime(25);
    const stepFive = 0.05 + 5 * (15 / 70);
    expect(run.schedule.mock.calls).toEqual([
      [5, expect.closeTo(stepFive)],
      [6, expect.closeTo(stepFive + 15 / 180)],
    ]);
    transport.stop();
  });
});
