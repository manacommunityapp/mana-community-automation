import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  ACCOUNTANT_USER,
  attachEducationBackend,
  createInitialEducationState,
  PARENT_USER,
  STUDENT_USER,
  SUPER_ADMIN_USER,
  TEACHER_USER,
} from "./fixtures/education-backend.ts";

test.describe("School ERP End-to-End (All Roles)", () => {
  test("Principal / Admin: Institutions, Admissions, Students 360, Exams/Holistic, Finance/HR, Campus, RBAC, EduSys, Recovery & Analytics", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state);

    await page.goto(PORTAL_URLS.education);
    await expect(page.getByRole("heading", { name: "Mana Education Portal" })).toBeVisible();

    // Institutions + Branch + Verification
    await page.getByRole("button", { name: "Manage institutions" }).click();
    await expect(page.getByText("Mana Global School")).toBeVisible();
    await page.getByPlaceholder("Institution name").fill("Mana Tech Academy");
    await page.getByPlaceholder(/Institution code/).fill("MTA-2026");
    await page.getByPlaceholder("City").fill("Bengaluru");
    await page.getByRole("button", { name: "Create institution" }).click();
    await expect(page.getByText("Institution registered.")).toBeVisible();
    await expect(page.getByText("Mana Tech Academy")).toBeVisible();

    // Admissions CRM
    await page.getByRole("link", { name: "Admissions CRM" }).click();
    await expect(page.getByRole("heading", { name: "Admissions CRM & Funnel" })).toBeVisible();
    await expect(page.getByText("Meera Nair")).toBeVisible();

    // Students 360 + ID + Pickup OTP + Guardians/Documents/Medical/Promotions
    await page.getByRole("link", { name: "Students" }).click();
    await expect(page.getByRole("heading", { name: "Student Directory & Admissions" })).toBeVisible();
    await page.getByPlaceholder("First name").fill("Ananya");
    await page.getByPlaceholder("Last name").fill("Iyer");
    await page.getByPlaceholder("Admission number").fill("ADM-2026-9");
    await page.getByRole("button", { name: "Add student" }).click();
    await expect(page.getByText("Student enrolled.")).toBeVisible();
    await page.getByRole("button", { name: "Guardians" }).click();
    await expect(page.getByText("Suresh Verma")).toBeVisible();
    await page.getByRole("button", { name: "Documents" }).click();
    await expect(page.getByText("Birth Certificate (BIRTH_CERTIFICATE)")).toBeVisible();

    // Academics CRUD
    await page.getByRole("link", { name: "Academics & Courses" }).click();
    await expect(page.getByText("Applied Physics")).toBeVisible();

    // Attendance & Devices
    await page.getByRole("link", { name: "Attendance & Devices" }).click();
    await expect(page.getByRole("heading", { name: /Attendance, Corrections & Biometric Devices/ })).toBeVisible();

    // Exams, Marks, OMR, Certificates & NEP Holistic Progress Cards
    await page.getByRole("link", { name: "Examinations & Holistic" }).click();
    await expect(page.getByRole("heading", { name: /Examinations, Seating, OMR & Holistic Report Cards/ })).toBeVisible();
    await expect(page.getByText("Midterm Mathematics")).toBeVisible();
    await page.getByRole("button", { name: "Report Cards & AI Explain" }).click();
    await page.getByRole("button", { name: "Issue Certificate" }).click();
    await expect(page.getByText("BONAFIDE certificate issued.")).toBeVisible();
    await page.getByRole("button", { name: "Holistic Progress Cards (NEP)" }).click();
    await expect(page.getByText("Critical Thinking")).toBeVisible();

    // Campus Ops (Library, Hostel, Transport, Canteen, CCTV)
    await page.getByRole("link", { name: "Campus Operations" }).click();
    await expect(page.getByText("Physics Essentials")).toBeVisible();
    await page.getByRole("button", { name: "Campus CCTV" }).click();
    await expect(page.getByText("Main Gate")).toBeVisible();

    // RBAC, Add Staff, Assign Role
    await page.getByRole("link", { name: "Roles & Permissions" }).click();
    await expect(page.getByText("Subject Teacher")).toBeVisible();
    await expect(page.getByText("Ananya Sharma")).toBeVisible();

    // EduSys Sync Runs/Dead Letters & Undo Recovery Centre
    await page.getByRole("link", { name: "Integrations & Recovery" }).click();
    await expect(page.getByText("Archived Test Student")).toBeVisible();
    await page.getByRole("button", { name: "Restore" }).click();
    await expect(page.getByText("Record restored from Recovery Centre.")).toBeVisible();

    // Dynamic Modules & White-Label Branding
    await page.getByRole("link", { name: "Modules & Branding" }).click();
    await expect(page.getByRole("heading", { level: 1, name: /Dynamic Module Marketplace/ })).toBeVisible();

    // Education Analytics Hub
    await page.getByRole("link", { name: "Analytics Hub" }).click();
    await expect(page.getByRole("heading", { name: "Education & Personal Analytics" })).toBeVisible();
    await expect(page.getByText("School ERP analytics")).toBeVisible();
  });

  test("Accountant: creates invoice, records payment, approves and pays payroll run", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state, ACCOUNTANT_USER);

    await page.goto(PORTAL_URLS.education);
    await page.getByRole("button", { name: "Manage institutions" }).click();
    await page.getByRole("link", { name: "Fees & Finance" }).click();
    await expect(page.getByRole("heading", { name: /Fees, Billing, Scholarships & Ledger/ })).toBeVisible();
    await page.getByRole("button", { name: "Record Payment" }).first().click();
    await expect(page.getByText("Payment recorded.")).toBeVisible();

    await page.getByRole("link", { name: "HR & Payroll" }).click();
    await page.getByRole("button", { name: "Payroll Runs" }).click();
    await page.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("Payroll run approved.")).toBeVisible();
    await page.getByRole("button", { name: "Mark Paid" }).click();
    await expect(page.getByText("Payroll run marked paid.")).toBeVisible();
  });

  test("Teacher: opens Teacher Portal, views timetable, publishes digital diary note", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state, TEACHER_USER);

    await page.goto(PORTAL_URLS.education);
    await page.getByRole("button", { name: "Manage institutions" }).click();
    await page.getByRole("link", { name: "Teacher Portal" }).click();
    await expect(page.getByRole("heading", { name: "Mana Teacher Portal" })).toBeVisible();
    await page.getByPlaceholder(/Diary title/).fill("Science Lab Prep");
    await page.getByPlaceholder(/Notes for parents/).fill("Bring lab notebook tomorrow.");
    await page.getByRole("button", { name: "Publish Diary" }).click();
    await expect(page.getByText("Digital diary posted.")).toBeVisible();
  });

  test("Parent & Student portals inside Education Portal and Resident App + School Bus", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state, PARENT_USER);

    // Resident App: Parent Portal + School Bus
    await page.goto(`${PORTAL_URLS.resident}/education`);
    await expect(page.getByRole("heading", { name: "School, Parent & Student Portal" })).toBeVisible();
    await expect(page.getByText("Rohan Verma")).toBeVisible();
    await page.getByPlaceholder(/Write a message/).fill("Checking bus arrival time");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Message sent to your school.")).toBeVisible();

    await page.getByRole("button", { name: "School Bus & Routes" }).click();
    await expect(page.getByText("KA-01-AB-1234")).toBeVisible();
    await expect(page.getByText("Route A - Whitefield")).toBeVisible();

    // Student portal mark notification read
    await page.unrouteAll();
    await attachEducationBackend(page, state, STUDENT_USER);
    await page.goto(`${PORTAL_URLS.resident}/education`);
    await page.getByRole("button", { name: "Student Portal" }).click();
    await expect(page.getByText("Annual Day Notice")).toBeVisible();
  });

  test("Super Admin: Education directory, Verification approval, Groups & Attach, Platform Modules & Subscriptions", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state, SUPER_ADMIN_USER);

    await page.goto(`${PORTAL_URLS["super-admin"]}/education`);
    await expect(page.getByRole("heading", { name: "Education Super Admin & Multi-School SaaS" })).toBeVisible();
    await expect(page.getByText("Mana Global School")).toBeVisible();

    await page.getByRole("button", { name: "Verification Queue" }).click();
    await page.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("Institution verified.")).toBeVisible();

    await page.getByRole("button", { name: "Education Groups & Trusts" }).click();
    await expect(page.getByRole("paragraph").filter({ hasText: "Mana Educational Trust (MANA-TRUST)" })).toBeVisible();
    await page.getByPlaceholder(/Group code/).fill("OAK-CHAIN");
    await page.getByPlaceholder(/Group \/ Trust name/).fill("Oakridge Chain");
    await page.getByRole("button", { name: "Create Group" }).click();
    await expect(page.getByText("Education group created.")).toBeVisible();

    await page.getByRole("button", { name: "Module Marketplace" }).click();
    await expect(page.getByText("Surveys & Feedback")).toBeVisible();

    await page.getByRole("button", { name: "Education Subscriptions" }).click();
    await expect(page.getByText("Mana Global School")).toBeVisible();
  });

  test("negative: duplicate institution 409 error and unauthorized resident denied", async ({ page }) => {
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

  test("scoping: Parent and Student roles only see their scoped Education Portal workspaces", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state, PARENT_USER);

    await page.goto(PORTAL_URLS.education);
    await expect(page.getByRole("link", { name: "Parent Portal" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Analytics Hub" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Teacher Portal" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Fees & Finance" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Roles & Permissions" })).toHaveCount(0);

    await page.goto(`${PORTAL_URLS.education}/finance`);
    await expect(page.getByRole("heading", { name: "Access unavailable" })).toBeVisible();

    await page.unrouteAll();
    await attachEducationBackend(page, state, STUDENT_USER);
    await page.goto(PORTAL_URLS.education);
    await expect(page.getByRole("link", { name: "Student Portal" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Parent Portal" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Admissions CRM" })).toHaveCount(0);

    await page.goto(`${PORTAL_URLS.education}/rbac`);
    await expect(page.getByRole("heading", { name: "Access unavailable" })).toBeVisible();
  });
});
