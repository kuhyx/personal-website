import { MAX_DEPTH, Snowfall, makeSurface, type Flake } from "./snowfall";

const view = { width: 400, height: 300, scrollX: 0, scrollY: 0 };
const flake = (x: number, y: number): Flake => ({ x, y, radius: 2, speed: 100, phase: 0, drift: 0, loose: false });
const total = (depths: number[]): number => depths.reduce((sum, depth) => sum + depth, 0);

function withCard(): { snow: Snowfall; card: ReturnType<typeof makeSurface> } {
  const snow = new Snowfall(() => 0.5);
  const card = makeSurface(100, 100, 200);
  snow.surfaces = [card];
  return { snow, card };
}

describe("snowfall", () => {
  it("settles on a card and starts the flake again at the top", () => {
    const { snow, card } = withCard();
    snow.flakes = [flake(200, 99)];
    snow.step(0.05, view);
    expect(total(card.depths)).toBeGreaterThan(0);
    expect(snow.flakes).toHaveLength(1);
    expect(snow.flakes[0]?.y).toBeLessThan(0);
  });

  it("falls past beside the card, and off the bottom", () => {
    const { snow, card } = withCard();
    snow.flakes = [flake(20, 99), flake(350, 99), flake(50, 301)];
    snow.step(0.05, view);
    expect(total(card.depths)).toBe(0);
    expect(snow.flakes.map(({ y }) => Math.round(y))).toEqual([104, 104, -4]);
  });

  it("never drifts deeper than the limit, and slopes down at the ends", () => {
    const { snow, card } = withCard();
    for (let i = 0; i < 2000; i++) {
      snow.flakes = [flake(100 + (i % 200), 80)];
      snow.step(0.3, view);
    }
    expect(Math.max(...card.depths)).toBe(MAX_DEPTH);
    expect(card.depths[0]).toBeLessThanOrEqual(2);
  });

  it("brushes off only the snow under the cursor; that snow falls away for good", () => {
    const { snow, card } = withCard();
    card.depths.fill(8);
    snow.brush(200, 200, 100, view);
    expect(card.depths.every((depth) => depth === 8)).toBe(true);
    snow.brush(295, 98, 100, view);
    expect(card.depths.at(-1)).toBe(0);
    expect(card.depths[0]).toBe(8);
    expect(snow.flakes.length).toBeGreaterThan(0);
    snow.brush(295, 98, 100, view);
    snow.populate(3, view);
    expect(snow.flakes.filter(({ loose }) => !loose)).toHaveLength(3);
    for (let i = 0; i < 100; i++) snow.step(0.05, view);
    expect(snow.flakes).toHaveLength(3);
  });
});
