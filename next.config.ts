import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  // PGlite ships a WASM Postgres build that must be loaded from node_modules at runtime.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Python wheels carry their version in the file name, so a cached copy never
  // goes stale: browsers keep them instead of revalidating on every visit.
  async headers() {
    return [{ source: "/runtimes/pyodide/:wheel(.+\\.whl)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
