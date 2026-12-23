/** A Santa hat on the logo: over the header mark, and drawn into the tab icon. */

import { svgNode, xmasNode } from "./dom";

/** The hat in a 100x100 box, as markup, since the tab icon is patched as text. */
const HAT =
  '<path fill="#c8202f" d="M13 72C17 38 38 10 66 12C86 14 96 34 94 54L82 58C80 46 76 42 71 43C76 52 80 62 82 72Z"/>' +
  '<rect x="5" y="66" width="86" height="20" rx="10" fill="#fff"/>' +
  '<circle cx="89" cy="58" r="11" fill="#fff"/>';

/** `icon` (a 512x512 SVG file) with the hat drawn over its top. */
export function withHat(icon: string): string {
  return icon.replace(/<\/svg>\s*$/, `<g transform="translate(96 -44) scale(3.4)">${HAT}</g></svg>`);
}

/** Dress the logo until `signal` aborts. A failed icon fetch leaves the tab icon as it was. */
export async function dressLogo(doc: Document, signal: AbortSignal): Promise<void> {
  const mark = doc.querySelector(".site-nav__mark");
  if (mark !== null) {
    const hat = xmasNode(doc, "span", "xmas-hat");
    const drawing = svgNode(doc, "svg", { viewBox: "0 0 100 100", "aria-hidden": "true" });
    drawing.innerHTML = HAT;
    hat.append(drawing);
    mark.after(hat);
  }

  const link = doc.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
  if (link === null) return;
  const plain = link.href;
  try {
    const response = await fetch(plain, { signal });
    if (!response.ok) return;
    const dressed = withHat(await response.text());
    if (signal.aborted) return;
    link.href = `data:image/svg+xml,${encodeURIComponent(dressed)}`;
    signal.addEventListener("abort", () => {
      link.href = plain;
    });
  } catch {
    // Offline, or turned off mid-fetch: the plain icon stays.
  }
}
