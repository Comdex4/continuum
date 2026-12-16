import Link from "next/link";

/** Shown for unknown routes and for notFound() (e.g. a concept or path id that doesn't exist). */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-6 pt-24 pb-32">
      <p className="label">404</p>
      <h1 className="display mt-4 text-5xl md:text-6xl">Nothing at this address.</h1>
      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-fg-2">
        The page doesn’t exist, or the link points to something that was removed (a note, a document, an exam or a path). Everything you’ve learned is still where you
        left it.
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/" className="btn btn-primary">
          Today
        </Link>
        <Link href="/concepts" className="btn">
          Every concept
        </Link>
        <Link href="/universe" className="btn btn-ghost">
          The universe
        </Link>
      </div>
    </div>
  );
}
