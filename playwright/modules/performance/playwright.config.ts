import { defineConfig, devices } from "@playwright/test";
import { viteWebServer } from "../../shared/portal-urls.ts";

export default defineConfig({
  testDir: ".",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { outputFolder: "../../../playwright-report/performance", open: "never" }]],
  use: { trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [viteWebServer("community-admin"), viteWebServer("resident")],
});
