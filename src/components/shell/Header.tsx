"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useApp } from "./AppProvider";

const NAV = [
  { href: "/", label: "Today" },
  { href: "/universe", label: "Universe" },
  { href: "/paths", label: "Paths" },
  { href: "/code", label: "Code" },
  { href: "/practice", label: "Practice" },
  { href: "/review", label: "Review" },
  { href: "/notes", label: "Notes" },
  { href: "/library", label: "Library" },
  { href: "/instruments", label: "Instruments" },
];

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="3.2" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="10.5" ry="4.2" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.7" transform="rotate(-24 12 12)" />
      <circle cx="21.2" cy="8.1" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function Header() {
  const pathname = usePathname();
  const { reviewDue, flashcardsDue, openSearch, openTutor, aiAvailable, focus } = useApp();
  const due = reviewDue + flashcardsDue;
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  return (
    <header className="sticky top-0 z-40 h-12 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="flex h-full items-center gap-6 px-5">
        <Link href="/" className="flex items-center gap-2.5 text-fg" aria-label="Continuum home">
          <Logo className="h-5 w-5" />
          <span className="mono text-[11px] tracking-[0.32em]">CONTINUUM</span>
        </Link>
        <nav className="hidden min-w-0 flex-1 items-center gap-0.5 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                "mono relative px-2.5 py-1 text-[10.5px] tracking-[0.14em] uppercase transition-colors",
                active(n.href) ? "text-fg" : "text-fg-3 hover:text-fg-2",
              )}
            >
              {n.label}
              {n.href === "/review" && due > 0 && <span className="ml-1.5 text-accent">{due}</span>}
              {active(n.href) && <span className="absolute inset-x-2.5 -bottom-[13px] h-px bg-fg" />}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={openSearch} className="btn btn-ghost btn-sm hidden sm:inline-flex" aria-label="Search">
            Search <span className="kbd">⌘K</span>
          </button>
          <button
            onClick={() => openTutor({ conceptId: focus.conceptId ?? undefined, documentId: focus.documentId ?? undefined })}
            className="btn btn-sm"
            title={aiAvailable ? "Open the AI tutor" : "The tutor needs an AI provider (Settings)"}
          >
            <span className={clsx("h-1.5 w-1.5 rounded-full", aiAvailable ? "bg-good" : "bg-fg-4")} />
            Tutor
          </button>
          <Link href="/settings" className={clsx("btn btn-ghost btn-sm", active("/settings") && "text-fg")} aria-label="Settings">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.1">
              <circle cx="8" cy="8" r="2.2" />
              <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" />
            </svg>
          </Link>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-line bg-bg px-3 py-1.5 md:hidden" aria-label="Main mobile">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={clsx("mono shrink-0 px-2 py-1 text-[10px] tracking-[0.12em] uppercase", active(n.href) ? "text-fg" : "text-fg-3")}>
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
