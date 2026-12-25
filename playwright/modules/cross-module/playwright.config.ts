import { defineConfig, devices } from "@playwright/test";
import { viteWebServer } from "../../shared/portal-urls.ts";

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "../../../playwright-report/cross-module", open: "never" }],
  ],
  use: {
    ...devices["Desktop Chrome"],
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: [
    viteWebServer("resident"),
    viteWebServer("community-admin"),
    viteWebServer("operations"),
    viteWebServer("healthcare"),
    viteWebServer("service-provider"),
  ],
});
