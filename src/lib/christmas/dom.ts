/**
 * Node builders for the Christmas event. Every node they make carries
 * `data-xmas`, and turning the event off removes whatever carries it.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

export function xmasNode<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  className: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  node.className = className;
  node.dataset.xmas = "";
  return node;
}

export function svgNode<K extends keyof SVGElementTagNameMap>(
  doc: Document,
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
  ...children: readonly Node[]
): SVGElementTagNameMap[K] {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, String(value));
  }
  node.append(...children);
  return node;
}

/** A button that shows only the glyph `path`; `label` is spoken and is the hover title. */
export function glyphButton(doc: Document, className: string, label: string, path: string): HTMLButtonElement {
  const button = xmasNode(doc, "button", `icon-btn ${className}`);
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(
    svgNode(doc, "svg", { class: "icon", viewBox: "0 0 24 24", "aria-hidden": "true" }, svgNode(doc, "path", { d: path })),
  );
  return button;
}

/** Whether the visitor asked their system for less motion. */
export function prefersStill(doc: Document): boolean {
  return doc.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches === true;
}

/** Run `tick` now and every `ms` until `signal` aborts. */
export function repeat(tick: () => void, ms: number, signal: AbortSignal): void {
  tick();
  const timer = setInterval(tick, ms);
  signal.addEventListener("abort", () => {
    clearInterval(timer);
  });
}
