import type { ReactNode } from "react";
import clsx from "clsx";

export function PageHeader({ eyebrow, title, lede, children }: { eyebrow: string; title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="border-b border-line pt-14 pb-10">
      <p className="label">{eyebrow}</p>
      <div className="mt-4 flex flex-wrap items-end gap-6">
        <div className="min-w-0 flex-1">
          <h1 className="display text-5xl md:text-7xl">{title}</h1>
          {lede && <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-fg-2">{lede}</p>}
        </div>
        {children}
      </div>
    </header>
  );
}

export function Stat({ label, value, sub, accent, className }: { label: string; value: ReactNode; sub?: ReactNode; accent?: boolean; className?: string }) {
  return (
    <div className={clsx("px-5 py-4", className)}>
      <p className="label">{label}</p>
      <p className={clsx("mono mt-2 text-2xl tabular-nums", accent ? "text-accent" : "text-fg")}>{value}</p>
      {sub && <p className="mt-1 text-xs text-fg-3">{sub}</p>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="ticks border border-line px-6 py-10 text-center">
      <p className="label">{title}</p>
      {children && <div className="mx-auto mt-3 max-w-md text-sm text-fg-2">{children}</div>}
    </div>
  );
}

export function Meter({ value, className, accent }: { value: number; className?: string; accent?: boolean }) {
  return (
    <div className={clsx("h-px w-full bg-line-2", className)}>
      <div className={clsx("h-px", accent ? "bg-accent" : "bg-fg")} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}
