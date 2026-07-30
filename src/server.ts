import { attributesOf, childrenOf, flatten, isAttributes, isViewNode, parseSelector } from "./syntax";
import type { View, ViewAttributeValue } from "./types";

export type * from "./types";

const voidElements = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
  "meta", "param", "source", "track", "wbr",
]);

function escapeText(value: unknown) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(value: unknown) {
  return escapeText(value).replace(/"/g, "&quot;");
}

function renderAttribute(name: string, value: ViewAttributeValue): string {
  if (name === "key" || name.startsWith("on") || typeof value === "function"
    || value === false || value === null || value === undefined) return "";
  const attribute = name === "className" ? "class" : name;
  if (!/^[^\s"'<>\/=]+$/.test(attribute)) throw new Error(`Invalid HTML attribute name: ${attribute}`);
  if (value === true) return ` ${attribute}`;
  if (name === "style" && isAttributes(value)) {
    const style = Object.entries(value)
      .filter(([, item]) => item !== null && item !== undefined)
      .map(([property, item]) => `${property}:${String(item)}`)
      .join(";");
    return style ? ` style="${escapeAttribute(style)}"` : "";
  }
  return ` ${attribute}="${escapeAttribute(value)}"`;
}

function stringify(view: View): string {
  if (!isViewNode(view)) return escapeText(view);
  const tag = parseSelector(view[0]).tag.toLowerCase();
  const attributes = Object.entries(attributesOf(view)).map(([name, value]) => renderAttribute(name, value)).join("");
  const children = childrenOf(view);
  if (voidElements.has(tag)) {
    if (children.length) throw new Error(`Void element <${tag}> cannot have children`);
    return `<${tag}${attributes}>`;
  }
  return `<${tag}${attributes}>${children.map(stringify).join("")}</${tag}>`;
}

/** Render a Hiccup-style view to an escaped HTML string without requiring a DOM. */
export function html(view: View): string {
  return flatten(view).map(stringify).join("");
}
