import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachResidentBackend, createInitialResidentState } from "./fixtures/resident-backend.ts";

test.describe("Resident Hub E2E", () => {
  test("displays upcoming events & facilities on overview and acknowledges mandatory community notice", async ({ page }) => {
    const state = createInitialResidentState();
    await attachResidentBackend(page, state);

    await page.goto(PORTAL_URLS.resident);
    await expect(page.getByRole("heading", { name: /Welcome, Aarav Sharma/ })).toBeVisible();
    await expect(page.getByText("Winter Community Carnival")).toBeVisible();
    await expect(page.getByText("Badminton Court 1")).toBeVisible();

    await page.getByRole("link", { name: "Announcements" }).click();
    await expect(page.getByRole("heading", { name: "Community Announcements" })).toBeVisible();
    await expect(page.getByText("Monsoon Basement Inspection")).toBeVisible();
    await page.getByRole("button", { name: "Acknowledge notice" }).click();
    await expect(page.getByText("Notice acknowledged.")).toBeVisible();
  });
});
