import { describe, expect, it, vi } from "vitest";
import { dom } from "../src/dom";

describe("dom", () => {
  it("creates detached elements and fragments without renderer state", () => {
    const click = vi.fn();
    const button = dom(["button#save.primary", { onClick: click }, ["b", "Save"]]);
    expect(button.outerHTML).toBe('<button id="save" class="primary"><b>Save</b></button>');
    button.dispatchEvent(new MouseEvent("click"));
    expect(click).toHaveBeenCalledOnce();
    const fragment = dom([["i", "one"], null, ["i", "two"]]);
    expect(fragment.childNodes).toHaveLength(2);
  });
});
