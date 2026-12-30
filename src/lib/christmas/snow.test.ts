import { inPane, watchRatio } from "./snow";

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

describe("the real pixel ratio", () => {
  let look: ResizeObserverCallback;
  const observe = vi.fn();
  const disconnect = vi.fn();
  const seen = (real: number, css: number): ResizeObserverEntry[] => [
    {
      contentRect: { width: css },
      devicePixelContentBoxSize: [{ inlineSize: real }],
    } as unknown as ResizeObserverEntry,
  ];

  beforeEach(() => {
    observe.mockReset();
    disconnect.mockReset();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = observe;
        disconnect = disconnect;
        constructor(callback: ResizeObserverCallback) {
          look = callback;
        }
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("comes from the pixels the canvas covers, not from the window", () => {
    const told = vi.fn();
    const stop = watchRatio(document.body, told);
    look(seen(3830, 3830), {} as ResizeObserver);
    expect(told).toHaveBeenLastCalledWith(1);
    look(seen(780, 390), {} as ResizeObserver);
    expect(told).toHaveBeenLastCalledWith(2);
    stop();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it("stays unknown for a canvas that is not laid out", () => {
    const told = vi.fn();
    watchRatio(document.body, told);
    look(seen(0, 0), {} as ResizeObserver);
    expect(told).not.toHaveBeenCalled();
  });

  it("stays unknown in Safari, which does not know the box", () => {
    observe.mockImplementation(() => {
      throw new TypeError("no such box");
    });
    const told = vi.fn();
    watchRatio(document.body, told)();
    expect(told).not.toHaveBeenCalled();
    expect(disconnect).not.toHaveBeenCalled();
  });
});
