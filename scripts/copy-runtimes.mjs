// Prepares the Python sandbox's runtime under public/runtimes/pyodide so the
// browser loads everything from the app's own origin:
//
// 1. Copies Pyodide (Python compiled to WebAssembly) from node_modules.
// 2. Downloads the scientific packages learners may import (NumPy,
//    Matplotlib, SciPy, pandas, SymPy, scikit-learn and their dependencies)
//    once from the Pyodide CDN and checks every file against the SHA-256 in
//    Pyodide's lock file. Set CONTINUUM_SKIP_SCI=1 to skip this; without the
//    files, importing those packages in the sandbox reports that they aren't
//    installed.
//
// Runs on postinstall, predev and prebuild. Network failures only warn.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

/** Keep in step with SCI_PACKAGES in src/lib/code/packages.ts. */
const SCI_PACKAGES = ["numpy", "matplotlib", "scipy", "pandas", "sympy", "scikit-learn"];

const require = createRequire(import.meta.url);
// fileURLToPath, not URL.pathname: on Windows the pathname is "/C:/…", which Node
// turns into "C:\C:\…" on mkdir.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

let src;
try {
  src = dirname(require.resolve("pyodide/package.json"));
} catch {
  console.warn("[copy-runtimes] pyodide is not installed; the Python sandbox will be unavailable.");
  process.exit(0);
}
const dest = join(root, "public", "runtimes", "pyodide");
mkdirSync(dest, { recursive: true });
let copied = 0;
for (const f of files) {
  const from = join(src, f);
  const to = join(dest, f);
  if (!existsSync(from)) {
    console.warn(`[copy-runtimes] missing ${f} in pyodide package`);
    continue;
  }
  if (existsSync(to) && statSync(to).size === statSync(from).size && statSync(to).mtimeMs >= statSync(from).mtimeMs) continue;
  cpSync(from, to);
  copied++;
}
if (copied) console.log(`[copy-runtimes] copied ${copied} Pyodide file(s) to public/runtimes/pyodide`);

if (process.env.CONTINUUM_SKIP_SCI) process.exit(0);

const version = JSON.parse(readFileSync(join(src, "package.json"), "utf8")).version;
const lock = JSON.parse(readFileSync(join(src, "pyodide-lock.json"), "utf8"));
const need = new Set();
const visit = (name) => {
  const key = name.toLowerCase();
  if (need.has(key) || !lock.packages[key]) return;
  need.add(key);
  for (const d of lock.packages[key].depends ?? []) visit(d);
};
SCI_PACKAGES.forEach(visit);

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const missing = [...need].map((k) => lock.packages[k]).filter((p) => {
  const to = join(dest, p.file_name);
  return !existsSync(to) || sha256(readFileSync(to)) !== p.sha256;
});
if (!missing.length) process.exit(0);

const base = `https://cdn.jsdelivr.net/pyodide/v${version}/full/`;
console.log(`[copy-runtimes] downloading ${missing.length} scientific Python package file(s) from ${base}`);
let failed = 0;
for (const p of missing) {
  try {
    const res = await fetch(base + p.file_name, { signal: AbortSignal.timeout(120_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (sha256(buf) !== p.sha256) throw new Error("checksum mismatch");
    writeFileSync(join(dest, p.file_name), buf);
  } catch (e) {
    failed++;
    console.warn(`[copy-runtimes] could not fetch ${p.file_name}: ${e.message}`);
  }
}
if (failed) console.warn(`[copy-runtimes] ${failed} package(s) missing; some scientific imports (${SCI_PACKAGES.join(", ")}) may fail in the sandbox. Run "node scripts/copy-runtimes.mjs" again with network access.`);
else console.log("[copy-runtimes] scientific Python packages ready");
