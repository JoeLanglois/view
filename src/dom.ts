import { createNode } from "./dom-core";
import { flatten } from "./syntax";
import type { View, ViewNode } from "./types";

export type * from "./types";

export function dom(view: ViewNode): Element;
export function dom(view: View): Node | DocumentFragment;
export function dom(view: View): Node | DocumentFragment {
  const views = flatten(view);
  if (views.length === 1) return createNode(views[0]);
  const fragment = document.createDocumentFragment();
  for (const child of views) fragment.appendChild(createNode(child));
  return fragment;
}
