/**
 * The legend says animals talk at midnight on Christmas Eve. For that hour they
 * cross the bottom of the page one after another, talking in emoji.
 */

import { prefersStill, repeat, xmasNode } from "./dom";
import { isTalkingHour } from "./season";

/** Each animal and what it has to say. No words: textgate, and they are animals. */
export const ANIMALS: readonly (readonly [animal: string, lines: readonly string[]])[] = [
  ["🐄", ["🌿😋", "⭐👀", "🎄❓🌿"]],
  ["🐈", ["🐟❓", "🎁📦😻", "🎄🐾💥"]],
  ["🐕", ["🦴❤️", "🐈😤", "🚶❓🎾"]],
  ["🐑", ["🧣🫵❓", "🐑🐑🐑💤", "🌙✨"]],
];

/** How long one line stays up. */
export const LINE_MS = 3000;

/** Watch the clock until `signal` aborts, and let the animals out in their hour. */
export function startAnimals(doc: Document, clock: () => Date, signal: AbortSignal): void {
  const still = prefersStill(doc);
  let turn = 0;
  let line = 0;
  let walker: HTMLElement | null = null;

  const leave = (): void => {
    walker?.remove();
    walker = null;
    turn++;
    line = 0;
  };

  repeat(
    () => {
      const [animal, lines] = ANIMALS[turn % ANIMALS.length] ?? ["", []];
      if (walker !== null && (!isTalkingHour(clock()) || (still && line >= lines.length))) {
        leave();
        return;
      }
      if (!isTalkingHour(clock())) return;
      if (walker === null) {
        walker = xmasNode(doc, "div", "xmas-animal");
        walker.setAttribute("aria-hidden", "true");
        const speech = xmasNode(doc, "span", "card xmas-animal__speech");
        const body = xmasNode(doc, "span", "xmas-animal__body");
        body.textContent = animal;
        walker.append(speech, body);
        walker.addEventListener("animationend", leave);
        doc.body.append(walker);
      }
      const speech = walker.querySelector(".xmas-animal__speech");
      if (speech !== null) speech.textContent = lines[line % lines.length] ?? "";
      line++;
    },
    LINE_MS,
    signal,
  );
}
