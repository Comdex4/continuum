import Link from "next/link";
import type { Metadata } from "next";
import { CONCEPTS, COURSE_BY_ID } from "@/content/graph";
import { templatesFor } from "@/content/lessons";
import { MASTERY_LABELS } from "@/lib/learning/mastery";
import { currentUserId } from "@/lib/server/user";
import { allProgress } from "@/lib/server/progress";
import { MasteryGlyph } from "@/components/MasteryGlyph";
import { PageHeader, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Practice" };

export default async function PracticeIndex() {
  const userId = await currentUserId();
  const progress = await allProgress(userId);
  const practicable = CONCEPTS.filter((c) => templatesFor(c.id).length > 0);
  const started = practicable.filter((c) => (progress[c.id]?.state ?? "unseen") !== "unseen" || progress[c.id]?.testedOut);
  const mixIds = started.map((c) => c.id);
  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <PageHeader
        eyebrow="Practice"
        title="Problems, generated fresh"
        lede="Every problem is generated from a template with new numbers and checked exactly: numbers with units and tolerance, expressions symbolically. Difficulty adapts to your recent accuracy; mistakes are classified so practice can target them."
      >
        <Link href="/code#problems" className="btn">
          Coding problems →
        </Link>
        <Link href="/exams" className="btn">
          Practice exams →
        </Link>
      </PageHeader>

      <section className="mt-10 grid gap-px border border-line bg-line md:grid-cols-[1.2fr_1fr]">
        <div className="bg-bg p-7">
          <p className="label">Interleaved</p>
          <h2 className="display mt-3 text-4xl">Mixed practice</h2>
          <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-fg-2">
            Problems drawn from everything you’ve started, shuffled so you must first work out <em>which</em> idea applies. It feels harder than blocked
            practice and produces better long-term retention and transfer.
          </p>
          {mixIds.length >= 2 ? (
            <Link href={`/practice/mix?c=${mixIds.join(",")}`} className="btn btn-primary mt-6">
              Start a mixed set · {mixIds.length} concepts
            </Link>
          ) : (
            <p className="mono mt-6 text-[12px] text-fg-4">Unlocks once you’ve started at least two concepts with problem sets ({mixIds.length} so far).</p>
          )}
        </div>
        <div className="bg-bg p-7">
          <p className="label">How a set works</p>
          <ol className="mt-4 space-y-3 text-[13px] leading-relaxed text-fg-2">
            <li><span className="mono mr-2 text-fg-4">01</span>Answer, then rate your confidence; calibration is tracked.</li>
            <li><span className="mono mr-2 text-fg-4">02</span>Hints are graduated; using them lowers the weight of the evidence, not your score.</li>
            <li><span className="mono mr-2 text-fg-4">03</span>Wrong answers get a diagnosis (unit, sign, assumption…) and a worked solution.</li>
            <li><span className="mono mr-2 text-fg-4">04</span>Your first independent success schedules a spaced review.</li>
          </ol>
        </div>
      </section>

      <section className="mt-14">
        <p className="label">By concept · {practicable.length} with problem sets</p>
        {practicable.length === 0 ? (
          <Empty title="No problem sets">Authored lessons add problem templates.</Empty>
        ) : (
          <ul className="mt-4 border-t border-line">
            {practicable.map((c) => {
              const p = progress[c.id];
              const ts = templatesFor(c.id);
              return (
                <li key={c.id} className="border-b border-line">
                  <Link href={`/practice/${c.id}`} className="group grid grid-cols-[16px_1fr_auto] items-center gap-4 py-3.5 md:grid-cols-[16px_1fr_110px_90px_110px]">
                    <MasteryGlyph state={p?.state ?? "unseen"} due={!!p?.due && new Date(p.due) <= new Date()} />
                    <span>
                      <span className="text-[14.5px] text-fg-2 group-hover:text-fg">{c.title}</span>
                      <span className="ml-3 text-[12px] text-fg-4">{COURSE_BY_ID[c.course].name}</span>
                    </span>
                    <span className="mono hidden text-[11px] text-fg-4 md:block">
                      {ts.length} templates
                    </span>
                    <span className="mono hidden text-right text-[11px] text-fg-3 md:block">
                      {p?.profile.accuracy != null ? `${Math.round(p.profile.accuracy * 100)}% acc.` : "—"}
                    </span>
                    <span className="mono text-right text-[11px] text-fg-3">{p?.state && p.state !== "unseen" ? MASTERY_LABELS[p.state] : "Not started"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
