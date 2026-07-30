// @vitest-environment node
import { describe, expect, it } from "vitest";
import { html } from "../src/server";

describe("html", () => {
  it("renders elements, fragments, optional attributes, and Emmet selectors", () => {
    expect(html(["main#app.shell", ["h1", "Hello"], [["p", "World"], null]])).toBe(
      '<main id="app" class="shell"><h1>Hello</h1><p>World</p></main>',
    );
  });

  it("escapes text and attribute values", () => {
    expect(html(["p", { title: 'a & "b"' }, "<script>&"])).toBe(
      '<p title="a &amp; &quot;b&quot;">&lt;script&gt;&amp;</p>',
    );
  });

  it("omits events, keys, false values, and renders styles and booleans", () => {
    expect(html(["input.field", {
      key: 1,
      onClick: () => undefined,
      disabled: true,
      hidden: false,
      style: { color: "red", display: null },
    }])).toBe('<input disabled style="color:red" class="field">');
  });

  it("rejects children on void elements", () => {
    expect(() => html(["br", "nope"])).toThrow("Void element <br> cannot have children");
  });
});
