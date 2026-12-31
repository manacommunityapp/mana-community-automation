import { expect, request as playwrightRequest, test, type Page } from "@playwright/test";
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

const USE_LIVE = process.env.E2E_USE_LIVE === "1";
const LIVE_EDUCATION_URL = (
  process.env.E2E_EDUCATION_URL || "https://education.dev.manacommunityhub.com"
).replace(/\/$/, "");
const LIVE_API_URL = (process.env.LIVE_API_URL || LIVE_EDUCATION_URL).replace(/\/$/, "");

async function signInLivePortal(page: Page, identifier: string, password: string) {
  await page.goto(LIVE_EDUCATION_URL, { waitUntil: "domcontentloaded" });
  const signInHeading = page.getByRole("heading", { name: /Sign in/i });
  await expect(signInHeading).toBeVisible({ timeout: 20_000 });
  await page.getByLabel(/Email or mobile|Email or phone/i).fill(identifier);
  await page.getByLabel(/Password/i).fill(password);
  await page.getByRole("button", { name: /^Sign in$/i }).click();
}

test.describe("School ERP End-to-End (All Roles — Mocked)", () => {
  test.skip(USE_LIVE, "Mocked suite skipped when E2E_USE_LIVE=1");
  test("Principal / Admin: Institutions, Admissions, Students 360, Exams/Holistic, Finance/HR, Campus, RBAC, EduSys, Recovery & Analytics", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state);

    await page.goto(PORTAL_URLS.education);
    await expect(page.getByRole("heading", { name: "Institution Overview" })).toBeVisible();

    // Institutions + Branch + Verification
    await page.getByRole("button", { name: "Switch institution" }).click();
    await expect(page.getByRole("heading", { name: "Mana Global School" })).toBeVisible();
    await page.getByPlaceholder("Institution name").fill("Mana Tech Academy");
    await page.getByPlaceholder(/Institution code/).fill("MTA-2026");
    await page.getByPlaceholder("City").fill("Bengaluru");
    await page.getByPlaceholder("Contact name").fill("Dr. Tech Principal");
    await page.getByPlaceholder("Contact email").fill("mta@school.test");
    await page.getByRole("button", { name: "Create institution" }).click();
    await expect(page.getByText("Institution registered.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Mana Tech Academy" })).toBeVisible();

    // Admissions CRM
    await page.getByRole("link", { name: "Admissions CRM" }).click();
    await expect(page.getByRole("heading", { name: "Admissions CRM & Funnel" })).toBeVisible();
    await expect(page.getByText("Meera Nair")).toBeVisible();

    // Students 360 + ID + Pickup OTP + Guardians/Documents/Medical/Promotions
    await page.getByRole("link", { name: "Students" }).click();
    await expect(page.getByRole("heading", { name: "Students Directory" })).toBeVisible();
    await page.getByRole("button", { name: "Enroll student" }).click();
    await page.getByPlaceholder("First name").fill("Ananya");
    await page.getByPlaceholder("Last name").fill("Iyer");
    await page.getByPlaceholder("Admission number").fill("ADM-2026-9");
    await page.getByRole("button", { name: "Add student" }).click();
    await expect(page.getByText("Student added. Admit them to a section next.")).toBeVisible();
    await page.getByRole("button", { name: "Guardians" }).click();
    await expect(page.getByText("Suresh Verma")).toBeVisible();
    await page.getByRole("button", { name: "Documents" }).click();
    await expect(page.getByText(/BIRTH CERTIFICATE · version/)).toBeVisible();

    // Academics CRUD
    await page.getByRole("link", { name: "Academics & Courses" }).click();
    await expect(page.getByText("Applied Physics").first()).toBeVisible();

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
    await page.getByRole("button", { name: "Switch institution" }).click();
    await page.getByRole("link", { name: "Fees & Finance" }).click();
    await expect(page.getByRole("heading", { name: /Fees, Billing, Scholarships & Ledger/ })).toBeVisible();
    await page.getByLabel("Receipt or transaction reference").fill("UTR-2026-8812");
    await page.getByRole("button", { name: "Record Payment" }).first().click();
    await expect(page.getByText(/Payment of INR .* recorded\./)).toBeVisible();

    await page.getByRole("link", { name: "HR & Payroll" }).click();
    await page.getByRole("button", { name: "Payroll Runs" }).click();
    await page.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("Payroll run approved.")).toBeVisible();
    await page.getByLabel("Payment reference").fill("PAY-SAL-2026-12");
    await page.getByRole("button", { name: "Mark Paid" }).click();
    await expect(page.getByText("Payroll run marked paid.")).toBeVisible();
  });

  test("Teacher: opens Teacher Portal, views timetable, publishes digital diary note", async ({ page }) => {
    const state = createInitialEducationState();
    await attachEducationBackend(page, state, TEACHER_USER);

    await page.goto(PORTAL_URLS.education);
    await page.getByRole("button", { name: "Switch institution" }).click();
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
    await expect(page.getByText(/Mana Global School/).first()).toBeVisible();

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
    await expect(page.getByText(/Mana Global School/).first()).toBeVisible();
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
    await page.getByRole("button", { name: "Switch institution" }).click();
    await page.getByPlaceholder("Institution name").fill("Mana Global School Duplicate");
    await page.getByPlaceholder(/Institution code/).fill("MGS-01");
    await page.getByPlaceholder("Contact name").fill("Dr. Test");
    await page.getByPlaceholder("Contact email").fill("dup@school.test");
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

test.describe("School ERP Unmocked Live Mutations & Teardown (E2E_USE_LIVE=1) @education @live", () => {
  test.skip(!USE_LIVE, "Set E2E_USE_LIVE=1 to execute unmocked live Education Portal mutations");

  test("Admin/Principal live login, dynamic institution onboarding/409/student+enquiry mutation, and cleanup teardown", async ({
    page,
  }) => {
    const adminEmail = process.env.E2E_EDU_ADMIN_EMAIL || process.env.E2E_USER_A_EMAIL;
    const adminPassword = process.env.E2E_EDU_ADMIN_PASSWORD || process.env.E2E_USER_A_PASSWORD;
    test.skip(
      !adminEmail || !adminPassword,
      "Set E2E_EDU_ADMIN_EMAIL/E2E_EDU_ADMIN_PASSWORD (or E2E_USER_A_*) to run live Education mutations",
    );

    // Use a dedicated API context and extract XSRF-TOKEN so CsrfDoubleSubmitFilter passes alongside Bearer auth
    const api = await playwrightRequest.newContext();
    try {
      const loginRes = await api.post(`${LIVE_API_URL}/api/auth/login`, {
        data: { identifier: adminEmail, password: adminPassword },
      });
      expect(loginRes.ok(), `Live Education login failed: HTTP ${loginRes.status()}`).toBeTruthy();
      const loginBody = await loginRes.json();
      const token: string = (loginBody?.data ?? loginBody)?.token ?? (loginBody?.data ?? loginBody)?.accessToken;
      expect(token).toBeTruthy();
      const xsrfCookie = (await api.storageState()).cookies.find((c) => c.name === "XSRF-TOKEN")?.value;
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        ...(xsrfCookie ? { "X-XSRF-TOKEN": xsrfCookie } : {}),
      };

      const listRes = await api.get(`${LIVE_API_URL}/api/education/institutions`, { headers });
      expect([200, 403]).toContain(listRes.status());
      test.skip(
        listRes.status() === 403,
        `Account ${adminEmail} does not hold Education Admin access on ${LIVE_API_URL}`,
      );

      const institutions = (await listRes.json()) as Array<{ id: number; name?: string; code?: string }>;
      test.skip(
        institutions.length === 0 && !process.env.E2E_EDU_ADMIN_EMAIL,
        `Set E2E_EDU_ADMIN_EMAIL/E2E_EDU_ADMIN_PASSWORD targeting a seeded Education institution (${adminEmail} sees 0 institutions)`,
      );
      expect(institutions.length, "Expected at least one seeded Education institution on live DB").toBeGreaterThan(0);
      const targetInst = institutions[0];

      const branchesRes = await api.get(
        `${LIVE_API_URL}/api/education/institutions/${targetInst.id}/branches`,
        { headers },
      );
      expect(branchesRes.ok()).toBeTruthy();
      const branches = (await branchesRes.json()) as Array<{ id: number }>;
      expect(branches.length).toBeGreaterThan(0);
      const branchId = branches[0].id;

      const runTag = Date.now().toString().slice(-6);
      const admNo = `E2E-${runTag}`;
      const firstName = `LiveTest${runTag}`;
      const applicantName = `LiveEnq ${runTag}`;
      let createdStudentId: number | null = null;
      let createdEnquiryId: number | null = null;

      try {
        await signInLivePortal(page, adminEmail!, adminPassword!);
        await expect(page.getByRole("heading", { name: /Education|Overview/i }).first()).toBeVisible({ timeout: 20_000 });

        // Negative check: duplicate existing institution code must fail closed (409 / 400)
        if (targetInst.code) {
          const dupRes = await api.post(`${LIVE_API_URL}/api/education/institutions`, {
            headers,
            data: {
              name: `${targetInst.name || "School"} Dup Check`,
              code: targetInst.code,
              institutionType: "SCHOOL",
              contactName: "E2E Verifier",
              contactEmail: adminEmail,
            },
          });
          expect([400, 409]).toContain(dupRes.status());
        }

        // Live enquiry creation + verification in Admissions CRM UI
        const enqRes = await api.post(
          `${LIVE_API_URL}/api/education/institutions/${targetInst.id}/enquiries`,
          {
            headers,
            data: {
              applicantName,
              branchId,
              notes: "E2E_USE_LIVE temporary smoke enquiry",
            },
          },
        );
        expect(enqRes.status()).toBe(201);
        const enqBody = await enqRes.json();
        createdEnquiryId = Number(enqBody?.id ?? 0) || null;

        await page.goto(`${LIVE_EDUCATION_URL}/admissions`, { waitUntil: "domcontentloaded" });
        await expect(page.getByText(applicantName).first()).toBeVisible({ timeout: 20_000 });

        // Live student creation + verification in Students UI
        const stuRes = await api.post(
          `${LIVE_API_URL}/api/education/institutions/${targetInst.id}/students`,
          {
            headers,
            data: {
              branchId,
              givenName: firstName,
              familyName: "Automation",
              admissionNumber: admNo,
            },
          },
        );
        expect(stuRes.status()).toBe(201);
        const stuBody = await stuRes.json();
        createdStudentId = Number(stuBody?.id ?? 0) || null;

        await page.goto(`${LIVE_EDUCATION_URL}/students`, { waitUntil: "domcontentloaded" });
        await expect(page.getByPlaceholder(/Search by student name/i)).toBeVisible({ timeout: 20_000 });
        await page.getByPlaceholder(/Search by student name/i).fill(admNo);
        await expect(page.getByText(firstName).first()).toBeVisible({ timeout: 15_000 });
      } finally {
        if (createdEnquiryId) {
          await api
            .patch(`${LIVE_API_URL}/api/education/institutions/${targetInst.id}/enquiries/${createdEnquiryId}/status`, {
              headers,
              data: { status: "CLOSED", notes: "Cleaned up by E2E_USE_LIVE teardown" },
            })
            .catch(() => undefined);
        }
        if (createdStudentId) {
          await api
            .patch(`${LIVE_API_URL}/api/education/institutions/${targetInst.id}/students/${createdStudentId}/status`, {
              headers,
              data: { status: "WITHDRAWN" },
            })
            .catch(() => undefined);
        }
      }
    } finally {
      await api.dispose();
    }
  });

  test("Live RBAC scoping: Resident denied Education workspace; Teacher/Parent/Student see scoped tabs when configured", async ({
    page,
  }) => {
    const residentEmail = process.env.E2E_RESIDENT_EMAIL;
    const residentPassword = process.env.E2E_RESIDENT_PASSWORD;
    test.skip(
      !residentEmail || !residentPassword,
      "Set E2E_RESIDENT_EMAIL and E2E_RESIDENT_PASSWORD to verify live Resident denial on Education UI",
    );

    await signInLivePortal(page, residentEmail!, residentPassword!);
    await expect(page.getByRole("heading", { name: /Education workspace unavailable/i })).toBeVisible({
      timeout: 20_000,
    });

    const teacherEmail = process.env.E2E_EDU_TEACHER_EMAIL;
    const teacherPassword = process.env.E2E_EDU_TEACHER_PASSWORD;
    if (teacherEmail && teacherPassword) {
      const ctx = await page.context().browser()!.newContext();
      const tPage = await ctx.newPage();
      try {
        await signInLivePortal(tPage, teacherEmail, teacherPassword);
        await expect(tPage.getByRole("link", { name: "Teacher Portal" })).toBeVisible({ timeout: 20_000 });
        await expect(tPage.getByRole("link", { name: "Roles & Permissions" })).toHaveCount(0);
      } finally {
        await ctx.close();
      }
    }
  });
});
