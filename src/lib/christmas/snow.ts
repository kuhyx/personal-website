/** Draws `snowfall.ts` on a see-through canvas over the page, and feeds it the cursor. */

import { prefersStill, xmasNode } from "./dom";
import { COLUMN, Snowfall, makeSurface, type Surface, type View } from "./snowfall";

/** What snow can lie on: project and app cards, jobs, blog entries, the CV button. */
const LEDGES = ".project-card, .app-card, .experience, .blog__entry, .cv__download";
/** Snow starts this far in from a card's edge, clear of its round corner. */
const INSET = 5;
/** One flake per this many square px of view, up to a cap: light snow, not a storm. */
const AREA_PER_FLAKE = 13_000;
const MAX_FLAKES = 110;

function drawFlakes(pen: CanvasRenderingContext2D, snowfall: Snowfall): void {
  pen.beginPath();
  for (const { x, y, radius } of snowfall.flakes) {
    pen.moveTo(x + radius, y);
    pen.arc(x, y, radius, 0, Math.PI * 2);
  }
  pen.fill();
}

function drawDrift(pen: CanvasRenderingContext2D, surface: Surface, view: View): void {
  const top = surface.top - view.scrollY;
  if (top < 0 || top > view.height + 20 || surface.depths.every((depth) => depth === 0)) return;
  let x = surface.left - view.scrollX;
  pen.beginPath();
  pen.moveTo(x, top + 1);
  for (const depth of surface.depths) {
    pen.quadraticCurveTo(x, top - depth, x + COLUMN / 2, top - depth);
    x += COLUMN;
  }
  pen.lineTo(x, top + 1);
  pen.fill();
  pen.stroke();
}

/** Whether a ledge is in sight in its pane: on a wide home page the projects and the CV scroll on their own. */
export function inPane(ledge: Element): boolean {
  const pane = ledge.closest(".projects, .cv")?.getBoundingClientRect();
  const { top } = ledge.getBoundingClientRect();
  return pane === undefined || (top >= pane.top && top <= pane.bottom);
}

/**
 * Real pixels per CSS px of the canvas, once the browser says how many it covers. LibreWolf hides its ratio: it
 * says 2 on a 4K screen of ratio 1, and four times the pixels made the page jerk. Safari never says: `undefined`.
 */
export function watchRatio(canvas: Element, told: (ratio: number) => void): () => void {
  try {
    const observer = new ResizeObserver((entries) => {
      const entry = entries.at(-1);
      const ratio = Number(entry?.devicePixelContentBoxSize[0]?.inlineSize) / Number(entry?.contentRect.width);
      if (ratio > 0 && Number.isFinite(ratio)) told(ratio);
    });
    observer.observe(canvas, { box: "device-pixel-content-box" });
    return () => {
      observer.disconnect();
    };
  } catch {
    // Safari does not know this box; the ratio of the window is true there.
    return () => undefined;
  }
}

/** Let it snow until `signal` aborts; not at all for visitors who want less motion. */
export function startSnow(doc: Document, signal: AbortSignal): void {
  const win = doc.defaultView;
  const canvas = xmasNode(doc, "canvas", "xmas-snow");
  const pen = canvas.getContext("2d");
  if (win === null || pen === null || prefersStill(doc)) return;
  canvas.setAttribute("aria-hidden", "true");
  doc.body.append(canvas);

  const snowfall = new Snowfall();
  let ledges = new Map<Element, Surface>();
  let ratio: number | undefined;
  const view = (): View => ({
    width: win.innerWidth,
    height: win.innerHeight,
    scrollX: win.scrollX,
    scrollY: win.scrollY,
  });

  /** Fit the canvas, the flake count and the surfaces to the page as it is now. */
  const measure = (): void => {
    const { width, height, scrollX, scrollY } = view();
    const scale = Math.min(2, ratio ?? win.devicePixelRatio);
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      pen.scale(scale, scale);
    }
    const colours = win.getComputedStyle(canvas);
    pen.fillStyle = colours.getPropertyValue("--xmas-snow");
    pen.strokeStyle = colours.getPropertyValue("--xmas-snow-edge");
    snowfall.populate(Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE)), view());

    const seen = new Map<Element, Surface>();
    for (const ledge of doc.querySelectorAll(LEDGES)) {
      const box = ledge.getBoundingClientRect();
      const fresh = makeSurface(box.left + scrollX + INSET, box.top + scrollY, box.width - INSET * 2);
      const known = ledges.get(ledge);
      // The same card, only moved, keeps its snow; a resized one starts clean.
      if (known?.depths.length === fresh.depths.length) fresh.depths = known.depths;
      seen.set(ledge, fresh);
    }
    ledges = seen;
    snowfall.surfaces = [...seen].filter(([ledge]) => inPane(ledge)).map(([, surface]) => surface);
  };

  let measured = -Infinity;
  const unwatch = watchRatio(canvas, (real) => {
    ratio = real;
    measured = -Infinity;
  });
  let previous = 0;
  let frame = 0;
  const draw = (time: number): void => {
    // Once a second is enough to notice cards that loaded, moved or changed colour.
    if (time - measured > 1000) {
      measure();
      measured = time;
    }
    const now = view();
    snowfall.step(Math.min(0.05, (time - previous) / 1000), now);
    previous = time;
    pen.clearRect(0, 0, now.width, now.height);
    drawFlakes(pen, snowfall);
    for (const surface of snowfall.surfaces) drawDrift(pen, surface, now);
    frame = win.requestAnimationFrame(draw);
  };
  frame = win.requestAnimationFrame(draw);
  signal.addEventListener("abort", () => {
    win.cancelAnimationFrame(frame);
    unwatch();
  });

  // A pane that scrolls moves its cards but not the page: measure on the next frame.
  const paneScrolled = ({ target }: Event): void => {
    if (target !== doc) measured = -Infinity;
  };
  win.addEventListener("scroll", paneScrolled, { capture: true, passive: true, signal });

  const sweep = (event: PointerEvent): void => {
    snowfall.brush(event.clientX, event.clientY, Math.max(-200, Math.min(200, event.movementX * 25)), view());
  };
  win.addEventListener("pointermove", sweep, { passive: true, signal });
  win.addEventListener("pointerdown", sweep, { passive: true, signal });
}
