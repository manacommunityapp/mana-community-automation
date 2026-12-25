import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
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

  test("negative: shows job creation API error banner and blocks suspended account access", async ({ page }) => {
    const state = createInitialWorkforceState();
    await attachWorkforceBackend(page, state);
    await page.route("**/api/v1/mw/**", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 400, json: { message: "Salary range invalid for job tier" } })
        : route.fallback(),
    );

    await page.goto(PORTAL_URLS.workforce);
    await page.getByRole("link", { name: "Job Board" }).click();
    await page.getByRole("button", { name: "Post Job" }).click();
    await page.locator("#new-job-title").fill("Blocked Job Posting");
    await page.getByRole("button", { name: "Create Listing" }).click();
    await expect(page.getByText("Salary range invalid for job tier")).toBeVisible();
    await expect(page.getByText("Job listing created.")).toHaveCount(0);

    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9009,
        email: "suspended@portal.test",
        fullName: "Suspended Staff",
        role: "HR_ADMIN",
        roles: ["HR_ADMIN"],
        communityId: 1,
        status: "SUSPENDED",
        permissions: ["View Admin"],
        enabledModules: ["HRM"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS.workforce);
    await expect(page.getByRole("heading", { name: "Workforce portal unavailable" })).toBeVisible();
  });
});
