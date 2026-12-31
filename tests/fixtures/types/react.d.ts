// What the fixture needs of @types/react, which is not a dependency of this repository.
declare module "react" {
  export interface HTMLAttributes<T> {
    className?: string;
    children?: unknown;
    onClick?: (event: { currentTarget: T }) => void;
  }
  export type DetailedHTMLProps<E extends HTMLAttributes<T>, T> = E & { ref?: ((el: T | null) => void) | null; key?: string | number };
  export namespace JSX {
    type Element = object;
    interface ElementChildrenAttribute {
      children: unknown;
    }
    interface IntrinsicElements {
      div: DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>;
    }
  }
}
declare module "react/jsx-runtime" {
  export { JSX } from "react";
  export const jsx: (type: unknown, props: unknown) => object;
  export const jsxs: typeof jsx;
}
