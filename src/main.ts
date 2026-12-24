import {
  chainGrooves,
  combineGroove,
  grooves,
  roots,
  stepAt,
  type Groove,
} from "./music";
import { Transport } from "./transport";
import { createTimeline } from "./timeline";
import { WebAudioOutput } from "./web-audio";
import "./style.css";

let selectedGroove = grooves[0];
let root = 2;
const audio = new WebAudioOutput();
type GrooveEvent = ReturnType<typeof stepAt> & { groove: Groove };
const transport = new Transport<GrooveEvent>(audio, (step) => ({
  ...stepAt(step, root, selectedGroove),
  groove: selectedGroove,
}));
const timeline = createTimeline(
  document.querySelector<HTMLElement>("#timeline")!,
  () => transport.playback,
);
const groove = document.querySelector<HTMLSelectElement>("#groove")!;
const drums = document.querySelector<HTMLSelectElement>("#drum-pattern")!;
const synth = document.querySelector<HTMLSelectElement>("#synth-phrase")!;
const secondBar = document.querySelector<HTMLSelectElement>("#second-bar")!;
const grooveName = document.querySelector<HTMLElement>("#groove-name")!;
const key = document.querySelector<HTMLSelectElement>("#key")!;
const play = document.querySelector<HTMLButtonElement>("#play")!;
const status = document.querySelector<HTMLElement>("#status")!;
const indicator = document.querySelector<HTMLElement>("#indicator")!;
let playbackState: "ready" | "starting" | "playing" = "ready";
let request = 0;

for (const select of [groove, drums, synth, secondBar]) {
  grooves.forEach(({ name }, index) =>
    select.add(new Option(name, String(index))),
  );
}
const custom = new Option("Custom mix", "custom");
custom.disabled = true;
groove.add(custom);

function updateGroove() {
  const drumSource = grooves[drums.selectedIndex] ?? grooves[0];
  const synthSource = grooves[synth.selectedIndex] ?? grooves[0];
  const first = combineGroove(drumSource, synthSource);
  const second = grooves[secondBar.selectedIndex - 1];
  selectedGroove = second ? chainGrooves(first, second) : first;
  const mixed = drumSource !== synthSource;
  custom.hidden = !mixed;
  groove.value = mixed ? custom.value : drums.value;
  grooveName.textContent = selectedGroove.name;
  timeline.setGroove(selectedGroove);
}
groove.addEventListener("change", () => {
  drums.value = groove.value;
  synth.value = groove.value;
  updateGroove();
});
drums.addEventListener("change", updateGroove);
synth.addEventListener("change", updateGroove);
secondBar.addEventListener("change", updateGroove);
updateGroove();

roots.forEach((root, index) =>
  key.add(new Option(`${root} minor`, String(index))),
);
key.value = String(root);
key.addEventListener("change", () => {
  root = Number(key.value);
});
function bindRange(id: string, unit: string, update: (value: number) => void) {
  const slider = document.querySelector<HTMLInputElement>(`#${id}`)!;
  const value = document.querySelector<HTMLOutputElement>(`#${id}-value`)!;
  const sync = () => {
    update(slider.valueAsNumber);
    value.value = `${slider.value}${unit}`;
  };
  slider.addEventListener("input", sync);
  sync();
}
bindRange("tempo", " BPM", (value) => transport.setTempo(value));
for (const channel of ["drums", "synth"] as const) {
  bindRange(`${channel}-volume`, "%", (value) =>
    audio.setLevel(channel, value / 100),
  );
}
bindRange("synth-brightness", "%", (value) => audio.setBrightness(value / 100));

function showPlayback(state: typeof playbackState, message: string) {
  playbackState = state;
  const ready = state === "ready";
  const playing = state === "playing";
  secondBar.disabled = !ready;
  play.textContent = ready ? "▶  Play groove" : "■  Stop";
  indicator.textContent = state.toUpperCase();
  indicator.classList.toggle("active", playing);
  timeline.setPlaying(playing);
  status.textContent = message;
}

play.addEventListener("click", async () => {
  const current = ++request;
  if (playbackState !== "ready") {
    transport.stop();
    showPlayback("ready", "Playback stopped.");
    return;
  }
  showPlayback("starting", "Starting audio…");
  try {
    await transport.start();
    if (current !== request) return;
    showPlayback("playing", "Playing locally on this device.");
  } catch {
    if (current !== request) return;
    showPlayback(
      "ready",
      "Audio could not start. Check your browser and try again.",
    );
  }
});
