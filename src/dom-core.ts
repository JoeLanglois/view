import { attributesOf, childrenOf, isAttributes, isViewNode, parseSelector } from "./syntax";
import type { View, ViewAttributeValue, ViewNode } from "./types";

const listeners = new WeakMap<Element, Map<string, EventListener>>();

export function setAttribute(element: Element, name: string, value: ViewAttributeValue) {
  if (name === "key") return;
  if (name.startsWith("on") && typeof value === "function") {
    const event = name.slice(2).toLowerCase();
    const listener = value as EventListener;
    const previous = listeners.get(element)?.get(event);
    if (previous !== listener) {
      if (previous) element.removeEventListener(event, previous);
      element.addEventListener(event, listener);
      const current = listeners.get(element) ?? new Map();
      current.set(event, listener);
      listeners.set(element, current);
    }
  } else if (name === "style" && isAttributes(value)) {
    const style = (element as HTMLElement).style;
    style.cssText = "";
    for (const [property, propertyValue] of Object.entries(value)) {
      if (propertyValue != null) style.setProperty(property, String(propertyValue));
    }
  } else if (value === false || value === null || value === undefined) {
    element.removeAttribute(name);
  } else if (value === true) {
    element.setAttribute(name, "");
  } else {
    element.setAttribute(name === "className" ? "class" : name, String(value));
  }
}

function removeAttribute(element: Element, name: string, value: ViewAttributeValue) {
  if (name === "key") return;
  if (name.startsWith("on") && typeof value === "function") {
    const event = name.slice(2).toLowerCase();
    element.removeEventListener(event, value as EventListener);
    listeners.get(element)?.delete(event);
  } else element.removeAttribute(name === "className" ? "class" : name);
}

export function updateAttributes(element: Element, beforeView: ViewNode | undefined, view: ViewNode) {
  const before = beforeView ? attributesOf(beforeView) : {};
  const after = attributesOf(view);
  for (const [name, value] of Object.entries(before)) {
    if (!(name in after)) removeAttribute(element, name, value);
  }
  for (const [name, value] of Object.entries(after)) {
    if (before[name] !== value) {
      if (name.startsWith("on") && typeof before[name] === "function") removeAttribute(element, name, before[name]);
      setAttribute(element, name, value);
    }
  }
}

export function createNode(view: View): Node {
  if (!isViewNode(view)) return document.createTextNode(String(view));
  const element = document.createElement(parseSelector(view[0]).tag);
  updateAttributes(element, undefined, view);
  for (const child of childrenOf(view)) element.appendChild(createNode(child));
  return element;
}
