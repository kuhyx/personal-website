/**
 * Name the checkbox of every task-list item after the item's own text.
 *
 * GFM renders `- [x] Done` as a bare `<input type="checkbox">` beside the text,
 * which a screen reader announces without a name (WCAG 4.1.2).
 */

import type { ElementContent, Nodes, Root } from "hast";

/** The text of an item itself: a nested list names its own boxes. */
function textOf(node: ElementContent): string {
  if (node.type === "text") {
    return node.value;
  }
  if (node.type !== "element" || node.tagName === "ul" || node.tagName === "ol") {
    return "";
  }
  return node.children.map(textOf).join("");
}

function visit(node: Nodes): void {
  if (!("children" in node)) {
    return;
  }
  for (const child of node.children) {
    if (child.type === "element" && child.tagName === "input" && child.properties.type === "checkbox") {
      child.properties.ariaLabel = (node.children as ElementContent[]).map(textOf).join("").trim();
    }
    visit(child);
  }
}

/** Rehype plugin: `aria-label` on every task-list checkbox. */
export function rehypeTaskLabels(): (tree: Root) => void {
  return (tree) => {
    visit(tree);
  };
}
