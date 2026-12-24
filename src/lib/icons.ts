/**
 * Draws the site's glyphs (`glyphs.ts`): by name in the `.astro` components,
 * by path in the browser-side DOM code, so its bundle drops the unused ones.
 */

import * as glyphs from "./glyphs";

/** A glyph the site can draw. */
export type IconName = keyof typeof glyphs;

/** The SVG path data for `name`. */
export function iconPath(name: IconName): string {
  return glyphs[name];
}

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * A decorative `<svg class="icon">` for the glyph `d`, built with DOM calls.
 *
 * It is `aria-hidden`: the element that carries it (link, heading, alert)
 * holds the spoken label, so a reader hears the words once.
 */
export function iconElement(doc: Document, d: string): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = doc.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}
