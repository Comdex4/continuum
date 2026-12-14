import { CONCEPTS, COURSES, SUBJECTS } from "@/content/graph";
import { DEPTH } from "@/lib/learning/curriculum";

/**
 * Deterministic layout of the knowledge universe.
 *
 * The universe is a disc. Each subject (galaxy) owns an angular sector sized
 * by its number of concepts. Radius grows with prerequisite depth, so
 * foundations sit near the luminous core and the frontier is at the rim:
 * learning moves you outward. Courses (solar systems) cluster within their
 * sector; concepts (stars) orbit their course's centre.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface UniverseLayout {
  concepts: Record<string, Vec3>;
  courses: Record<string, { center: Vec3; radius: number }>;
  subjects: Record<string, { angle: number; labelAt: Vec3 }>;
  maxRadius: number;
}

function rand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 13), 2246822507);
    h = Math.imul(h ^ (h >>> 16), 3266489909);
    return ((h >>> 0) % 100000) / 100000;
  };
}

export const CORE_RADIUS = 10;
const DEPTH_STEP = 5.2;

export function computeLayout(): UniverseLayout {
  const total = CONCEPTS.length;
  const subjects: UniverseLayout["subjects"] = {};
  const courses: UniverseLayout["courses"] = {};
  const concepts: UniverseLayout["concepts"] = {};
  let angle = -Math.PI / 2;
  const gap = 0.12;
  const usable = Math.PI * 2 - gap * SUBJECTS.length;
  let maxRadius = 0;
  for (const s of SUBJECTS) {
    const sConcepts = CONCEPTS.filter((c) => courseSubject(c.course) === s.id);
    const span = (sConcepts.length / total) * usable;
    const a0 = angle;
    const sCourses = COURSES.filter((c) => c.subject === s.id).sort((a, b) => a.order - b.order);
    sCourses.forEach((course, ci) => {
      const cs = CONCEPTS.filter((c) => c.course === course.id);
      if (!cs.length) return;
      const meanDepth = cs.reduce((m, c) => m + (DEPTH[c.id] ?? 0), 0) / cs.length;
      const r = CORE_RADIUS + 4 + meanDepth * DEPTH_STEP;
      // Spread courses across the sector; alternate slightly in radius to avoid overlaps.
      const t = sCourses.length === 1 ? 0.5 : (ci + 0.5) / sCourses.length;
      const theta = a0 + t * span;
      const rnd = rand(course.id);
      const rr = r + (rnd() - 0.5) * 4;
      const center = { x: Math.cos(theta) * rr, y: (rnd() - 0.5) * 3, z: Math.sin(theta) * rr };
      const clusterR = 2.2 + Math.sqrt(cs.length) * 1.5;
      courses[course.id] = { center, radius: clusterR };
      cs.sort((a, b) => (DEPTH[a.id] ?? 0) - (DEPTH[b.id] ?? 0)).forEach((c, k) => {
        const rc = rand(c.id);
        const golden = k * 2.39996 + rc() * 0.4;
        const rad = cs.length === 1 ? 0 : 1.6 + (clusterR - 1.6) * Math.sqrt((k + 0.5) / cs.length);
        // Within a course, deeper concepts lean outward.
        const outward = ((DEPTH[c.id] ?? 0) - meanDepth) * 1.2;
        concepts[c.id] = {
          x: center.x + Math.cos(golden) * rad + Math.cos(theta) * outward,
          y: center.y + (rc() - 0.5) * 2.2,
          z: center.z + Math.sin(golden) * rad + Math.sin(theta) * outward,
        };
        maxRadius = Math.max(maxRadius, Math.hypot(concepts[c.id].x, concepts[c.id].z));
      });
    });
    const mid = a0 + span / 2;
    const labelR = CORE_RADIUS + 4 + (Math.max(...sConcepts.map((c) => DEPTH[c.id] ?? 0)) + 1.8) * DEPTH_STEP;
    subjects[s.id] = { angle: mid, labelAt: { x: Math.cos(mid) * labelR, y: 0, z: Math.sin(mid) * labelR } };
    angle += span + gap;
  }
  separate(concepts, 1.3);
  return { concepts, courses, subjects, maxRadius };
}

/**
 * Clusters from neighbouring courses can overlap. Push any two stars closer
 * than `min` apart along the line between them (deterministic, a few passes),
 * so every star stays clickable.
 */
function separate(points: Record<string, Vec3>, min: number) {
  const ids = Object.keys(points).sort();
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = points[ids[i]];
        const b = points[ids[j]];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dz = b.z - a.z;
        let d = Math.hypot(dx, dy, dz);
        if (d >= min) continue;
        if (d < 1e-6) {
          dx = 1;
          dy = 0;
          dz = 0;
          d = 1;
        }
        const push = (min - d) / 2 / d;
        a.x -= dx * push;
        a.y -= dy * push;
        a.z -= dz * push;
        b.x += dx * push;
        b.y += dy * push;
        b.z += dz * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
}

function courseSubject(courseId: string) {
  return COURSES.find((c) => c.id === courseId)?.subject;
}
