import Link from "next/link";
import type { Metadata } from "next";
import clsx from "clsx";
import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_ID } from "@/content/graph";
import { LESSONS } from "@/content/lessons";
import { CODE_LESSONS } from "@/content/code";
import { ERROR_LABELS, type ErrorType } from "@/content/types";
import { DEPTH, isKnown } from "@/lib/learning/curriculum";
import { MASTERY_LABELS, MASTERY_ORDER, type MasteryState } from "@/lib/learning/mastery";
import { currentUserId, getSettings } from "@/lib/server/user";
import { allProgress, errorSummary, reviewForecast, reviewQueue, studyMinutes, toProgressMap } from "@/lib/server/progress";
import { activePath, pathStatus } from "@/lib/server/paths";
import { dueFlashcards } from "@/lib/server/notes";
import { isAiAvailable } from "@/lib/ai/server";
import { MasteryGlyph } from "@/components/MasteryGlyph";
import { Bars } from "@/components/dashboard/Bars";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Today" };

const REVIEW_MIN = 2;
const CARD_MIN = 0.4;

interface PlanItem {
  kind: "review" | "lesson" | "practice" | "start";
  title: string;
  detail: string;
  href: string;
  minutes: number;
  conceptId?: string;
}

export default async function Today() {
  const userId = await currentUserId();
  const [progress, path, queue, cards, forecast, minutes, errors, settings, ai] = await Promise.all([
    allProgress(userId),
    activePath(userId),
    reviewQueue(userId),
    dueFlashcards(userId, 200),
    reviewForecast(userId, 14),
    studyMinutes(userId, 60),
    errorSummary(userId, 30),
    getSettings(userId),
    isAiAvailable(userId),
  ]);
  const status = path ? await pathStatus(userId, path) : null;
  const map = toProgressMap(progress);
  const views = Object.values(progress);
  const fresh = views.length === 0;

  // ---- Today's plan ----------------------------------------------------------
  const now = new Date();
  const plan: PlanItem[] = [];
  if (queue.length || cards.length) {
    const parts = [queue.length && `${queue.length} concept${queue.length > 1 ? "s" : ""}`, cards.length && `${cards.length} flashcard${cards.length > 1 ? "s" : ""}`].filter(Boolean);
    plan.push({
      kind: "review",
      title: "Retrieval review",
      detail: `${parts.join(" and ")} at risk of being forgotten. Reviewing now, before they fade, is the highest-value thing you can do today.`,
      href: "/review",
      minutes: Math.ceil(queue.length * REVIEW_MIN + cards.length * CARD_MIN),
    });
  }
  const struggling = views
    .filter((v) => v.profile.attempts >= 2 && v.profile.accuracy != null && v.profile.accuracy < 0.6 && v.state !== "mastered")
    .sort((a, b) => (a.profile.accuracy ?? 0) - (b.profile.accuracy ?? 0));
  if (status) {
    for (const id of status.next.slice(0, 2)) {
      const c = CONCEPT_BY_ID[id];
      const started = (progress[id]?.state ?? "unseen") !== "unseen";
      plan.push({
        kind: "lesson",
        title: c.title,
        detail: `${started ? "Continue" : "New"} · next on your path to “${truncate(path!.goal, 48)}”`,
        href: `/learn/${id}`,
        minutes: c.minutes,
        conceptId: id,
      });
    }
  }
  if (struggling[0]) {
    const s = struggling[0];
    plan.push({
      kind: "practice",
      title: `Targeted practice: ${CONCEPT_BY_ID[s.conceptId].title}`,
      detail: `Recent accuracy ${Math.round((s.profile.accuracy ?? 0) * 100)}%. A short set at the edge of your ability, with worked feedback.`,
      href: `/practice/${s.conceptId}`,
      minutes: 10,
      conceptId: s.conceptId,
    });
  }
  if (!status) {
    const ready = CONCEPTS.filter((c) => !isKnown(c.id, map) && (progress[c.id]?.state ?? "unseen") === "unseen" && c.prereqs.every((p) => isKnown(p, map)))
      .sort((a, b) => Number(!!(LESSONS[b.id] ?? CODE_LESSONS[b.id])) - Number(!!(LESSONS[a.id] ?? CODE_LESSONS[a.id])) || (DEPTH[a.id] ?? 0) - (DEPTH[b.id] ?? 0))
      .slice(0, plan.length ? 1 : 2);
    for (const c of ready)
      plan.push({
        kind: "start",
        title: c.title,
        detail: `Ready to learn: every prerequisite is in place. ${COURSE_BY_ID[c.course].name}.`,
        href: `/learn/${c.id}`,
        minutes: c.minutes,
        conceptId: c.id,
      });
  }
  const planMinutes = plan.reduce((m, p) => m + p.minutes, 0);
  const budget = path?.minutesPerDay ?? settings.minutesPerDay ?? 45;

  // ---- Likely to forget --------------------------------------------------------
  const fading = views
    .filter((v) => v.retrievability != null && v.retrievability < 0.97 && !(v.due && new Date(v.due) <= new Date()))
    .sort((a, b) => (a.retrievability ?? 1) - (b.retrievability ?? 1))
    .slice(0, 5);

  const recent = views
    .filter((v) => v.profile.lastActivity)
    .sort((a, b) => (b.profile.lastActivity ?? "").localeCompare(a.profile.lastActivity ?? ""))
    .slice(0, 4);

  // ---- Learned ----------------------------------------------------------------
  const counts = Object.fromEntries(MASTERY_ORDER.map((s) => [s, 0])) as Record<MasteryState, number>;
  for (const v of views) counts[v.state]++;
  const learned = counts.familiar + counts.proficient + counts.mastered;
  const week = minutes.slice(-7).reduce((m, d) => m + d.minutes, 0);
  let streak = 0;
  for (let i = minutes.length - 1; i >= 0; i--) {
    if (minutes[i].minutes > 0) streak++;
    else if (i === minutes.length - 1) continue; // today not started yet
    else break;
  }
  const topErrors = (Object.entries(errors) as [ErrorType, number][]).filter(([e]) => e !== "unknown").sort((a, b) => b[1] - a[1]).slice(0, 4);

  const dateTitle = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const lede = fresh
    ? "Nothing learned yet, which makes this the best moment to decide where you’re heading."
    : plan.length
      ? `${plan.length} thing${plan.length > 1 ? "s" : ""} on today’s plan, about ${planMinutes} minutes${budget ? ` of your ${budget}-minute budget` : ""}.`
      : "Nothing due. A good day to go further, or to try something unfamiliar.";

  return (
    <div className="mx-auto max-w-6xl px-6 pb-24">
      <header className="border-b border-line pt-14 pb-10">
        <p className="label">Today</p>
        <h1 className="display mt-4 text-5xl md:text-7xl">{dateTitle}</h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-fg-2">{lede}</p>
      </header>

      {fresh && <Welcome ai={ai} />}

      <div className="mt-10 grid gap-px border border-line bg-line lg:grid-cols-[1fr_340px]">
        <section className="bg-bg p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="label">Today’s plan</h2>
            {plan.length > 0 && (
              <span className={clsx("mono text-[11px]", planMinutes > budget ? "text-accent" : "text-fg-3")}>
                ~{planMinutes} / {budget} min
              </span>
            )}
          </div>
          {plan.length === 0 ? (
            <p className="mt-6 text-sm text-fg-2">
              You’re clear. <Link className="link" href="/paths">Plan a goal or research project</Link> or <Link className="link" href="/universe">explore the universe</Link>.
            </p>
          ) : (
            <ol className="mt-5 border-t border-line">
              {plan.map((p, i) => (
                <li key={i}>
                  <Link href={p.href} className="group grid grid-cols-[28px_1fr_auto] items-start gap-4 border-b border-line py-4">
                    <span className="mono pt-0.5 text-[11px] text-fg-4">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="flex items-center gap-2.5">
                        <span className={clsx("chip", p.kind === "review" && "border-accent/50 text-accent")}>{KIND_LABEL[p.kind]}</span>
                        <span className="text-[15px] text-fg group-hover:text-white">{p.title}</span>
                      </span>
                      <span className="mt-1.5 block text-[13px] leading-relaxed text-fg-3">{p.detail}</span>
                    </span>
                    <span className="mono pt-0.5 text-[11px] text-fg-3">
                      {p.minutes} min <span className="ml-1 text-fg-4 group-hover:text-fg">→</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          {recent.length > 0 && (
            <div className="mt-10">
              <h2 className="label">Recently</h2>
              <ul className="mt-3 grid gap-px border border-line bg-line sm:grid-cols-2">
                {recent.map((v) => (
                  <li key={v.conceptId} className="bg-bg">
                    <Link href={`/learn/${v.conceptId}`} className="group flex items-center gap-3 px-4 py-3 hover:bg-bg-1">
                      <MasteryGlyph state={v.state} due={!!v.due && new Date(v.due) <= now} size={14} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] text-fg-2 group-hover:text-fg">{CONCEPT_BY_ID[v.conceptId]?.title}</span>
                        <span className="mono block text-[10.5px] text-fg-4">
                          {MASTERY_LABELS[v.state]} · {ago(v.profile.lastActivity!)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-px bg-line">
          <section className="bg-bg p-6">
            <h2 className="label">Goal</h2>
            {path && status ? (
              <>
                <p className="mt-3 text-[15px] leading-snug text-fg">{path.goal}</p>
                <div className="mt-4 h-px bg-line-2">
                  <div className="h-px bg-fg" style={{ width: `${status.progress * 100}%` }} />
                </div>
                <dl className="mono mt-3 grid grid-cols-2 gap-y-1 text-[11px] text-fg-3">
                  <dt>Progress</dt>
                  <dd className="text-right text-fg">{Math.round(status.progress * 100)}%</dd>
                  <dt>Concepts</dt>
                  <dd className="text-right">
                    {status.done.length}/{status.order.length}
                  </dd>
                  <dt>Remaining</dt>
                  <dd className="text-right">~{Math.round(status.remainingMinutes / 60)} h</dd>
                  <dt>Finish</dt>
                  <dd className={clsx("text-right", status.onTrack === false && "text-accent")}>
                    {status.projectedFinish ? fmtDate(status.projectedFinish) : "—"}
                    {status.onTrack === false && " · late"}
                  </dd>
                </dl>
                <Link href={`/paths/${path.id}`} className="link mt-4 inline-block text-[12px]">
                  Open path →
                </Link>
              </>
            ) : (
              <>
                <p className="mt-3 text-sm text-fg-2">No goal yet. Describe one in your own words and Continuum maps the prerequisites and a schedule.</p>
                <Link href="/paths" className="btn btn-sm mt-4">
                  Set a goal
                </Link>
              </>
            )}
          </section>
          <section className="bg-bg p-6">
            <h2 className="label">How much you know</h2>
            <p className="mt-3">
              <span className="display text-5xl">{learned}</span>
              <span className="ml-2 text-sm text-fg-3">of {CONCEPTS.length} concepts familiar or better</span>
            </p>
            <ul className="mt-4 space-y-1.5">
              {[...MASTERY_ORDER].reverse().filter((s) => s !== "unseen").map((s) => (
                <li key={s} className="flex items-center gap-2.5 text-[12.5px] text-fg-2">
                  <MasteryGlyph state={s} />
                  <span className="flex-1">{MASTERY_LABELS[s]}</span>
                  <span className="mono text-fg-3 tabular-nums">{counts[s]}</span>
                </li>
              ))}
            </ul>
            <p className="mono mt-4 text-[11px] text-fg-4">
              {week} min this week{streak > 1 ? ` · ${streak}-day streak` : ""}
            </p>
          </section>
        </aside>
      </div>

      <div className="mt-px grid gap-px border border-t-0 border-line bg-line md:grid-cols-3">
        <section className="bg-bg p-6">
          <h2 className="label">Likely to forget</h2>
          {fading.length === 0 ? (
            <p className="mt-4 text-[13px] text-fg-3">Once you’ve learned something, Continuum predicts when you’ll forget it. Those predictions appear here.</p>
          ) : (
            <ul className="mt-4 border-t border-line">
              {fading.map((v) => (
                <li key={v.conceptId} className="border-b border-line">
                  <Link href={`/learn/${v.conceptId}`} className="flex items-center gap-2.5 py-2 text-[13px] text-fg-2 hover:text-fg">
                    <MasteryGlyph state={v.state} />
                    <span className="min-w-0 flex-1 truncate">{CONCEPT_BY_ID[v.conceptId]?.title}</span>
                    <span className="mono text-[11px] text-fg-3" title="Predicted probability you'd recall it right now">
                      {Math.round((v.retrievability ?? 0) * 100)}%
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="bg-bg p-6">
          <h2 className="label">Where you’re struggling</h2>
          {struggling.length === 0 && topErrors.length === 0 ? (
            <p className="mt-4 text-[13px] text-fg-3">No pattern of mistakes yet. Errors you make in practice are classified (units, signs, assumptions…) and surface here.</p>
          ) : (
            <>
              <ul className="mt-4 border-t border-line">
                {struggling.slice(0, 3).map((v) => (
                  <li key={v.conceptId} className="border-b border-line">
                    <Link href={`/practice/${v.conceptId}`} className="flex items-center gap-2.5 py-2 text-[13px] text-fg-2 hover:text-fg">
                      <MasteryGlyph state={v.state} />
                      <span className="min-w-0 flex-1 truncate">{CONCEPT_BY_ID[v.conceptId]?.title}</span>
                      <span className="mono text-[11px] text-bad">{Math.round((v.profile.accuracy ?? 0) * 100)}%</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {topErrors.length > 0 && (
                <div className="mt-4">
                  <p className="label text-fg-4">Most common errors · 30 days</p>
                  <ul className="mt-2 space-y-1">
                    {topErrors.map(([e, n]) => (
                      <li key={e} className="flex justify-between text-[12.5px] text-fg-2">
                        <span>{ERROR_LABELS[e]}</span>
                        <span className="mono text-fg-3">{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </section>
        <section className="bg-bg p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="label">Reviews ahead</h2>
            <span className="mono text-[11px] text-fg-4">14 days</span>
          </div>
          <div className="mt-6">
            <Bars
              label="Reviews due per day, next 14 days"
              unit="due"
              highlightFirst
              data={forecast.map((d, i) => ({ key: d.date, label: i === 0 ? "Today" : fmtDate(d.date), value: d.count }))}
            />
          </div>
          <div className="mt-8 flex items-baseline justify-between">
            <h2 className="label">Study time</h2>
            <span className="mono text-[11px] text-fg-4">14 days</span>
          </div>
          <div className="mt-6">
            <Bars
              label="Minutes studied per day, last 14 days"
              unit="min"
              data={minutes.slice(-14).map((d, i, a) => ({ key: d.date, label: i === a.length - 1 ? "Today" : fmtDate(d.date), value: d.minutes }))}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

const KIND_LABEL: Record<PlanItem["kind"], string> = { review: "Review", lesson: "Lesson", practice: "Practice", start: "Start" };

function Welcome({ ai }: { ai: boolean }) {
  const steps = [
    { n: "01", title: "Set a goal", body: "“Understand how wings generate lift”, or paste your research project. Continuum finds what that requires, checks what you already know, schedules the rest, and adds tasks to do on your own project.", href: "/paths", cta: "Plan a goal or project" },
    { n: "02", title: "Explore the universe", body: "Every concept is a star. Foundations orbit the core; brightness is what you’ve mastered.", href: "/universe", cta: "Open the universe" },
    { n: "03", title: "Try a lesson", body: "Bernoulli’s equation, in ten short stages: predict, explore an instrument, work problems, explain it back.", href: "/learn/bernoulli", cta: "Begin" },
    {
      n: "04",
      title: ai ? "AI tutor is ready" : "Connect an AI model (optional)",
      body: ai
        ? "Select any text to branch into an explanation, or open the tutor from the header."
        : "Lessons, practice, review and instruments work without AI. Add your own API key to enable the tutor, explanations and generated lessons.",
      href: "/settings",
      cta: ai ? "Settings" : "Add a key",
    },
  ];
  return (
    <section className="mt-10 grid gap-px border border-line bg-line md:grid-cols-4">
      {steps.map((s) => (
        <Link key={s.n} href={s.href} className="group flex flex-col bg-bg p-6 transition-colors hover:bg-bg-1">
          <span className="mono text-[11px] text-fg-4">{s.n}</span>
          <h2 className="display mt-4 text-[28px] leading-tight">{s.title}</h2>
          <p className="mt-3 flex-1 text-[13px] leading-relaxed text-fg-3">{s.body}</p>
          <span className="label mt-6 text-fg-3 group-hover:text-fg">{s.cta} →</span>
        </Link>
      ))}
    </section>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function ago(iso: string) {
  const m = (Date.now() - new Date(iso).getTime()) / 60_000;
  if (m < 2) return "just now";
  if (m < 60) return `${Math.round(m)} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  const d = Math.round(m / 1440);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
