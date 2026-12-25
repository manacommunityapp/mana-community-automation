import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachEducationBackend, createInitialEducationState } from "./fixtures/education-backend.ts";

test.describe("Education Portal E2E", () => {
  test("creates a school institution, enrolls a student, and inspects academics & courses", async ({ page }) => {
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

    // Student Directory & Admissions
    await page.getByRole("link", { name: "Students" }).click();
    await expect(page.getByRole("heading", { name: "Student Directory & Admissions" })).toBeVisible();
    await expect(page.getByText("Rohan Verma")).toBeVisible();
    await page.getByPlaceholder("First name").fill("Ananya");
    await page.getByPlaceholder("Last name").fill("Iyer");
    await page.getByPlaceholder("Admission number").fill("ADM-2026-9");
    await page.getByRole("button", { name: "Add student" }).click();
    await expect(page.getByText("Student enrolled.")).toBeVisible();
    await expect(page.getByText("Ananya Iyer")).toBeVisible();

    // Academics & Courses
    await page.getByRole("link", { name: "Academics & Courses" }).click();
    await expect(page.getByRole("heading", { name: "Academics, Campuses & Courses" })).toBeVisible();
    await expect(page.getByText("Science & Maths")).toBeVisible();
    await expect(page.getByText("Applied Physics")).toBeVisible();
    await page.getByRole("button", { name: "AI Curriculum Audit" }).click();
    await expect(page.getByText(/Academy AI Audit:/)).toBeVisible();
  });

  test("negative: shows duplicate institution error banner and denies unauthorized resident", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state);
    await page.route("**/api/education/institutions", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 409, json: { message: "Institution code already exists" } })
        : route.fallback(),
    );

    await page.goto(PORTAL_URLS.education);
    await page.getByRole("button", { name: "Manage institutions" }).click();
    await page.getByPlaceholder("Institution name").fill("Mana Global School Duplicate");
    await page.getByPlaceholder(/Institution code/).fill("MGS-01");
    await page.getByRole("button", { name: "Create institution" }).click();
    await expect(page.getByText("Institution code already exists")).toBeVisible();
    await expect(page.getByText("Institution registered.")).toHaveCount(0);

    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9007,
        email: "outsider@portal.test",
        fullName: "Resident User",
        role: "MEMBER",
        roles: ["MEMBER"],
        communityId: 1,
        permissions: ["View Events"],
        enabledModules: ["EVENTS"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS.education);
    await expect(page.getByRole("heading", { name: "Education workspace unavailable" })).toBeVisible();
  });
});
