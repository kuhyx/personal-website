import { navLinks } from "./nav";

describe("navLinks", () => {
  it.each([
    ["/", [true, false, false]],
    ["/apps", [false, true, false]],
    ["/blog", [false, false, true]],
    [null, [false, false, false]],
  ] as const)("marks the current section for %s", (current, expected) => {
    expect(navLinks(current).map((link) => link.current)).toEqual(expected);
  });

  it("links Home, Apps and Blog, in that order", () => {
    expect(navLinks(null).map((link) => [link.href, link.label])).toEqual([
      ["/", "Home"],
      ["/apps", "Apps"],
      ["/blog", "Blog"],
    ]);
  });
});
