/**
 * The showcase hero: the app's own knowledge-universe engine, mounted on a
 * static page. Bundled into site/universe.js by scripts/build-site.ts, which
 * passes in the real concept graph with a sample learner's progress.
 */
import { UniverseEngine } from "@/components/universe/engine";
import type { UniverseData } from "@/components/universe/types";

const STATE_LABEL: Record<string, string> = {
  unseen: "Unseen",
  introduced: "Introduced",
  developing: "Developing",
  familiar: "Familiar",
  proficient: "Proficient",
  mastered: "Mastered",
};

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function text(el: Element | null, value: string) {
  if (el) el.textContent = value;
}

export function mount(data: UniverseData) {
  const root = document.documentElement;
  const hero = document.getElementById("hero");
  const host = document.getElementById("u-host");
  const labels = document.getElementById("u-labels");
  if (!hero || !host || !labels) return;
  if (!webglAvailable()) {
    root.classList.add("no-webgl");
    return;
  }

  const byId = new Map(data.concepts.map((c) => [c.id, c]));
  const courseById = new Map(data.courses.map((c) => [c.id, c]));
  const subjectById = new Map(data.subjects.map((s) => [s.id, s]));
  const unlocks = new Map<string, number>();
  for (const c of data.concepts) for (const p of c.prereqs) unlocks.set(p, (unlocks.get(p) ?? 0) + 1);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const card = document.getElementById("u-card");
  let engine: UniverseEngine | null = null;

  const showCard = (id: string | null) => {
    if (!card) return;
    const c = id ? byId.get(id) : undefined;
    if (!c) {
      card.hidden = true;
      return;
    }
    const course = courseById.get(c.course);
    const subject = course ? subjectById.get(course.subject) : undefined;
    text(card.querySelector("[data-f=where]"), [subject?.name, course?.name].filter(Boolean).join(" · "));
    text(card.querySelector("[data-f=title]"), c.title);
    text(card.querySelector("[data-f=summary]"), c.summary);
    const onPath = data.path?.order.includes(c.id);
    const state = `${STATE_LABEL[c.state] ?? c.state}${c.due ? " · review due" : ""}${onPath ? " · on the path" : ""}`;
    text(card.querySelector("[data-f=state]"), state);
    const n = c.prereqs.length;
    const u = unlocks.get(c.id) ?? 0;
    text(
      card.querySelector("[data-f=links]"),
      `${n} prerequisite${n === 1 ? "" : "s"} · unlocks ${u} · ${c.authored ? "authored lesson" : "AI lesson when a model is connected"}`,
    );
    card.hidden = false;
  };

  engine = new UniverseEngine(
    host,
    labels,
    data,
    { onHover: () => {}, onSelect: (id) => showCard(id) },
    { reducedMotion, wheelZoom: false },
  );

  // Keep the black hole centred in the space to the right of the headline.
  const copy = document.getElementById("hero-copy");
  const fit = () => {
    const wide = window.innerWidth >= 1100;
    const inset = wide && copy ? Math.round(copy.getBoundingClientRect().right * 0.8) : 0;
    engine?.setInset(inset, "left");
  };
  fit();
  window.addEventListener("resize", fit);

  // Only draw while the hero is on screen and the tab is visible.
  let onScreen = true;
  const sync = () => engine?.setPaused(!onScreen || document.hidden);
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    sync();
  }).observe(hero);
  document.addEventListener("visibilitychange", sync);

  // Subject chips light up one galaxy at a time.
  const chips = [...document.querySelectorAll<HTMLButtonElement>("[data-galaxy]")];
  let active: string | null = null;
  for (const chip of chips) {
    chip.addEventListener("click", () => {
      active = active === chip.dataset.galaxy ? null : (chip.dataset.galaxy ?? null);
      for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.galaxy === active));
      if (!active) {
        engine?.setHighlight(null);
        return;
      }
      const ids = data.concepts.filter((c) => courseById.get(c.course)?.subject === active).map((c) => c.id);
      engine?.setHighlight(new Set(ids));
      // Pull back so the whole galaxy is in view.
      engine?.select(null, false);
      engine?.resetView();
      showCard(null);
    });
  }

  document.getElementById("u-close")?.addEventListener("click", () => {
    engine?.select(null, false);
    engine?.resetView();
    showCard(null);
  });
  document.getElementById("u-reset")?.addEventListener("click", () => {
    engine?.select(null, false);
    engine?.resetView();
    showCard(null);
  });

  // Fade the scene in once the first frames are drawn.
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("u-ready")));
}
