import type { Groove } from "./music";
import { stepsPerBeat } from "./transport";

const beatsPerBar = 4;
const stepsPerBar = stepsPerBeat * beatsPerBar;
const lanes = [
  { label: "Kick", key: "kick" },
  { label: "Snare", key: "snare" },
  { label: "Hi-hat", key: "hat" },
  { label: "Synth", key: "riff" },
] as const;

export function createTimeline(
  container: HTMLElement,
  readPosition: () => number | null,
) {
  const labels = document.createElement("div");
  labels.className = "timeline-labels";
  labels.setAttribute("aria-hidden", "true");
  const tracks = document.createElement("div");
  tracks.className = "timeline-tracks";
  const ruler = document.createElement("div");
  ruler.className = "timeline-ruler";
  ruler.setAttribute("aria-hidden", "true");
  const playhead = document.createElement("div");
  playhead.className = "playhead";
  playhead.setAttribute("aria-hidden", "true");
  tracks.append(ruler, playhead);
  container.replaceChildren(labels, tracks);

  const rows = lanes.map(({ label }) => {
    const name = document.createElement("span");
    name.textContent = label;
    labels.append(name);
    const row = document.createElement("div");
    row.className = "timeline-row";
    row.setAttribute("role", "img");
    tracks.append(row);
    return row;
  });

  let length = 0;
  let frame: number | null = null;

  function draw() {
    const position = readPosition();
    playhead.classList.toggle("moving", position !== null);
    const offset =
      position === null || length === 0 ? 0 : (position % length) / length;
    playhead.style.left = `${offset * 100}%`;
  }

  function animate() {
    draw();
    frame = requestAnimationFrame(animate);
  }

  return {
    setGroove(groove: Groove) {
      length = groove.riff.length;
      tracks.style.setProperty("--steps", String(length));
      ruler.replaceChildren();
      tracks.classList.toggle("multi-bar", length > stepsPerBar);
      for (let step = 0; step < length; step += stepsPerBeat) {
        const beat = document.createElement("span");
        beat.textContent =
          length > stepsPerBar
            ? `${Math.floor(step / stepsPerBar) + 1}.${((step / stepsPerBeat) % beatsPerBar) + 1}`
            : String(step / stepsPerBeat + 1);
        beat.style.gridColumn = `${step + 1} / span ${Math.min(stepsPerBeat, length - step)}`;
        ruler.append(beat);
      }
      lanes.forEach(({ label, key }, index) => {
        const row = rows[index]!;
        const hits: number[] = [];
        const cells = Array.from({ length }, (_, step) => {
          const active =
            key === "riff"
              ? groove.riff[step] !== null
              : groove[key].includes(step);
          const cell = document.createElement("span");
          cell.classList.toggle("beat-start", step % stepsPerBeat === 0);
          cell.classList.toggle(
            "bar-start",
            step > 0 && step % stepsPerBar === 0,
          );
          if (active) {
            cell.classList.add("event", `event-${key}`);
            hits.push(step + 1);
          }
          return cell;
        });
        row.setAttribute(
          "aria-label",
          hits.length
            ? `${label} on steps ${hits.join(", ")}`
            : `${label}, no events`,
        );
        row.replaceChildren(...cells);
      });
      draw();
    },
    setPlaying(playing: boolean) {
      if (playing && frame === null) animate();
      if (!playing && frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
        draw();
      }
    },
  };
}
