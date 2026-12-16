import { KONAMI, heroLevel, konamiStep, plainList, playTime, swipeKey } from "./ff7-menu";

function feed(keys: readonly string[]): number {
  return keys.reduce((progress, key) => konamiStep(progress, key), 0);
}

describe("konamiStep", () => {
  it("unlocks on the full code", () => {
    expect(feed(KONAMI)).toBe(KONAMI.length);
  });

  it("takes B and A in either case", () => {
    expect(feed([...KONAMI.slice(0, 8), "B", "A"])).toBe(KONAMI.length);
  });

  it("restarts on a wrong key", () => {
    expect(feed(["ArrowUp", "ArrowUp", "ArrowDown", "x"])).toBe(0);
  });

  it("keeps two ups when a third comes in", () => {
    expect(feed(["ArrowUp", "ArrowUp", "ArrowUp", ...KONAMI.slice(2)])).toBe(KONAMI.length);
  });

  it("starts over from one up after a late wrong up", () => {
    expect(feed(["ArrowUp", "ArrowUp", "ArrowDown", "ArrowUp"])).toBe(1);
  });
});

describe("swipeKey", () => {
  it("maps swipes to arrows", () => {
    expect(swipeKey(0, -80, 0)).toBe("ArrowUp");
    expect(swipeKey(0, 80, 0)).toBe("ArrowDown");
    expect(swipeKey(-80, 5, 0)).toBe("ArrowLeft");
    expect(swipeKey(80, 5, 0)).toBe("ArrowRight");
  });

  it("maps a tap to the letter the code wants next", () => {
    expect(swipeKey(2, 2, 8)).toBe("b");
    expect(swipeKey(2, 2, 9)).toBe("a");
  });
});

describe("heroLevel", () => {
  it("counts whole years since the first job and the rest as EXP", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    expect(heroLevel(["2024-06", "2021-12"], now)).toEqual({ level: 4, expPercent: 50 });
  });

  it("never goes below zero", () => {
    expect(heroLevel(["2030-01"], new Date("2026-01-01T00:00:00Z"))).toEqual({ level: 0, expPercent: 0 });
  });
});

describe("plainList", () => {
  it("strips bold marks and splits on commas", () => {
    expect(plainList("**TypeScript**, JavaScript, C++")).toEqual(["TypeScript", "JavaScript", "C++"]);
  });
});

describe("playTime", () => {
  it("formats like the FF7 clock", () => {
    expect(playTime(3_723_000)).toBe("1:02:03");
    expect(playTime(-5)).toBe("0:00:00");
  });
});
