// luz.d.ts
import type { DetailedHTMLProps, HTMLAttributes } from "react";

type LuzTags = {
  [Tag in keyof HTMLElementTagNameMap as Tag extends `luz-${string}` ? Tag : never]: DetailedHTMLProps<
    HTMLAttributes<HTMLElementTagNameMap[Tag]>,
    HTMLElementTagNameMap[Tag]
  > & { [attribute: string]: unknown };
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends LuzTags {}
  }
}
