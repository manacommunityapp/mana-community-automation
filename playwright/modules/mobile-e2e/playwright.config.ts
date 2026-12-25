import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  use: { ...devices["Pixel 7"] },
  reporter: [["list"], ["html", { outputFolder: "../../../playwright-report/mobile-e2e", open: "never" }]],
});
