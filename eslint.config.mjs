import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // React Compiler advisories. The code base deliberately uses the
      // "latest value in a ref" pattern for animation loops and callbacks,
      // fetches data in effects keyed on their inputs, and reads the clock in
      // server components (rendered per request). Kept visible as warnings.
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      // Download endpoints under /api are not pages; plain <a> is correct.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    // Pyodide and its wheels, copied in by scripts/copy-runtimes.mjs.
    "public/runtimes/**",
  ]),
]);

export default eslintConfig;
