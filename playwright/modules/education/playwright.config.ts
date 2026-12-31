import { defineConfig, devices } from "@playwright/test";
import { viteWebServer } from "../../shared/portal-urls.ts";

export default defineConfig({
  testDir: ".",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { outputFolder: "../../../playwright-report/education", open: "never" }]],
  use: { trace: "on-first-retry", screenshot: "only-on-failure", video: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer:
    process.env.E2E_USE_LIVE === "1"
      ? undefined
      : [
          viteWebServer("education"),
          viteWebServer("super-admin"),
          viteWebServer("resident"),
        ],
});
