import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachHealthcareBackend, createInitialHealthcareState } from "./fixtures/healthcare-backend.ts";

test.describe("Healthcare Portal E2E", () => {
  test("reviews diagnostic SLA queue and marks report delivered", async ({ page }) => {
    const state = createInitialHealthcareState();
    await attachHealthcareBackend(page, state);

    await page.goto(PORTAL_URLS.healthcare);
    await expect(page.getByRole("heading", { name: "Mana Healthcare Portal" })).toBeVisible();

    await page.getByRole("link", { name: "Diagnostics and capacity" }).first().click();
    await expect(page.getByRole("heading", { name: "Diagnostics and capacity" })).toBeVisible();
    await expect(page.getByText("Apollo Diagnostics")).toBeVisible();
    await page.getByRole("button", { name: "AI SLA Audit" }).click();
    await expect(page.getByText(/SLA Audit:/)).toBeVisible();

    await page.getByRole("button", { name: "Mark delivered" }).click();
    await expect(page.getByText("Delivered", { exact: true })).toBeVisible();
  });
});
