/**
 * Scientific packages the Python sandbox can load. They are Pyodide wheels
 * downloaded once into public/runtimes/pyodide by scripts/copy-runtimes.mjs
 * (checked against the lock file's hashes) and loaded from the app's own
 * origin the first time learner code imports them. Nothing else can be
 * installed: the worker's network gate only lets through these files.
 *
 * Keep SCI_PACKAGES in step with the list in scripts/copy-runtimes.mjs
 * (tests/unit/sci.test.ts checks this).
 */

/** Top-level packages on offer; their dependencies come with them. */
export const SCI_PACKAGES = ["numpy", "matplotlib", "scipy"] as const;
export type SciPackage = (typeof SCI_PACKAGES)[number];

/** Import name → package. */
export const SCI_IMPORTS: Record<string, SciPackage> = {
  numpy: "numpy",
  matplotlib: "matplotlib",
  mpl_toolkits: "matplotlib",
  scipy: "scipy",
};

/** Download size counts the package and its own dependencies, apart from NumPy. */
export const PACKAGE_INFO: Record<SciPackage, { label: string; mb: number; needs: SciPackage[] }> = {
  numpy: { label: "NumPy", mb: 3, needs: [] },
  matplotlib: { label: "Matplotlib", mb: 10, needs: ["numpy"] },
  scipy: { label: "SciPy", mb: 14, needs: ["numpy"] },
};

interface LockLike {
  packages: Record<string, { file_name: string; depends?: string[] }>;
}

/** Every lock-file package needed by `roots`, dependencies included. */
export function packageClosure(lock: LockLike, roots: readonly string[]): string[] {
  const out = new Set<string>();
  const visit = (name: string) => {
    const key = name.toLowerCase();
    if (out.has(key) || !lock.packages[key]) return;
    out.add(key);
    for (const d of lock.packages[key].depends ?? []) visit(d);
  };
  roots.forEach(visit);
  return [...out];
}

/**
 * Packages that a piece of code needs, from its top-level import names,
 * with the ones they depend on, in a fixed order (NumPy first).
 */
export function packagesFor(importNames: string[]): SciPackage[] {
  const want = new Set<SciPackage>();
  for (const n of importNames) {
    const p = SCI_IMPORTS[n];
    if (!p) continue;
    want.add(p);
    PACKAGE_INFO[p].needs.forEach((d) => want.add(d));
  }
  return SCI_PACKAGES.filter((p) => want.has(p));
}

/** "NumPy and Matplotlib (about 13 MB, downloaded once)". */
export function describePackages(pkgs: readonly SciPackage[]): string {
  const names = pkgs.map((p) => PACKAGE_INFO[p].label);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  const mb = pkgs.reduce((s, p) => s + PACKAGE_INFO[p].mb, 0);
  return `${list} (about ${mb} MB, downloaded once)`;
}
