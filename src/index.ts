import { createNode, updateAttributes } from "./dom-core";
import { childrenOf, flatten, isViewNode, parseSelector, parts } from "./syntax";
import type { View, ViewKey, ViewKeyFunction, ViewNode } from "./types";

export type * from "./types";

interface RenderState { view: View; nodes: Node[] }
const states = new WeakMap<Node, RenderState>();

function childKeyFunction(view: ViewNode): ViewKeyFunction | undefined {
  const key = parts(view).attributes.key;
  return typeof key === "function" ? key as ViewKeyFunction : undefined;
}

function viewKey(view: View, index: number, keyFunction?: ViewKeyFunction): ViewKey | undefined {
  if (isViewNode(view)) {
    const key = parts(view).attributes.key;
    if (typeof key === "string" || typeof key === "number") return key;
  }
  return keyFunction?.(isViewNode(view) ? parts(view).attributes : {}, index, view);
}

function keysFor(children: View[], keyFunction?: ViewKeyFunction): ViewKey[] | undefined {
  if (children.length === 0) return [];
  const keys = children.map((child, index) => viewKey(child, index, keyFunction));
  if (keys.some(key => key === undefined)) return undefined;
  const complete = keys as ViewKey[];
  if (new Set(complete).size !== complete.length) throw new Error("View keys must be unique among siblings");
  return complete;
}

function validateKeys(view: View) {
  for (const item of flatten(view)) {
    if (!isViewNode(item)) continue;
    const children = childrenOf(item);
    keysFor(children, childKeyFunction(item));
    for (const child of children) validateKeys(child);
  }
}

function compatible(node: Node, before: View, view: View) {
  if (isViewNode(before) && isViewNode(view)) {
    return node instanceof Element && parseSelector(before[0]).tag === parseSelector(view[0]).tag;
  }
  return !isViewNode(before) && !isViewNode(view) && node.nodeType === Node.TEXT_NODE;
}

function patch(parent: Node, node: Node, before: View, view: View): Node {
  if (!compatible(node, before, view)) {
    const replacement = createNode(view);
    parent.replaceChild(replacement, node);
    return replacement;
  }
  if (!isViewNode(view) || !isViewNode(before)) {
    const text = String(view);
    if (node.nodeValue !== text) node.nodeValue = text;
    return node;
  }
  const element = node as Element;
  updateAttributes(element, before, view);
  patchChildren(element, childrenOf(before), childrenOf(view), childKeyFunction(before), childKeyFunction(view));
  return element;
}

function patchKeyed(parent: Node, before: View[], children: View[], beforeKeys: ViewKey[], keys: ViewKey[]) {
  const oldNodes = Array.from(parent.childNodes);
  const byKey = new Map(beforeKeys.map((key, index) => [key, { node: oldNodes[index], view: before[index] }]));
  const retained = new Set<Node>();
  for (let index = 0; index < children.length; index++) {
    const old = byKey.get(keys[index]);
    const node = old ? patch(parent, old.node, old.view, children[index]) : createNode(children[index]);
    retained.add(node);
    const current = parent.childNodes[index];
    if (current !== node) parent.insertBefore(node, current ?? null);
  }
  for (const node of oldNodes) if (!retained.has(node) && node.parentNode === parent) parent.removeChild(node);
}

function patchChildren(
  parent: Node,
  before: View[],
  children: View[],
  beforeKeyFunction?: ViewKeyFunction,
  keyFunction?: ViewKeyFunction,
) {
  const beforeKeys = keysFor(before, beforeKeyFunction);
  const keys = keysFor(children, keyFunction);
  if (beforeKeys && keys && (beforeKeys.length > 0 || keys.length > 0)) {
    patchKeyed(parent, before, children, beforeKeys, keys);
    return;
  }
  const common = Math.min(before.length, children.length);
  for (let index = 0; index < common; index++) patch(parent, parent.childNodes[index], before[index], children[index]);
  while (parent.childNodes.length > children.length) parent.lastChild?.remove();
  for (let index = common; index < children.length; index++) parent.appendChild(createNode(children[index]));
}

/** Render a Hiccup-style view into a target, diffing against its previous render. */
export function render(view: View, target: Element | DocumentFragment): void {
  validateKeys(view);
  const children = flatten(view);
  keysFor(children);
  const previous = states.get(target);
  const unchanged = previous?.nodes.every((node, index) => target.childNodes[index] === node)
    && target.childNodes.length === previous.nodes.length;
  if (previous && unchanged) patchChildren(target, flatten(previous.view), children);
  else target.replaceChildren(...children.map(createNode));
  states.set(target, { view, nodes: Array.from(target.childNodes) });
}
