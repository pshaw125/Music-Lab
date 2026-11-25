import { AudioEngine } from "./audio";
import { roots } from "./music";
import "./style.css";

const engine = new AudioEngine();
const tempo = document.querySelector<HTMLInputElement>("#tempo")!;
const tempoValue = document.querySelector<HTMLOutputElement>("#tempo-value")!;
const key = document.querySelector<HTMLSelectElement>("#key")!;
const play = document.querySelector<HTMLButtonElement>("#play")!;
const status = document.querySelector<HTMLElement>("#status")!;
const indicator = document.querySelector<HTMLElement>("#indicator")!;
let playing = false;
let request = 0;

roots.forEach((root, index) =>
  key.add(new Option(`${root} minor`, String(index))),
);
key.value = "2";
tempo.addEventListener("input", () => {
  engine.setTempo(Number(tempo.value));
  tempoValue.value = `${tempo.value} BPM`;
});
key.addEventListener("change", () => engine.setRoot(Number(key.value)));
play.addEventListener("click", async () => {
  const current = ++request;
  if (playing) {
    engine.stop();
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
    await engine.start();
    if (current !== request) return;
    indicator.textContent = "PLAYING";
    indicator.classList.add("active");
    status.textContent = "Playing locally on this device.";
  } catch {
    if (current !== request) return;
    engine.stop();
    playing = false;
    play.textContent = "▶  Play groove";
    status.textContent =
      "Audio could not start. Check your browser and try again.";
  }
});
