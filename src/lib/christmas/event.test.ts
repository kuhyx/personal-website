import { visibleWords } from "../../test/visible-words";
import type { Project } from "../github";
import { startAnimals } from "./animals";
import { startChristmas } from "./event";
import { withHat } from "./hat";
import { hang, openTree, rowSizes } from "./tree";

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"></svg>';
const PAGE = `<nav class="site-nav"><svg class="site-nav__mark"></svg></nav>
  <header class="hero"><h1></h1></header><h2 id="projects-heading"></h2><article class="project-card"></article>
  <template id="xmas-table"><svg></svg></template>`;
const repo = (name: string, language: string): Project => ({
  name, description: null, languages: [language], stars: 0, pushedAt: "2026-12-23T00:00:00Z",
  url: `https://github.com/kuhyx/${name}`, homepage: null, topics: [],
});
const REPOS = [repo("newest", "Dart"), repo("second", "Python"), repo("third", "Zig")];

let still = false;
let frames: FrameRequestCallback[] = [];
let off = new AbortController();
const pen = Object.fromEntries(
  ["beginPath", "moveTo", "arc", "fill", "quadraticCurveTo", "lineTo", "stroke", "clearRect", "scale"].map((name) => [name, vi.fn()]),
);

beforeEach(() => {
  still = false;
  frames = [];
  off = new AbortController();
  document.head.innerHTML = '<link rel="icon" type="image/svg+xml" href="/logo/favicon.svg">';
  document.body.innerHTML = PAGE;
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: still }));
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => frames.push(draw));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(ICON))));
  HTMLCanvasElement.prototype.getContext = vi.fn(() => pen) as never;
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = function close() { this.dispatchEvent(new Event("close")); };
});

afterEach(() => {
  off.abort();
  vi.unstubAllGlobals();
});

const at = (iso: string) => (): Date => new Date(iso);
const NIGHT = at("2026-12-24T17:00:00Z");
const get = (selector: string): HTMLElement => {
  const node = document.querySelector<HTMLElement>(selector);
  if (node === null) throw new Error(`no ${selector}`);
  return node;
};

describe("the event", () => {
  it("dresses the page, and one abort puts everything back at once", async () => {
    const before = document.documentElement.outerHTML;
    startChristmas(document, NIGHT, off.signal);
    await vi.advanceTimersByTimeAsync(10);
    frames.shift()?.(16);
    window.dispatchEvent(new MouseEvent("pointermove", { clientX: 5, clientY: 5 }));
    for (const part of [".xmas-star", ".xmas-hat", ".xmas-tree-button", ".xmas-table svg", ".xmas-snow"]) get(part);
    expect(document.documentElement.dataset.sky).toBe("night");
    expect(get('link[rel="icon"]').getAttribute("href")).toContain("data:image/svg+xml");
    expect(visibleWords(document.body, [])).toEqual([]);

    off.abort();
    expect(frames).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    get('link[rel="icon"]').setAttribute("href", "/logo/favicon.svg");
    document.documentElement.removeAttribute("style");
    expect(document.documentElement.outerHTML).toBe(before);
  });

  it("grows the repo tree from a click on the star, and the switch closes it", async () => {
    startChristmas(document, NIGHT, off.signal);
    get(".xmas-star").click();
    await vi.advanceTimersByTimeAsync(10);
    get(".xmas-tree");
    off.abort();
    expect(document.querySelector(".xmas-tree")).toBeNull();
  });

  it("does nothing when turned off before it loaded", () => {
    off.abort();
    startChristmas(document, NIGHT, off.signal);
    expect(document.querySelector("[data-xmas]")).toBeNull();
  });

  it("opens on the night at once, and fades only when the sky changes later", async () => {
    const root = document.documentElement;
    startChristmas(document, NIGHT, off.signal);
    expect(root.dataset.sky).toBe("night");
    expect(root.dataset.skyMoves).toBeUndefined();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(root.dataset.skyMoves).toBe("");
    off.abort();
    expect(root.dataset.skyMoves).toBeUndefined();
  });

  it("shows no star by day, and no snow to visitors who want less motion", () => {
    still = true;
    startChristmas(document, at("2026-12-24T11:00:00Z"), off.signal);
    expect(get(".xmas-star").hidden).toBe(true);
    expect(document.querySelector(".xmas-snow")).toBeNull();
  });
});

describe("repo tree", () => {
  it("hangs every repo, newest on top, and names the one under the cursor", async () => {
    await openTree(document, () => Promise.resolve(REPOS));
    await openTree(document, () => Promise.resolve(REPOS));
    expect(document.querySelectorAll(".xmas-tree")).toHaveLength(1);
    const links = [...document.querySelectorAll(".xmas-tree a")];
    expect(links.map((link) => link.getAttribute("href"))).toEqual(REPOS.map(({ url }) => url));
    links[1]?.dispatchEvent(new Event("mouseenter"));
    expect(get(".xmas-tree__caption").textContent).toBe("second");
    get(".xmas-tree__close").click();
    expect(document.querySelector(".xmas-tree")).toBeNull();
  });

  it("stays a plain tree when GitHub fails, and closes on a click outside", async () => {
    await openTree(document, () => Promise.reject(new Error("offline")));
    expect(document.querySelector(".xmas-tree a")).toBeNull();
    get(".xmas-tree").click();
    expect(document.querySelector(".xmas-tree")).toBeNull();
  });

  it("fits any number of repos without baubles touching", () => {
    expect(rowSizes(7)).toEqual([2, 3, 2]);
    expect(hang([])).toEqual([]);
    const balls = hang(Array.from({ length: 99 }, (_, i) => repo(String(i), "C")));
    expect(balls).toHaveLength(99);
    for (const a of balls) for (const b of balls) {
      if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.radius + b.radius - 0.01);
    }
  });
});

describe("animals", () => {
  it("come out at midnight, take turns, and go home after an hour", () => {
    let now = "2026-12-24T22:59:58Z";
    startAnimals(document, () => new Date(now), off.signal);
    expect(document.querySelector(".xmas-animal")).toBeNull();
    now = "2026-12-24T23:00:01Z";
    vi.advanceTimersByTime(3000);
    expect(get(".xmas-animal__body").textContent).toBe("🐄");
    get(".xmas-animal").dispatchEvent(new Event("animationend"));
    vi.advanceTimersByTime(3000);
    expect(get(".xmas-animal__body").textContent).toBe("🐈");
    now = "2026-12-25T00:00:00Z";
    vi.advanceTimersByTime(3000);
    expect(document.querySelector(".xmas-animal")).toBeNull();
  });
});

it("draws the hat inside the icon", () => {
  expect(withHat(ICON)).toMatch(/<g transform.*<\/g><\/svg>$/);
});
