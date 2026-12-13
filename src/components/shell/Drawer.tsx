"use client";

import type { ReactNode } from "react";
import clsx from "clsx";

export function Drawer({ open, onClose, children, width = 440, label }: { open: boolean; onClose: () => void; children: ReactNode; width?: number; label: string }) {
  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-label={label}
        className={clsx("slide-in-right fixed top-0 right-0 bottom-0 z-50 flex max-w-full flex-col border-l border-line-2 bg-bg-1 shadow-[0_0_80px_rgba(0,0,0,.8)]")}
        style={{ width }}
      >
        {children}
      </aside>
    </>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="btn btn-ghost btn-sm" aria-label="Close">
      ✕
    </button>
  );
}
