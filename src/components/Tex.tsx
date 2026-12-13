"use client";

import katex from "katex";
import { useMemo } from "react";

/** Inline TeX, rendered with KaTeX (never throws; shows source on error). */
export function Tex({ children, className }: { children: string; className?: string }) {
  const html = useMemo(() => katex.renderToString(children, { throwOnError: false, strict: "ignore" }), [children]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
