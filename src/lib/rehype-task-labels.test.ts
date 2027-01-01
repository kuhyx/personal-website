import type { Element, Root } from "hast";
import { describe, expect, it } from "vitest";
import { rehypeTaskLabels } from "./rehype-task-labels";

function element(tagName: string, children: Element["children"] = [], properties: Element["properties"] = {}): Element {
  return { type: "element", tagName, properties, children };
}

describe("rehypeTaskLabels", () => {
  it("names a checkbox after its item, without the nested list", () => {
    const box = element("input", [], { type: "checkbox" });
    const nested = element("ul", [element("li", [{ type: "text", value: "inner" }])]);
    const item = element("li", [
      box,
      { type: "text", value: " Write " },
      element("code", [{ type: "text", value: "docs" }]),
      { type: "comment", value: "skipped" },
      nested,
    ]);
    const tree: Root = { type: "root", children: [element("ul", [item])] };

    rehypeTaskLabels()(tree);

    expect(box.properties.ariaLabel).toBe("Write docs");
  });

  it("leaves other inputs alone", () => {
    const input = element("input", [], { type: "text" });

    rehypeTaskLabels()({ type: "root", children: [input] });

    expect(input.properties.ariaLabel).toBeUndefined();
  });
});
