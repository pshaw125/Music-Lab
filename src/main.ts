import { chainGrooves, combineGroove, grooves, roots, stepAt } from "./music";
import { Transport } from "./transport";
import { createTimeline } from "./timeline";
import { WebAudioOutput } from "./web-audio";
import "./style.css";

let selectedGroove = grooves[0];
let root = 2;
const audio = new WebAudioOutput();
const transport = new Transport(audio, (step) =>
  stepAt(step, root, selectedGroove),
);
const timeline = createTimeline(
  document.querySelector<HTMLElement>("#timeline")!,
  () => transport.position,
);
const groove = document.querySelector<HTMLSelectElement>("#groove")!;
const drums = document.querySelector<HTMLSelectElement>("#drum-pattern")!;
const synth = document.querySelector<HTMLSelectElement>("#synth-phrase")!;
const secondBar = document.querySelector<HTMLSelectElement>("#second-bar")!;
const grooveName = document.querySelector<HTMLElement>("#groove-name")!;
const tempo = document.querySelector<HTMLInputElement>("#tempo")!;
const tempoValue = document.querySelector<HTMLOutputElement>("#tempo-value")!;
const key = document.querySelector<HTMLSelectElement>("#key")!;
const play = document.querySelector<HTMLButtonElement>("#play")!;
const status = document.querySelector<HTMLElement>("#status")!;
const indicator = document.querySelector<HTMLElement>("#indicator")!;
let playing = false;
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
tempo.addEventListener("input", () => {
  transport.setTempo(Number(tempo.value));
  tempoValue.value = `${tempo.value} BPM`;
});
key.addEventListener("change", () => {
  root = Number(key.value);
});
for (const channel of ["drums", "synth"] as const) {
  const slider = document.querySelector<HTMLInputElement>(
    `#${channel}-volume`,
  )!;
  const value = document.querySelector<HTMLOutputElement>(
    `#${channel}-volume-value`,
  )!;
  const updateVolume = () => {
    audio.setLevel(channel, slider.valueAsNumber / 100);
    value.value = `${slider.value}%`;
  };
  slider.addEventListener("input", updateVolume);
  updateVolume();
}
const brightness =
  document.querySelector<HTMLInputElement>("#synth-brightness")!;
const brightnessValue = document.querySelector<HTMLOutputElement>(
  "#synth-brightness-value",
)!;
function updateBrightness() {
  audio.setBrightness(brightness.valueAsNumber / 100);
  brightnessValue.value = `${brightness.value}%`;
}
brightness.addEventListener("input", updateBrightness);
updateBrightness();
play.addEventListener("click", async () => {
  const current = ++request;
  if (playing) {
    transport.stop();
    timeline.setPlaying(false);
    playing = false;
    secondBar.disabled = false;
    play.textContent = "▶  Play groove";
    indicator.textContent = "READY";
    indicator.classList.remove("active");
    status.textContent = "Playback stopped.";
    return;
  }
  playing = true;
  secondBar.disabled = true;
  play.textContent = "■  Stop";
  status.textContent = "Starting audio…";
  try {
    await transport.start();
    if (current !== request) return;
    timeline.setPlaying(true);
    indicator.textContent = "PLAYING";
    indicator.classList.add("active");
    status.textContent = "Playing locally on this device.";
  } catch {
    if (current !== request) return;
    transport.stop();
    timeline.setPlaying(false);
    playing = false;
    secondBar.disabled = false;
    play.textContent = "▶  Play groove";
    status.textContent =
      "Audio could not start. Check your browser and try again.";
  }
});
