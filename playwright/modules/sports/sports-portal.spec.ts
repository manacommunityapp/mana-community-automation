import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachSportsBackend, createInitialSportsState } from "./fixtures/sports-backend.ts";

test.describe("Sports Portal E2E", () => {
  test("displays sports workspace overview and expands tournament events", async ({ page }) => {
    const state = createInitialSportsState();
    await attachSportsBackend(page, state);

    await page.goto(PORTAL_URLS.sports);
    await expect(page.getByRole("heading", { name: "Mana Sports Portal" })).toBeVisible();

    await page.getByRole("link", { name: "Tournaments" }).first().click();
    await expect(page.getByRole("heading", { name: "Community tournaments" })).toBeVisible();
    await expect(page.getByText("Oakridge Winter Badminton Open")).toBeVisible();

    await page.getByRole("button", { name: "View events" }).click();
    await expect(page.getByText("Men Singles")).toBeVisible();
    await expect(page.getByText(/Indoor Court 1/)).toBeVisible();
    await page.getByRole("button", { name: "AI Auto-Schedule Fixtures" }).click();
    await expect(page.getByText(/AI Fixture Plan/)).toBeVisible();

    await page.getByRole("link", { name: "Academy batches" }).first().click();
    await expect(page.getByText("Morning Junior Shuttle")).toBeVisible();

    await page.getByRole("link", { name: "Community trainers" }).first().click();
    await expect(page.getByText("Saina Patel")).toBeVisible();
  });
});
