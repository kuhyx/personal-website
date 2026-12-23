/**
 * The repo tree: every public project is a bauble, coloured by its main
 * language and bigger the more recently it was pushed; the newest is the star
 * on top. The first star opens it, and so does a tree beside the projects.
 *
 * textgate: the only words painted are repo names.
 */

import type { Project } from "../github";
import { glyphButton, svgNode, xmasNode } from "./dom";

/** GitHub's own language colours, for the languages these repos use. */
const LANGUAGE_COLOURS: Readonly<Record<string, string>> = {
  C: "#8f8f8f",
  "C#": "#7ac74f",
  "C++": "#f34b7d",
  CSS: "#9b6bd3",
  Dart: "#00c4b3",
  GDScript: "#6fa8dc",
  HTML: "#e34c26",
  Java: "#c98a3c",
  JavaScript: "#f1e05a",
  Kotlin: "#a97bff",
  Python: "#4b8bd4",
  Rust: "#dea584",
  Shell: "#b7f07a",
  TypeScript: "#5b9bff",
};
const OTHER_COLOUR = "#e8b84a";

const TREE = "M10,21V18H3L8,13H5L10,8H7L12,3L17,8H14L19,13H16L21,18H14V21H10Z";
const CLOSE = "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";

const CENTRE = 200;
const ROWS_TOP = 98;
const ROWS_BOTTOM = 372;
const BIGGEST = 13;
const SMALLEST = 7;

export interface Bauble {
  readonly project: Project;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly colour: string;
}

export function languageColour(project: Project): string {
  return LANGUAGE_COLOURS[project.languages[0] ?? ""] ?? OTHER_COLOUR;
}

/** Rows of 2, 3, 4... baubles, top to bottom, until `count` fit; the last takes the rest. */
export function rowSizes(count: number): number[] {
  const rows: number[] = [];
  for (let left = count; left > 0; left -= rows.length + 1) {
    rows.push(Math.min(left, rows.length + 2));
  }
  return rows;
}

/** Hang `projects` (newest first) on the tree, row by row from the top. */
export function hang(projects: readonly Project[]): Bauble[] {
  const rows = rowSizes(projects.length);
  const places = rows.flatMap((size, row) => {
    const y = ROWS_TOP + ((ROWS_BOTTOM - ROWS_TOP) * row) / Math.max(1, rows.length - 1);
    const half = (y - 50) * 0.32;
    // One bauble alone hangs in the middle; more spread over the row, sagging like a garland.
    return Array.from({ length: size }, (_, index) => {
      const side = size === 1 ? 0 : (2 * index) / (size - 1) - 1;
      return { x: CENTRE + half * side, y: y + 9 * (1 - side * side), room: (half / Math.max(1, size - 1)) * 0.9 };
    });
  });
  return projects.flatMap((project, rank) => {
    const place = places[rank];
    if (place === undefined) return [];
    const wanted = BIGGEST - ((BIGGEST - SMALLEST) * rank) / projects.length;
    return [{ project, x: place.x, y: place.y, radius: Math.min(wanted, place.room), colour: languageColour(project) }];
  });
}

function repoLink(doc: Document, project: Project, caption: HTMLElement, ...drawing: Node[]): SVGAElement {
  const link = svgNode(
    doc,
    "a",
    { href: project.url, target: "_blank", rel: "noreferrer", "aria-label": project.name },
    ...drawing,
  );
  for (const event of ["mouseenter", "focus"]) {
    link.addEventListener(event, () => {
      caption.textContent = project.name;
    });
  }
  return link;
}

function drawTree(doc: Document): SVGSVGElement {
  const tier = (d: string, fill: string): SVGPathElement => svgNode(doc, "path", { d, fill });
  return svgNode(
    doc,
    "svg",
    { class: "xmas-tree__drawing", viewBox: "0 0 400 460" },
    svgNode(doc, "rect", { x: 182, y: 390, width: 36, height: 50, rx: 4, fill: "#6b4a2f" }),
    svgNode(
      doc,
      "g",
      { class: "xmas-tree__branches" },
      tier("M200 150 Q272 292 358 396 Q200 424 42 396 Q128 292 200 150Z", "#1f5a38"),
      tier("M200 90 Q250 206 318 284 Q200 310 82 284 Q150 206 200 90Z", "#27693f"),
      tier("M200 42 Q230 122 276 174 Q200 194 124 174 Q170 122 200 42Z", "#2f7a4a"),
    ),
  );
}

function decorate(doc: Document, drawing: SVGSVGElement, projects: readonly Project[], caption: HTMLElement): void {
  const [newest, ...others] = projects;
  if (newest === undefined) return;
  const star = svgNode(doc, "path", {
    class: "xmas-tree__star",
    d: "M200 8 L208 30 L231 31 L213 45 L219 67 L200 54 L181 67 L187 45 L169 31 L192 30Z",
  });
  drawing.append(repoLink(doc, newest, caption, star));
  hang(others).forEach(({ project, x, y, radius, colour }, index) => {
    const ball = svgNode(doc, "circle", { cx: x, cy: y, r: radius, fill: colour });
    const shine = svgNode(doc, "circle", {
      cx: x - radius * 0.35,
      cy: y - radius * 0.35,
      r: radius * 0.25,
      fill: "#fff",
      opacity: 0.75,
    });
    const link = repoLink(doc, project, caption, ball, shine);
    link.classList.add("xmas-tree__bauble");
    link.style.setProperty("--delay", `${600 + index * 35}ms`);
    drawing.append(link);
  });
}

/**
 * Open the tree. It grows bare at once and is decorated when `load` resolves;
 * if GitHub fails it stays a plain tree.
 */
export async function openTree(doc: Document, load: () => Promise<readonly Project[]>): Promise<void> {
  if (doc.querySelector(".xmas-tree") !== null) return;
  const dialog = xmasNode(doc, "dialog", "xmas-tree");
  dialog.setAttribute("aria-label", "Projects on a Christmas tree");
  const close = glyphButton(doc, "xmas-tree__close", "Close", CLOSE);
  const caption = xmasNode(doc, "p", "xmas-tree__caption");
  const drawing = drawTree(doc);
  dialog.append(close, drawing, caption);

  close.addEventListener("click", () => {
    dialog.close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    dialog.remove();
  });
  doc.body.append(dialog);
  dialog.showModal();
  try {
    decorate(doc, drawing, await load(), caption);
  } catch {
    // The projects section already tells the visitor that GitHub failed.
  }
}

/** Put a tree beside the projects heading, for visits before the star is out. */
export function plantTree(doc: Document, open: () => void): void {
  const heading = doc.querySelector("#projects-heading");
  if (heading === null) return;
  const button = glyphButton(doc, "xmas-tree-button", "Projects on a Christmas tree", TREE);
  button.addEventListener("click", open);
  heading.append(button);
}
