"use client";

import { useState } from "react";
import clsx from "clsx";

/**
 * A single-series column chart in the instrument style: thin columns on a
 * hairline baseline, a value tooltip on hover/focus, and an accessible table.
 */
export function Bars({
  data,
  unit,
  highlightFirst = false,
  height = 72,
  label,
}: {
  data: { key: string; label: string; value: number }[];
  unit: string;
  highlightFirst?: boolean;
  height?: number;
  label: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="relative" aria-label={label}>
      <div className="flex items-end gap-[3px]" style={{ height }} onMouseLeave={() => setHover(null)}>
        {data.map((d, i) => (
          <button
            key={d.key}
            type="button"
            className="group relative flex h-full flex-1 items-end focus:outline-none"
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-label={`${d.label}: ${d.value} ${unit}`}
          >
            <span
              className={clsx(
                "block w-full rounded-t-[2px] transition-colors",
                d.value === 0 ? "bg-line-2" : highlightFirst && i === 0 ? "bg-accent" : hover === i ? "bg-fg" : "bg-fg-3",
              )}
              style={{ height: d.value === 0 ? 1 : `${Math.max(4, (d.value / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="h-px bg-line-2" />
      <div className="mono mt-1.5 flex justify-between text-[10px] text-fg-4">
        <span>{data[0]?.label}</span>
        <span>{data.at(-1)?.label}</span>
      </div>
      {hover !== null && data[hover] && (
        <div
          className="mono pointer-events-none absolute -top-8 z-10 -translate-x-1/2 border border-line-2 bg-bg-2 px-2 py-1 text-[11px] whitespace-nowrap text-fg"
          style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}
          role="status"
        >
          {data[hover].label} · {data[hover].value} {unit}
        </div>
      )}
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.label}</th>
              <td>
                {d.value} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
