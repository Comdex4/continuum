// Copies the Pyodide runtime (Python compiled to WebAssembly) from
// node_modules into public/runtimes so the code sandbox can load it from the
// app's own origin, with no CDN. Runs on postinstall, predev and prebuild.
import { cpSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = join(dirname(new URL(import.meta.url).pathname), "..");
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
