/**
 * The first star: the page darkens as the sun goes down over Warsaw, and at
 * sunset a star lights up over the name on the landing page.
 */

import { glyphButton, repeat } from "./dom";
import { darkness } from "./season";

const STAR = "M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z";

/** Follow the sky until `signal` aborts; `onStar` runs when the star is clicked. */
export function startSky(doc: Document, clock: () => Date, onStar: () => void, signal: AbortSignal): void {
  const root = doc.documentElement;
  const star = glyphButton(doc, "xmas-star", "First star", STAR);
  star.addEventListener("click", onStar);
  doc.querySelector(".hero")?.append(star);

  repeat(
    () => {
      const dark = darkness(clock());
      // The first sky is there at once; only a later change of it fades in.
      if (root.dataset.sky !== undefined) root.dataset.skyMoves = "";
      root.style.setProperty("--xmas-dark", `${(dark * 100).toFixed(1)}%`);
      root.dataset.sky = dark === 1 ? "night" : dark > 0 ? "dusk" : "day";
      star.hidden = dark < 1;
    },
    20_000,
    signal,
  );
  signal.addEventListener("abort", () => {
    root.style.removeProperty("--xmas-dark");
    delete root.dataset.sky;
    delete root.dataset.skyMoves;
  });
}
