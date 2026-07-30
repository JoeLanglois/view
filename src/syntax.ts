import type { View, ViewAttributes, ViewNode } from "./types";

export interface Selector { tag: string; id?: string; classes: string[] }
const selectors = new Map<string, Selector>();

export function isViewNode(value: View): value is ViewNode {
  return Array.isArray(value) && typeof value[0] === "string";
}

export function isAttributes(value: unknown): value is ViewAttributes {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseSelector(source: string): Selector {
  const cached = selectors.get(source);
  if (cached) return cached;
  const match = /^([\w-]+)?((?:[.#][\w-]+)*)$/.exec(source);
  if (!match) throw new Error(`Invalid view selector: ${source}`);
  const suffixes = match[2].match(/[.#][\w-]+/g) ?? [];
  const ids = suffixes.filter(value => value[0] === "#");
  if (ids.length > 1) throw new Error(`A view selector can only contain one id: ${source}`);
  const parsed = {
    tag: match[1] || "div",
    id: ids[0]?.slice(1),
    classes: suffixes.filter(value => value[0] === ".").map(value => value.slice(1)),
  };
  selectors.set(source, parsed);
  return parsed;
}

export function parts(view: ViewNode) {
  const candidate = view[1];
  return isAttributes(candidate)
    ? { attributes: candidate, children: view.slice(2) as View[] }
    : { attributes: {} as ViewAttributes, children: view.slice(1) as View[] };
}

export function flatten(view: View): View[] {
  if (view === null || view === undefined || view === false) return [];
  if (!Array.isArray(view) || isViewNode(view)) return [view];
  return view.flatMap(flatten);
}

export function childrenOf(view: ViewNode): View[] {
  return parts(view).children.flatMap(flatten);
}

export function attributesOf(view: ViewNode): ViewAttributes {
  const selector = parseSelector(view[0]);
  const attributes = { ...parts(view).attributes };
  if (selector.id !== undefined && attributes.id === undefined) attributes.id = selector.id;
  if (selector.classes.length) {
    const explicit = attributes.class ?? attributes.className;
    attributes.class = [...selector.classes, ...(explicit ? [String(explicit)] : [])].join(" ");
    delete attributes.className;
  }
  return attributes;
}
