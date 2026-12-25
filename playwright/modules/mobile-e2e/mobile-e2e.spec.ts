import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");
const mobileRoot =
  process.env.MANA_MOBILE_ROOT || path.resolve(repoRoot, "..", "..", "mobile");
const maestroFlowsDir = path.join(repoRoot, "mobile", "maestro", "flows");

test.describe("Mobile Automation Integrity & Expo-Web E2E", () => {
  test("verifies Maestro E2E flows cover all 9 Expo apps with exact bundle identifiers", () => {
    const appsJsonPath = path.join(mobileRoot, "packages", "shared", "platform", "apps.json");
    expect(fs.existsSync(appsJsonPath), `Missing ${appsJsonPath}`).toBe(true);
    const apps = JSON.parse(fs.readFileSync(appsJsonPath, "utf8")) as Record<
      string,
      { name: string; identifier: string; home: string }
    >;

    const appKeys = Object.keys(apps);
    expect(appKeys.length).toBe(9);

    for (const key of appKeys) {
      const flowPath = path.join(maestroFlowsDir, `${key}-smoke.yaml`);
      expect(fs.existsSync(flowPath), `Missing Maestro flow for ${key}: ${flowPath}`).toBe(true);
      const yaml = fs.readFileSync(flowPath, "utf8");
      expect(yaml).toContain(`appId: ${apps[key].identifier}`);
      expect(yaml).toContain("launchApp:");
    }
  });

  test("verifies mobile shared n8nWorkflowService exposes domain workflows & Trust Check", () => {
    const svcPath = path.join(mobileRoot, "packages", "shared", "services", "n8nWorkflowService.ts");
    const testPath = path.join(
      mobileRoot,
      "packages",
      "shared",
      "__tests__",
      "services",
      "n8nWorkflowService.test.ts",
    );
    expect(fs.existsSync(svcPath)).toBe(true);
    expect(fs.existsSync(testPath)).toBe(true);

    const src = fs.readFileSync(svcPath, "utf8");
    for (const fn of [
      "evaluateMobileTrustCheck",
      "triageTicket",
      "parseReceipt",
      "screenCommercialTenantKyc",
      "calculateLeaseEscalation",
      "triageSosIncident",
    ]) {
      expect(src).toContain(fn);
    }
  });

  if (process.env.MOBILE_WEB_URL) {
    test("loads live Expo-Web mobile shell without runtime errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto(process.env.MOBILE_WEB_URL!, { waitUntil: "domcontentloaded" });
      await expect(page.locator("body")).not.toBeEmpty();
      expect(errors).toEqual([]);
    });
  }
});
