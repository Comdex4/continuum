import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { PACKAGE_INFO, SCI_IMPORTS, SCI_PACKAGES, describePackages, packageClosure, packageList, packagesFor } from "@/lib/code/packages";
import { explainError } from "@/lib/code/explain";
import { pythonEngine } from "./helpers/code-runner";

const ROOT = path.resolve(__dirname, "../..");
const WHEELS = path.join(ROOT, "public/runtimes/pyodide");
const LOCK = () => JSON.parse(readFileSync(path.join(ROOT, "node_modules/pyodide/pyodide-lock.json"), "utf8"));

describe("scientific package list", () => {
  it("matches the list scripts/copy-runtimes.mjs downloads", () => {
    const script = readFileSync(path.join(ROOT, "scripts/copy-runtimes.mjs"), "utf8");
    const m = script.match(/const SCI_PACKAGES = (\[[^\]]*\]);/);
    expect(m, "SCI_PACKAGES not found in copy-runtimes.mjs").toBeTruthy();
    expect(JSON.parse(m![1])).toEqual([...SCI_PACKAGES]);
  });

  it("finds a package's dependencies in a lock file", () => {
    const lock = {
      packages: {
        a: { file_name: "a.whl", depends: ["B", "c"] },
        b: { file_name: "b.whl", depends: ["a"] },
        c: { file_name: "c.whl" },
        d: { file_name: "d.whl" },
      },
    };
    expect(packageClosure(lock, ["a"]).sort()).toEqual(["a", "b", "c"]);
    expect(packageClosure(lock, ["missing", "D"])).toEqual(["d"]);
  });

  it("covers the real lock file: each package's needs are exactly the other offered packages it depends on", () => {
    const lock = LOCK();
    expect(packageClosure(lock, ["numpy"])).toEqual(["numpy"]);
    for (const p of SCI_PACKAGES) {
      const closure = packageClosure(lock, [p]);
      expect(closure).toContain(p);
      const offered = closure.filter((k) => k !== p && (SCI_PACKAGES as readonly string[]).includes(k));
      expect(offered.sort(), p).toEqual([...PACKAGE_INFO[p].needs].sort());
      expect(lock.packages[p].imports, p).toContain(PACKAGE_INFO[p].module);
      expect(SCI_IMPORTS[PACKAGE_INFO[p].module], p).toBe(p);
    }
    const all = packageClosure(lock, SCI_PACKAGES);
    expect(all.length).toBeLessThan(30);
    expect(all).not.toContain("statsmodels");
  });

  it.skipIf(!existsSync(path.join(WHEELS, "pyodide-lock.json")))("states download sizes that match the files", () => {
    const lock = LOCK();
    for (const p of SCI_PACKAGES) {
      const own = new Set(packageClosure(lock, [p]));
      for (const k of packageClosure(lock, PACKAGE_INFO[p].needs)) own.delete(k);
      const files = [...own].map((k) => path.join(WHEELS, lock.packages[k].file_name));
      if (!files.every((f) => existsSync(f))) continue;
      const mb = files.reduce((s, f) => s + statSync(f).size, 0) / 1e6;
      expect(Math.abs(mb - PACKAGE_INFO[p].mb), `${p}: ${mb.toFixed(2)} MB`).toBeLessThan(0.75);
    }
  });

  it("maps imports to packages, adding dependencies, in a fixed order", () => {
    expect(packagesFor(["matplotlib"])).toEqual(["numpy", "matplotlib"]);
    expect(packagesFor(["scipy", "numpy"])).toEqual(["numpy", "scipy"]);
    expect(packagesFor(["mpl_toolkits", "scipy", "os"])).toEqual(["numpy", "matplotlib", "scipy"]);
    expect(packagesFor(["pandas", "matplotlib"])).toEqual(["numpy", "matplotlib", "pandas"]);
    expect(packagesFor(["sympy"])).toEqual(["sympy"]);
    expect(packagesFor(["sklearn"])).toEqual(["numpy", "scipy", "scikit-learn"]);
    expect(packagesFor(["math", "collections", "statsmodels", "seaborn"])).toEqual([]);
    for (const p of SCI_PACKAGES) for (const d of PACKAGE_INFO[p].needs) expect(SCI_PACKAGES.indexOf(d)).toBeLessThan(SCI_PACKAGES.indexOf(p));
  });

  it("describes a download in words", () => {
    expect(describePackages(["numpy"])).toBe("NumPy (about 3 MB, downloaded once)");
    expect(describePackages(["numpy", "matplotlib"])).toBe("NumPy and Matplotlib (about 13 MB, downloaded once)");
    expect(describePackages(["numpy", "matplotlib", "scipy"])).toBe("NumPy, Matplotlib and SciPy (about 27 MB, downloaded once)");
    expect(describePackages(["numpy", "scipy", "scikit-learn"])).toBe("NumPy, SciPy and scikit-learn (about 22 MB, downloaded once)");
    expect(packageList()).toBe("NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn");
  });

  it("explains a failed package load and a module that isn't available", () => {
    expect(explainError({ type: "PackageError", message: "x", line: null, text: "x" })?.title).toMatch(/didn't load/);
    const body = explainError({ type: "ModuleNotFoundError", message: "No module named 'statsmodels'", line: null, text: "" })?.body;
    expect(body).toMatch(/NumPy, Matplotlib, SciPy, pandas, SymPy and scikit-learn/);
    expect(body).toMatch(/imported as sklearn/);
    const plotting = { type: "ImportError", message: 'matplotlib is required for plotting when the default backend "matplotlib" is selected.', line: 3, text: "" };
    expect(explainError(plotting)?.body).toMatch(/import matplotlib\.pyplot as plt/);
  });
});

describe("loading packages in the Python engine", () => {
  it("loads only what the code imports, once, including imports inside functions", async () => {
    const py = await pythonEngine();
    expect(await py.prepare!("import math\nprint(math.pi)")).toEqual({ loaded: [] });
    expect(await py.prepare!("def f(:\n    import numpy")).toEqual({ loaded: [] }); // a syntax error is reported by the run, not here

    const code = "def solve():\n    from scipy.integrate import quad\n    return quad(lambda x: x * x, 0, 3)[0]\nprint(round(solve(), 6))";
    expect(await py.prepare!(code)).toEqual({ loaded: ["numpy", "scipy"] });
    expect(await py.prepare!(code)).toEqual({ loaded: [] });
    const r = py.run(code);
    expect(r.error).toBeNull();
    expect(r.stdout.trim()).toBe("9.0");
  }, 120_000);

  it("leaves other third-party imports, even ones in Pyodide's lock file, to fail with a clear error", async () => {
    const py = await pythonEngine();
    expect(await py.prepare!("import statsmodels.api as sm")).toEqual({ loaded: [] });
    const r = py.run("import statsmodels.api as sm");
    expect(r.error?.type).toBe("ModuleNotFoundError");
  }, 60_000);

  it("returns figures drawn with Matplotlib and converts NumPy results", async () => {
    const py = await pythonEngine();
    const code = "import numpy as np\nimport matplotlib.pyplot as plt\nx = np.linspace(0, 1, 5)\nplt.plot(x, x**2)\nprint(x.sum())";
    await py.prepare!(code);
    const r = py.run(code);
    expect(r.error).toBeNull();
    expect(r.stdout.trim()).toBe("2.5");
    expect(r.images).toHaveLength(1);
    expect(Buffer.from(r.images![0], "base64").subarray(1, 4).toString()).toBe("PNG");

    const fn = "import numpy as np\ndef f(n):\n    return np.arange(n) * 0.5, np.float64(2.5), np.int64(3), np.bool_(True)";
    const c = py.call(fn, { kind: "function", name: "f", params: ["n"], returns: "any" }, [3]);
    expect(c.error).toBeUndefined();
    expect(c.value).toEqual([[0, 0.5, 1], 2.5, 3, true]);
  }, 60_000);

  it("loads pandas, SymPy and scikit-learn (imported as sklearn) and converts pandas results", async () => {
    const py = await pythonEngine();
    const code = [
      "import pandas as pd",
      "import sympy as sp",
      "from sklearn.linear_model import LinearRegression",
      "x = sp.symbols('x')",
      "df = pd.DataFrame({'h': [1.0, 2.0, 3.0], 'T': [3.0, 5.0, 7.0]})",
      "m = LinearRegression().fit(df[['h']], df['T'])",
      "print(sp.diff(x**3, x), round(float(m.coef_[0]), 6), round(float(m.intercept_), 6))",
    ].join("\n");
    const prep = await py.prepare!(code);
    expect(prep.error).toBeUndefined();
    expect(prep.loaded).toEqual(expect.arrayContaining(["pandas", "sympy", "scikit-learn"]));
    const r = py.run(code);
    expect(r.error).toBeNull();
    expect(r.stdout.trim()).toBe("3*x**2 2.0 1.0");

    const fn = "import pandas as pd\ndef f(n):\n    s = pd.Series(range(n), index=list('abc')[:n])\n    return s * 2, s.index, pd.Timestamp('2024-03-01'), pd.DataFrame({'a': [1, 2]})";
    const c = py.call(fn, { kind: "function", name: "f", params: ["n"], returns: "any" }, [3]);
    expect(c.error).toBeUndefined();
    expect(c.value).toEqual([{ a: 0, b: 2, c: 4 }, ["a", "b", "c"], "2024-03-01T00:00:00", { a: { "0": 1, "1": 2 } }]);
  }, 120_000);

  it("keeps runtime warnings from scikit-learn's thread-pool probe out of the output", async () => {
    const py = await pythonEngine();
    const code = "import numpy as np\nfrom sklearn.cluster import KMeans\nX = np.array([[0.0], [0.1], [5.0], [5.1]])\nprint(sorted(KMeans(n_clusters=2, n_init=3, random_state=0).fit(X).cluster_centers_.ravel().round(2).tolist()))";
    await py.prepare!(code);
    for (let i = 0; i < 2; i++) {
      const r = py.run(code);
      expect(r.error).toBeNull();
      expect(r.stdout).toBe("[0.05, 5.05]\n");
    }
  }, 120_000);
});
