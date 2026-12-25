import { defineConfig, devices } from "@playwright/test";
import { viteWebServer } from "./shared/portal-urls.ts";

export default defineConfig({
  testDir: "./modules",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "../playwright-report/all", open: "never" }],
  ],
  use: {
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "procurement", testMatch: "**/procurement/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "cpos-crm", testMatch: "**/cpos-crm/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "community-admin", testMatch: "**/community-admin/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "resident-hub", testMatch: "**/resident-hub/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "vendor-commerce", testMatch: "**/vendor-commerce/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "operations-gate", testMatch: "**/operations-gate/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "super-admin", testMatch: "**/super-admin/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "sports", testMatch: "**/sports/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "healthcare", testMatch: "**/healthcare/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "education", testMatch: "**/education/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "service-provider", testMatch: "**/service-provider/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "workforce", testMatch: "**/workforce/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "contracts", testMatch: "**/contracts/**/*.spec.ts" },
    { name: "performance", testMatch: "**/performance/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "n8n-workflows", testMatch: "**/n8n-workflows/**/*.spec.ts" },
    { name: "mobile-e2e", testMatch: "**/mobile-e2e/**/*.spec.ts", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    viteWebServer("community-admin"),
    viteWebServer("vendor"),
    viteWebServer("resident"),
    viteWebServer("operations"),
    viteWebServer("super-admin"),
    viteWebServer("sports"),
    viteWebServer("healthcare"),
    viteWebServer("education"),
    viteWebServer("service-provider"),
    viteWebServer("workforce"),
  ],
});
