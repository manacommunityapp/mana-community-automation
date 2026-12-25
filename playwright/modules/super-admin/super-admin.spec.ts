import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachSuperAdminBackend, createInitialSuperAdminState } from "./fixtures/super-admin-backend.ts";

test.describe("Super Admin Platform Control E2E", () => {
  test("filters platform communities and creates a new SaaS subscription plan", async ({ page }) => {
    const state = createInitialSuperAdminState();
    await attachSuperAdminBackend(page, state);

    await page.goto(PORTAL_URLS["super-admin"]);
    await expect(page.getByRole("heading", { name: "Platform overview" })).toBeVisible();
    await page.getByRole("link", { name: "Communities" }).click();
    await expect(page.getByRole("heading", { name: "Communities" })).toBeVisible();
    await expect(page.getByText("Oakridge Residency")).toBeVisible();
    await page.getByLabel("Search communities").fill("Green Meadows");
    await expect(page.getByText("Green Meadows")).toBeVisible();

    await page.getByRole("link", { name: "Subscriptions" }).click();
    await expect(page.getByRole("heading", { name: "Subscriptions" })).toBeVisible();
    await page.getByRole("button", { name: "Add subscription" }).click();
    await page.getByLabel("Community").selectOption("2");
    await page.getByLabel("Plan code").fill("PRO_PLUS");
    await page.getByLabel("Plan name").fill("Mana Pro Plus");
    await page.getByLabel("Recurring amount").fill("9999");
    await page.getByRole("button", { name: "Save subscription" }).click();
    await expect(page.getByText("Mana Pro Plus")).toBeVisible();
  });
});
