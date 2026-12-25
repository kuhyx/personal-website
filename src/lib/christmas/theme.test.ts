import { readFileSync } from "node:fs";

// The night sky repaints the page; it has to use the shared layer's token names,
// or a light-scheme visitor gets dark text and white cards on a night sky.
describe("night sky theme", () => {
  const css = readFileSync("src/lib/christmas/christmas.css", "utf8");
  const night = /^html\[data-sky="night"\] \{([^}]*)\}/m.exec(css)?.[1] ?? "";

  it.each(["--bg", "--surface-1", "--surface-2", "--border", "--text", "--text-muted", "--accent", "--accent-text"])(
    "overrides %s",
    (token) => {
      expect(night).toContain(`${token}:`);
    },
  );

  it("fades no page that has just opened", () => {
    const fading = [...css.matchAll(/^([^{}\n]+) \{[^{}]*\btransition:/gm)].map(([, selector]) => selector);
    expect(fading.filter((selector) => /\bbody\b/.test(selector ?? ""))).toEqual([
      "html[data-sky-moves] body",
      "html[data-sky-moves] body::before",
    ]);
  });
});
