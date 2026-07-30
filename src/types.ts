export type ViewPrimitive = string | number | bigint;
export type ViewKey = string | number;
export type ViewEventListener = (...args: never[]) => unknown;
export type ViewKeyFunction = (
  attributes: ViewAttributes,
  index: number,
  view: View,
) => ViewKey;

export type ViewAttributeValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ViewEventListener
  | ViewKeyFunction
  | Record<string, string | number | null | undefined>;

export type ViewAttributes = Record<string, ViewAttributeValue> & {
  key?: ViewKey | ViewKeyFunction;
};

export type View = ViewPrimitive | ViewNode | readonly View[] | null | undefined | false;
export type ViewNode = readonly [
  selector: string,
  attributesOrChild?: ViewAttributes | View,
  ...children: View[]
];
