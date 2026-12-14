import { defineConfig, devices } from "@playwright/test";

const external = process.env.E2E_BASE_URL;
const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = external ?? `http://localhost:${port}`;

/**
 * End-to-end tests.
 *
 * By default this builds the app and serves it with `next start` on port 3100
 * against a separate embedded database in .data/e2e, so the suite never touches
 * your own learning data (some tests record practice attempts). Set
 * E2E_BASE_URL to run against a server you started yourself instead.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "off",
    // Use a preinstalled Chromium instead of Playwright's download, if given.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : undefined,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : undefined } }],
  webServer: external
    ? undefined
    : {
        command: `node scripts/copy-runtimes.mjs && npx next build && npx next start --port ${port}`,
        url: `${baseURL}/api/state`,
        env: { PGLITE_DIR: ".data/e2e" },
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
      },
});
