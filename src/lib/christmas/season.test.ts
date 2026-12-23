import { darkness, eventClock, isOff, isSeason, isTalkingHour, rememberOff } from "./season";

const at = (iso: string): Date => new Date(iso);

describe("season", () => {
  it("runs from Christmas Eve to Three Kings on the Polish clock", () => {
    expect(isSeason(at("2026-12-23T22:59:00Z"))).toBe(false);
    expect(isSeason(at("2026-12-23T23:00:00Z"))).toBe(true);
    expect(isSeason(at("2027-01-06T22:59:00Z"))).toBe(true);
    expect(isSeason(at("2027-01-06T23:00:00Z"))).toBe(false);
  });

  it("lets animals talk for the hour after midnight on Christmas Eve", () => {
    expect(isTalkingHour(at("2026-12-24T22:59:00Z"))).toBe(false);
    expect(isTalkingHour(at("2026-12-24T23:00:00Z"))).toBe(true);
    expect(isTalkingHour(at("2026-12-25T00:00:00Z"))).toBe(false);
  });

  it("gets dark at Warsaw's sunset, 15:27 on Christmas Eve", () => {
    expect(darkness(at("2026-12-24T11:00:00Z"))).toBe(0);
    expect(darkness(at("2026-12-24T14:00:00Z"))).toBeGreaterThan(0.3);
    expect(darkness(at("2026-12-24T14:22:00Z"))).toBeLessThan(1);
    expect(darkness(at("2026-12-24T14:32:00Z"))).toBe(1);
  });
});

describe("clock", () => {
  it("starts at ?christmas= and otherwise tells the time", () => {
    vi.useFakeTimers({ now: at("2026-07-01T00:00:00Z") });
    const pretend = eventClock("?christmas=2026-12-24T16:00:00Z");
    vi.advanceTimersByTime(1000);
    expect(pretend().toISOString()).toBe("2026-12-24T16:00:01.000Z");
    expect(eventClock("?christmas=soon")().toISOString()).toBe("2026-07-01T00:00:01.000Z");
    expect(eventClock("")().toISOString()).toBe("2026-07-01T00:00:01.000Z");
  });
});

describe("off switch memory", () => {
  it("remembers off, and forgets it when turned back on", () => {
    expect(isOff()).toBe(false);
    rememberOff(true);
    expect(isOff()).toBe(true);
    rememberOff(false);
    expect(isOff()).toBe(false);
  });

  it("survives blocked storage", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(isOff()).toBe(false);
    expect(() => { rememberOff(true); }).not.toThrow();
    vi.unstubAllGlobals();
  });
});
