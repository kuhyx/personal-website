/**
 * Logic behind the Final Fantasy VII menu easter egg (components/ff7-menu.astro):
 * the Konami code matcher, the touch-swipe stand-in for it, and the few
 * numbers the menu derives from cv.json. The look comes from the fan-made
 * `@bruceblay/materia-ui-css` (MIT), and it only loads once the code is entered.
 */

/** ↑ ↑ ↓ ↓ ← → ← → B A */
export const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;

function normalise(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

/**
 * Feed one key; returns the new progress. `KONAMI.length` means unlocked.
 * A wrong key restarts the match, but an extra ↑ while two ↑ are in keeps
 * the two, so "↑ ↑ ↑ ↓ ↓ …" still works.
 */
export function konamiStep(progress: number, key: string): number {
  const pressed = normalise(key);
  if (pressed === KONAMI[progress]) return progress + 1;
  if (pressed !== "ArrowUp") return 0;
  return progress === 2 ? 2 : 1;
}

/**
 * Phones have no arrow keys: a swipe stands for an arrow, and a tap stands
 * for whichever of B or A the code wants next.
 */
export function swipeKey(dx: number, dy: number, progress: number, threshold = 30): string {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) {
    return KONAMI[progress] === "a" ? "a" : "b";
  }
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "ArrowRight" : "ArrowLeft";
  return dy > 0 ? "ArrowDown" : "ArrowUp";
}

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

/**
 * The hero's level: whole years since the first job started, and how far
 * into the next one they are (the EXP gauge), in percent.
 */
export function heroLevel(starts: readonly string[], now: Date): { level: number; expPercent: number } {
  const first = Math.min(...starts.map((start) => Date.parse(`${start}-01T00:00:00Z`)));
  const years = Math.max(0, (now.getTime() - first) / YEAR_MS);
  const level = Math.floor(years);
  return { level, expPercent: Math.round((years - level) * 100) };
}

/** A cv.json skill value ("**TypeScript**, JavaScript") as plain names. */
export function plainList(markdown: string): string[] {
  return markdown
    .replaceAll("**", "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

/** FF7's play-time clock, as H:MM:SS. */
export function playTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
