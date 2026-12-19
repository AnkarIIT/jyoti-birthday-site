import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke tests against the built site, not the dev server — they have to catch
 * problems that only show up after bundling (chunk splits, hashed asset URLs).
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["line"]] : "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
  },
  projects: [
    {
      // Chromium with the iPhone's viewport, UA and touch — WebKit would be
      // more faithful but needs a second browser download, and the layout
      // rules being tested are the same.
      name: "mobile",
      use: { ...devices["iPhone 13"], browserName: "chromium" },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
