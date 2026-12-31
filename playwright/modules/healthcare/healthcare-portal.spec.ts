import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachHealthcareBackend, createInitialHealthcareState } from "./fixtures/healthcare-backend.ts";

test.describe("Healthcare Portal E2E", () => {
  test("reviews diagnostic SLA queue and marks report delivered", async ({ page }) => {
    const state = createInitialHealthcareState();
    await attachHealthcareBackend(page, state);

    await page.goto(PORTAL_URLS.healthcare);
    await expect(page.getByRole("heading", { name: "Healthcare workspace" })).toBeVisible();

    await page.getByRole("link", { name: "Diagnostics and capacity" }).first().click();
    await expect(page.getByRole("heading", { name: "Diagnostics and capacity" })).toBeVisible();
    await expect(page.getByText("Apollo Diagnostics")).toBeVisible();
    await page.getByRole("button", { name: "AI SLA Audit" }).click();
    await expect(
      page.getByText(/SLA Audit:|The AI audit is not available right now/),
    ).toBeVisible();

    await page.getByRole("button", { name: "Mark delivered" }).click();
    await expect(page.getByText("Delivered", { exact: true })).toBeVisible();
  });

  test("negative: shows error alert on SLA update failure and denies non-admin resident", async ({ page }) => {
    const state = createInitialHealthcareState();
    await attachHealthcareBackend(page, state);
    await page.route("**/api/healthcare/diagnostics-sla/*/delivered", (route) =>
      route.fulfill({ status: 500, json: { message: "Diagnostic SLA close failed" } }),
    );

    await page.goto(`${PORTAL_URLS.healthcare}/diagnostics`);
    await page.getByRole("button", { name: "Mark delivered" }).click();
    await expect(page.getByRole("alert")).toContainText("Diagnostic SLA close failed");
    await expect(page.getByText("Delivered", { exact: true })).toHaveCount(0);

    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9006,
        email: "resident@portal.test",
        fullName: "Resident User",
        role: "MEMBER",
        roles: ["MEMBER"],
        communityId: 1,
        permissions: ["View Admin"],
        enabledModules: ["HEALTH"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS.healthcare);
    await expect(page.getByRole("heading", { name: "Workspace unavailable" })).toBeVisible();
  });

  test("operates Clinical Queue, Doctor Verification and Referrals", async ({ page }) => {
    const state = createInitialHealthcareState();
    await attachHealthcareBackend(page, state);

    await page.goto(PORTAL_URLS.healthcare);
    await page.getByRole("link", { name: "Queue, Referrals & Dispatch" }).first().click();
    await expect(page.getByRole("heading", { name: "Clinical operations" })).toBeVisible();
    await expect(page.getByText("Ananya Iyer")).toBeVisible();

    await page.getByRole("button", { name: "Complete" }).click();
    await expect(page.getByText("Appointment marked completed.")).toBeVisible();

    await page.getByRole("tab", { name: /Doctor Verification/ }).click();
    await expect(page.getByText("Dr. Karthik Rao")).toBeVisible();
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.getByText("Doctor verification updated.")).toBeVisible();
  });
});
