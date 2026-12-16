import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PACKAGE_INFO, SCI_PACKAGES, describePackages, packageClosure, packagesFor } from "@/lib/code/packages";
import { explainError } from "@/lib/code/explain";
import { pythonEngine } from "./helpers/code-runner";

const ROOT = path.resolve(__dirname, "../..");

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

  it("covers the real lock file: every package depends on NumPy and nothing outside the closure", () => {
    const lock = JSON.parse(readFileSync(path.join(ROOT, "node_modules/pyodide/pyodide-lock.json"), "utf8"));
    expect(packageClosure(lock, ["numpy"])).toEqual(["numpy"]);
    for (const p of SCI_PACKAGES) {
      const closure = packageClosure(lock, [p]);
      expect(closure).toContain(p);
      expect(closure).toContain("numpy");
    }
    const all = packageClosure(lock, SCI_PACKAGES);
    expect(all.length).toBeLessThan(30);
  });

  it("maps imports to packages, adding dependencies, in a fixed order", () => {
    expect(packagesFor(["matplotlib"])).toEqual(["numpy", "matplotlib"]);
    expect(packagesFor(["scipy", "numpy"])).toEqual(["numpy", "scipy"]);
    expect(packagesFor(["mpl_toolkits", "scipy", "os"])).toEqual(["numpy", "matplotlib", "scipy"]);
    expect(packagesFor(["math", "collections", "pandas"])).toEqual([]);
    for (const p of SCI_PACKAGES) for (const d of PACKAGE_INFO[p].needs) expect(SCI_PACKAGES.indexOf(d)).toBeLessThan(SCI_PACKAGES.indexOf(p));
  });

  it("describes a download in words", () => {
    expect(describePackages(["numpy"])).toBe("NumPy (about 3 MB, downloaded once)");
    expect(describePackages(["numpy", "matplotlib"])).toBe("NumPy and Matplotlib (about 13 MB, downloaded once)");
    expect(describePackages(["numpy", "matplotlib", "scipy"])).toBe("NumPy, Matplotlib and SciPy (about 27 MB, downloaded once)");
  });

  it("explains a failed package load and a module that isn't available", () => {
    expect(explainError({ type: "PackageError", message: "x", line: null, text: "x" })?.title).toMatch(/didn't load/);
    expect(explainError({ type: "ModuleNotFoundError", message: "No module named 'pandas'", line: null, text: "" })?.body).toMatch(/NumPy, Matplotlib and SciPy/);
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

  it("leaves other third-party imports to fail with a clear error", async () => {
    const py = await pythonEngine();
    expect(await py.prepare!("import pandas")).toEqual({ loaded: [] });
    const r = py.run("import pandas");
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
});
