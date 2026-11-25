import { grooves, roots, stepAt } from "./music";
import { Transport } from "./transport";
import { WebAudioOutput } from "./web-audio";
import "./style.css";

let selectedGroove = grooves[0];
let root = 2;
const transport = new Transport(new WebAudioOutput(), (step) =>
  stepAt(step, root, selectedGroove),
);
const groove = document.querySelector<HTMLSelectElement>("#groove")!;
const grooveName = document.querySelector<HTMLElement>("#groove-name")!;
const tempo = document.querySelector<HTMLInputElement>("#tempo")!;
const tempoValue = document.querySelector<HTMLOutputElement>("#tempo-value")!;
const key = document.querySelector<HTMLSelectElement>("#key")!;
const play = document.querySelector<HTMLButtonElement>("#play")!;
const status = document.querySelector<HTMLElement>("#status")!;
const indicator = document.querySelector<HTMLElement>("#indicator")!;
let playing = false;
let request = 0;

grooves.forEach(({ name }, index) =>
  groove.add(new Option(name, String(index))),
);
function selectGroove() {
  selectedGroove = grooves[groove.selectedIndex] ?? grooves[0];
  grooveName.textContent = selectedGroove.name;
}
selectGroove();
groove.addEventListener("change", selectGroove);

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
play.addEventListener("click", async () => {
  const current = ++request;
  if (playing) {
    transport.stop();
    playing = false;
    play.textContent = "▶  Play groove";
    indicator.textContent = "READY";
    indicator.classList.remove("active");
    status.textContent = "Playback stopped.";
    return;
  }
  playing = true;
  play.textContent = "■  Stop";
  status.textContent = "Starting audio…";
  try {
    await transport.start();
    if (current !== request) return;
    indicator.textContent = "PLAYING";
    indicator.classList.add("active");
    status.textContent = "Playing locally on this device.";
  } catch {
    if (current !== request) return;
    transport.stop();
    playing = false;
    play.textContent = "▶  Play groove";
    status.textContent =
      "Audio could not start. Check your browser and try again.";
  }
});
