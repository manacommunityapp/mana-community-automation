import { defineConfig, devices } from "@playwright/test";
import { viteWebServer } from "../../shared/portal-urls.ts";

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 90_000,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.02,
      animations: "disabled",
    },
  },
  snapshotPathTemplate: "{testDir}/__snapshots__/{arg}{ext}",
  reporter: [
    ["list"],
    ["html", { outputFolder: "../../../playwright-report/visual", open: "never" }],
  ],
  use: {
    ...devices["Desktop Chrome"],
    screenshot: "only-on-failure",
  },
  webServer: [
    viteWebServer("resident"),
    viteWebServer("community-admin"),
    viteWebServer("operations"),
    viteWebServer("vendor"),
  ],
});
