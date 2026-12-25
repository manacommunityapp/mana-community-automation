import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachWorkforceBackend, createInitialWorkforceState } from "./fixtures/workforce-backend.ts";

test.describe("Workforce 360 & HRM E2E", () => {
  test("opens Community Job Board and posts a new job listing", async ({ page }) => {
    const state = createInitialWorkforceState();
    await attachWorkforceBackend(page, state);

    await page.goto(PORTAL_URLS.workforce);
    await page.getByRole("link", { name: "Job Board" }).click();
    await expect(page.getByRole("heading", { name: "Mana Community Job Board" })).toBeVisible();
    await expect(page.getByText("Senior HVAC Technician")).toBeVisible();
    await page.getByRole("button", { name: "AI Hiring Insights" }).click();
    await expect(page.getByText(/AI Hiring Review:/)).toBeVisible();

    await page.getByRole("button", { name: "Post Job" }).click();
    await page.locator("#new-job-title").fill("Night Shift Gate Supervisor");
    await page.getByRole("button", { name: "Create Listing" }).click();
    await expect(page.getByText("Job listing created.")).toBeVisible();
  });
});
