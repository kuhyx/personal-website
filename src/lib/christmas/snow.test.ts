import { inPane } from "./snow";

function place(selector: string, top: number, bottom: number): Element {
  const node = document.querySelector(selector);
  if (node === null) throw new Error(`no ${selector}`);
  node.getBoundingClientRect = () => ({ top, bottom }) as DOMRect;
  return node;
}

describe("snow in a pane that scrolls", () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<section class="projects"><i class="project-card"></i></section><i class="app-card"></i>';
    place(".projects", 100, 800);
  });

  it("lies only on the cards in sight", () => {
    expect(inPane(place(".project-card", 300, 500))).toBe(true);
    expect(inPane(place(".project-card", 40, 240))).toBe(false);
    expect(inPane(place(".project-card", 900, 1100))).toBe(false);
  });

  it("lies on every card of a page without panes", () => {
    expect(inPane(place(".app-card", 2000, 2200))).toBe(true);
  });
});
