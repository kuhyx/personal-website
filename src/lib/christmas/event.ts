/**
 * The whole Christmas event, behind one `AbortSignal`: abort it and the page is
 * what it was before, at once and without a reload.
 *
 * `components/christmas.astro` loads this file only in season and only for
 * visitors who left the event on, so every other page load stays as it was.
 */

import { sharedRepos } from "../github";
import { startAnimals } from "./animals";
import css from "./christmas.css?inline";
import { xmasNode } from "./dom";
import { dressLogo } from "./hat";
import { startSky } from "./sky";
import { startSnow } from "./snow";
import { openTree, plantTree } from "./tree";

/** The 404 page keeps its Christmas table in a template: lay it. */
function layTable(doc: Document): void {
  const template = doc.querySelector<HTMLTemplateElement>("#xmas-table");
  if (template === null) return;
  const table = xmasNode(doc, "div", "xmas-table");
  table.append(template.content.cloneNode(true));
  template.after(table);
}

export function startChristmas(doc: Document, clock: () => Date, signal: AbortSignal): void {
  if (signal.aborted) return;
  const root = doc.documentElement;
  const sheet = xmasNode(doc, "style", "");
  sheet.textContent = css;
  doc.head.append(sheet);
  root.dataset.christmas = "";
  signal.addEventListener("abort", () => {
    delete root.dataset.christmas;
    for (const node of doc.querySelectorAll("[data-xmas]")) node.remove();
  });

  const open = (): void => {
    void openTree(doc, sharedRepos);
  };
  startSky(doc, clock, open, signal);
  plantTree(doc, open);
  layTable(doc);
  startAnimals(doc, clock, signal);
  startSnow(doc, signal);
  void dressLogo(doc, signal);
}
