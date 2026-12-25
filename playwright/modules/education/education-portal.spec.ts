import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachEducationBackend, createInitialEducationState } from "./fixtures/education-backend.ts";

test.describe("Education Portal E2E", () => {
  test("creates a new school institution and selects it", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state);

    await page.goto(PORTAL_URLS.education);
    await expect(page.getByRole("heading", { name: "Mana Education Portal" })).toBeVisible();

    await page.getByRole("button", { name: "Manage institutions" }).click();
    await expect(page.getByRole("heading", { name: "Schools & Colleges" })).toBeVisible();
    await expect(page.getByText("Mana Global School")).toBeVisible();

    await page.getByPlaceholder("Institution name").fill("Mana Tech Academy");
    await page.getByPlaceholder(/Institution code/).fill("MTA-2026");
    await page.getByPlaceholder("City").fill("Bengaluru");
    await page.getByRole("button", { name: "Create institution" }).click();
    await expect(page.getByText("Institution registered.")).toBeVisible();
    await expect(page.getByText("Mana Tech Academy")).toBeVisible();
  });
});
