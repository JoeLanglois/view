import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "../src";
import type { ViewKeyFunction } from "../src";

beforeEach(() => document.body.replaceChildren());

describe("render", () => {
  it("renders optional attributes, Emmet selectors, nested arrays, and nulls", () => {
    render(["main#app.shell", ["h1.title", "Hello"], [["p", "one"], null]], document.body);
    expect(document.body.innerHTML).toBe('<main id="app" class="shell"><h1 class="title">Hello</h1><p>one</p></main>');
  });

  it("diffs attributes, text, and event listeners while preserving elements", () => {
    const first = vi.fn();
    const second = vi.fn();
    render(["button#save.primary", { title: "Old", onClick: first }, "Save"], document.body);
    const button = document.querySelector("button")!;
    render(["button.secondary", { disabled: true, onClick: second }, "Saved"], document.body);
    button.dispatchEvent(new MouseEvent("click"));
    expect(document.querySelector("button")).toBe(button);
    expect(button.outerHTML).toContain('class="secondary"');
    expect(button.textContent).toBe("Saved");
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it("preserves and reorders keyed children", () => {
    render(["ul", ["li", { key: "a" }, "A"], ["li", { key: "b" }, "B"]], document.body);
    const [a, b] = Array.from(document.querySelectorAll("li"));
    render(["ul", ["li", { key: "b" }, "B"], ["li", { key: "a" }, "A"]], document.body);
    expect(Array.from(document.querySelectorAll("li"))).toEqual([b, a]);
  });

  it("supports parent key functions and rejects duplicate keys", () => {
    const byId: ViewKeyFunction = attributes => Number(attributes.id);
    render(["ol", { key: byId }, ["li", { id: 1 }, "one"], ["li", { id: 2 }, "two"]], document.body);
    expect(() => render(["ul", ["li", { key: 1 }], ["li", { key: 1 }]], document.body))
      .toThrow("View keys must be unique among siblings");
  });
});
