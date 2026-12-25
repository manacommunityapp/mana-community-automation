import { expect, test } from "@playwright/test";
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
});
