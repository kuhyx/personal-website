/**
 * The snow itself, as plain numbers: flakes that fall, drifts that build up on
 * surfaces, and a brush that sweeps a drift away. `snow.ts` draws it.
 *
 * Flakes live in viewport coordinates and surfaces in page coordinates, so a
 * scroll moves the cards past the snow without dropping flakes on them.
 */

/** Width of one drift column, in px. */
export const COLUMN = 4;
/** How deep a drift can get, in px. */
export const MAX_DEPTH = 13;

/** How much one flake adds to the column it hits and to the ones beside it. */
const SPREAD = [0.15, 0.35, 0.6, 0.75, 0.8, 0.75, 0.6, 0.35, 0.15] as const;
const BRUSH_RADIUS = 18;

/** The top edge of a card, and the snow lying on it. */
export interface Surface {
  left: number;
  top: number;
  depths: number[];
}

export interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  phase: number;
  /** Sideways push in px/s; only brushed-off snow has one. */
  drift: number;
  /** Brushed-off snow falls past every surface and never comes back. */
  loose: boolean;
}

export interface View {
  width: number;
  height: number;
  scrollX: number;
  scrollY: number;
}

export function makeSurface(left: number, top: number, width: number): Surface {
  return { left, top, depths: new Array<number>(Math.max(1, Math.floor(width / COLUMN))).fill(0) };
}

/** The column of `surface` under page position `x`, or -1 beside it. */
function columnAt(surface: Surface, x: number): number {
  const column = Math.floor((x - surface.left) / COLUMN);
  return column < surface.depths.length ? Math.max(-1, column) : -1;
}

/** The deepest a column may be: drifts slope down towards both ends. */
function limit(surface: Surface, column: number): number {
  const fromEdge = Math.min(column + 1, surface.depths.length - column);
  return Math.min(MAX_DEPTH, fromEdge * 2);
}

function land(surface: Surface, column: number, radius: number): void {
  SPREAD.forEach((share, index) => {
    const at = column + index - (SPREAD.length - 1) / 2;
    const depth = surface.depths[at];
    if (depth !== undefined) {
      surface.depths[at] = Math.min(limit(surface, at), depth + share * radius);
    }
  });
}

export class Snowfall {
  flakes: Flake[] = [];
  surfaces: Surface[] = [];
  readonly #random: () => number;

  constructor(random: () => number = Math.random) {
    this.#random = random;
  }

  /** Keep `count` falling flakes; new ones start anywhere in the view. */
  populate(count: number, view: View): void {
    const falling = this.flakes.filter((flake) => !flake.loose).slice(0, count);
    while (falling.length < count) {
      falling.push(this.#flake(this.#random() * view.width, this.#random() * view.height));
    }
    this.flakes = [...falling, ...this.flakes.filter((flake) => flake.loose)];
  }

  #flake(x: number, y: number): Flake {
    const radius = 1 + this.#random() * 2;
    return { x, y, radius, speed: 22 + radius * 16, phase: this.#random() * 6.28, drift: 0, loose: false };
  }

  /** Move everything `seconds` on. */
  step(seconds: number, view: View): void {
    this.flakes = this.flakes.flatMap((flake) => {
      const from = flake.y + view.scrollY;
      flake.phase += seconds;
      flake.y += flake.speed * seconds;
      flake.x += (Math.sin(flake.phase) * 12 + flake.drift) * seconds;
      if (!flake.loose) flake.x = (flake.x + view.width) % view.width;
      const gone = flake.y > view.height + flake.radius || this.#settles(flake, from, view);
      if (!gone) return [flake];
      return flake.loose ? [] : [this.#flake(this.#random() * view.width, -4)];
    });
  }

  /** Whether `flake` reached a surface on this step; if so its snow joins the drift. */
  #settles(flake: Flake, from: number, view: View): boolean {
    if (flake.loose) return false;
    const x = flake.x + view.scrollX;
    const y = flake.y + view.scrollY;
    for (const surface of this.surfaces) {
      const column = columnAt(surface, x);
      const depth = surface.depths[column];
      if (depth === undefined) continue;
      const snowTop = surface.top - depth;
      if (from < snowTop && y >= snowTop) {
        land(surface, column, flake.radius);
        return true;
      }
    }
    return false;
  }

  /**
   * Sweep the snow near viewport position (`x`, `y`), throwing it `push` px/s
   * sideways.
   */
  brush(x: number, y: number, push: number, view: View): void {
    const pageX = x + view.scrollX;
    const pageY = y + view.scrollY;
    for (const surface of this.surfaces) {
      if (pageY < surface.top - MAX_DEPTH - 6 || pageY > surface.top + BRUSH_RADIUS) continue;
      const first = Math.floor((pageX - BRUSH_RADIUS - surface.left) / COLUMN);
      const last = Math.floor((pageX + BRUSH_RADIUS - surface.left) / COLUMN);
      for (let column = Math.max(0, first); column <= last; column++) {
        const depth = surface.depths[column];
        if (depth === undefined) break;
        surface.depths[column] = 0;
        if (depth < 1.5) continue;
        this.flakes.push({
          ...this.#flake(surface.left + column * COLUMN - view.scrollX, surface.top - depth - view.scrollY),
          speed: 60 + this.#random() * 90,
          drift: push * (0.4 + this.#random() * 0.6),
          loose: true,
        });
      }
    }
  }
}
