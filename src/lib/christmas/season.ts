/**
 * When the Christmas event runs, and whether this visitor turned it off.
 *
 * The site is static, so the browser decides. Dates follow the Polish clock,
 * and dusk follows the real sun over Warsaw: on Christmas Eve the feast starts
 * once the first star is out (pierwsza gwiazdka).
 */

/** First and last day of the event as `MM-DD`: Christmas Eve to Three Kings. */
const FIRST_DAY = "12-24";
const LAST_DAY = "01-06";

const WARSAW = { latitude: 52.23, longitude: 21.01 } as const;

const POLISH_CLOCK = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

function polishTime(date: Date): { day: string; hour: string } {
  const parts = Object.fromEntries(POLISH_CLOCK.formatToParts(date).map(({ type, value }) => [type, value]));
  return { day: `${String(parts.month)}-${String(parts.day)}`, hour: String(parts.hour) };
}

/** Whether the event runs on `date`. The window spans New Year, hence the `||`. */
export function isSeason(date: Date): boolean {
  const { day } = polishTime(date);
  return day >= FIRST_DAY || day <= LAST_DAY;
}

/** The hour after midnight on Christmas Eve, when the legend lets animals talk. */
export function isTalkingHour(date: Date): boolean {
  const { day, hour } = polishTime(date);
  return day === "12-25" && hour === "00";
}

const RAD = Math.PI / 180;

/**
 * Degrees the sun stands above Warsaw's horizon (the Astronomical Almanac's
 * low-precision formula, good to a hundredth of a degree).
 */
export function sunElevation(date: Date): number {
  const days = date.getTime() / 86_400_000 - 10_957.5; // since noon UTC, 2000-01-01
  const anomaly = (357.528 + 0.9856003 * days) * RAD;
  const longitude =
    (280.46 + 0.9856474 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = 23.439 * RAD;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const siderealDegrees = (18.697374558 + 24.06570982441908 * days) * 15;
  const hourAngle = (siderealDegrees + WARSAW.longitude) * RAD - ascension;
  const latitude = WARSAW.latitude * RAD;
  return (
    Math.asin(
      Math.sin(latitude) * Math.sin(declination) +
        Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
    ) / RAD
  );
}

/** Dusk starts with the sun this high (about an hour before a December sunset). */
const DUSK_STARTS = 6;
/** Sunset: the upper edge of the disc meets the horizon, refraction included. */
const SUNSET = -0.833;

/** How dark it is over Warsaw: 0 by day, rising through dusk to 1 at sunset. */
export function darkness(date: Date): number {
  const fraction = (DUSK_STARTS - sunElevation(date)) / (DUSK_STARTS - SUNSET);
  return Math.min(1, Math.max(0, fraction));
}

/**
 * The event's clock. `?christmas=2026-12-24T16:00` starts it at that moment
 * instead of now, so any part can be looked at on any day.
 */
export function eventClock(search: string): () => Date {
  const start = Date.parse(new URLSearchParams(search).get("christmas") ?? "");
  const shift = Number.isNaN(start) ? 0 : start - Date.now();
  return () => new Date(Date.now() + shift);
}

const OFF_KEY = "christmas-off";

/** Whether this visitor turned the event off. Blocked storage counts as no. */
export function isOff(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) !== null;
  } catch {
    return false;
  }
}

/** Remember the choice; with storage blocked it lasts until the page closes. */
export function rememberOff(off: boolean): void {
  try {
    if (off) localStorage.setItem(OFF_KEY, "1");
    else localStorage.removeItem(OFF_KEY);
  } catch {
    // Turning the event off must work even where nothing can be stored.
  }
}
