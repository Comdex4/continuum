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

/** Top-level packages on offer (lock-file names); their dependencies come with them. */
export const SCI_PACKAGES = ["numpy", "matplotlib", "scipy", /* Batch V */ "pandas", "sympy", "scikit-learn"] as const;
export type SciPackage = (typeof SCI_PACKAGES)[number];

/** Import name → package. */
export const SCI_IMPORTS: Record<string, SciPackage> = {
  numpy: "numpy",
  matplotlib: "matplotlib",
  mpl_toolkits: "matplotlib",
  scipy: "scipy",
  // Batch V: pandas, SymPy and scikit-learn
  pandas: "pandas",
  sympy: "sympy",
  mpmath: "sympy",
  sklearn: "scikit-learn",
};

/**
 * `module` is what code imports (scikit-learn is imported as sklearn).
 * `needs` lists the other packages on offer that it depends on, and `mb`
 * counts the package and its remaining dependencies, without those (the
 * sizes are checked against the downloaded files in tests/unit/sci.test.ts).
 */
export const PACKAGE_INFO: Record<SciPackage, { label: string; module: string; mb: number; needs: SciPackage[] }> = {
  numpy: { label: "NumPy", module: "numpy", mb: 3, needs: [] },
  matplotlib: { label: "Matplotlib", module: "matplotlib", mb: 10, needs: ["numpy"] },
  scipy: { label: "SciPy", module: "scipy", mb: 14, needs: ["numpy"] },
  // Batch V: pandas, SymPy and scikit-learn
  pandas: { label: "pandas", module: "pandas", mb: 5, needs: ["numpy"] },
  sympy: { label: "SymPy", module: "sympy", mb: 5, needs: [] },
  "scikit-learn": { label: "scikit-learn", module: "sklearn", mb: 5, needs: ["numpy", "scipy"] },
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
 * with the ones they depend on, in a fixed order (dependencies first).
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

/** "NumPy, Matplotlib and SciPy": the packages' names as a list in words (all of them by default). */
export function packageList(pkgs: readonly SciPackage[] = SCI_PACKAGES): string {
  const names = pkgs.map((p) => PACKAGE_INFO[p].label);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
}

/** "NumPy and Matplotlib (about 13 MB, downloaded once)". */
export function describePackages(pkgs: readonly SciPackage[]): string {
  const mb = pkgs.reduce((s, p) => s + PACKAGE_INFO[p].mb, 0);
  return `${packageList(pkgs)} (about ${mb} MB, downloaded once)`;
}
