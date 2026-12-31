import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachCommunityAdminBackend,
  createInitialCommunityAdminState,
} from "../community-admin/fixtures/community-admin-backend.ts";
import {
  attachResidentBackend,
  createInitialResidentState,
} from "../resident-hub/fixtures/resident-backend.ts";
import {
  attachOperationsBackend,
  createInitialOperationsState,
} from "../operations-gate/fixtures/operations-backend.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const MOBILE_SHARED_ROOT =
  process.env.MANA_MOBILE_SHARED_ROOT ||
  path.resolve(here, "..", "..", "..", "..", "..", "mobile", "packages", "shared");

test.describe("Cross-Module Multi-Role Journeys @integration @critical @regression", () => {
  test("Journey: Admin publishes statutory notice -> Resident views and acknowledges in separate context", async ({
    browser,
  }) => {
    const adminState = createInitialCommunityAdminState();
    const residentState = createInitialResidentState();

    // Shared backing array simulating real PostgreSQL persistence across roles
    const sharedNotices: any[] = [];
    adminState.notices = sharedNotices;
    residentState.notices = sharedNotices;

    const adminCtx = await browser.newContext();
    const residentCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    const residentPage = await residentCtx.newPage();

    try {
      await attachCommunityAdminBackend(adminPage, adminState);
      await attachResidentBackend(residentPage, residentState);

      // Step 1: Admin publishes notice via portal navigation
      await adminPage.goto(PORTAL_URLS["community-admin"]);
      await adminPage.getByLabel("Primary navigation").getByRole("link", { name: "Announcements" }).click();
      await expect(adminPage.getByRole("heading", { name: "Governance & announcements" })).toBeVisible();
      await adminPage.getByLabel("Title").fill("Lift A Cable Replacement");
      await adminPage.getByLabel("Text").fill("Tower A Lift 1 closed 10:00–14:00 IST tomorrow.");
      await adminPage.getByRole("button", { name: "Publish notice" }).click();
      await expect(adminPage.getByText("Announcement published.")).toBeVisible();
      expect(sharedNotices).toHaveLength(1);
      sharedNotices[0].requiresAcknowledgement = true;
      sharedNotices[0].acknowledged = false;

      // Step 2: Resident sees the exact notice published by Admin & acknowledges
      await residentPage.goto(PORTAL_URLS.resident);
      await residentPage.getByRole("link", { name: "Announcements" }).click();
      await expect(residentPage.getByRole("heading", { name: "Community Announcements" })).toBeVisible();
      await expect(residentPage.getByText("Lift A Cable Replacement")).toBeVisible();
      await residentPage.getByRole("button", { name: "Acknowledge notice" }).first().click();
      await expect(residentPage.getByText("Notice acknowledged.")).toBeVisible();
      expect(sharedNotices[0].acknowledged).toBe(true);
    } finally {
      await adminCtx.close();
      await residentCtx.close();
    }
  });

  test("Journey: Resident submits helpdesk ticket -> Admin sees ticket in Complaints queue", async ({
    browser,
  }) => {
    const residentState = createInitialResidentState();
    const adminState = createInitialCommunityAdminState();
    const sharedTickets: any[] = [];
    residentState.tickets = sharedTickets;
    adminState.complaints = sharedTickets;

    const residentCtx = await browser.newContext();
    const adminCtx = await browser.newContext();
    const residentPage = await residentCtx.newPage();
    const adminPage = await adminCtx.newPage();

    try {
      await attachResidentBackend(residentPage, residentState);
      await attachCommunityAdminBackend(adminPage, adminState);

      // Step 1: Resident raises ticket
      await residentPage.goto(PORTAL_URLS.resident);
      await residentPage.getByRole("link", { name: "Helpdesk" }).click();
      await expect(residentPage.getByRole("heading", { name: "Helpdesk" })).toBeVisible();
      await residentPage.getByLabel("Subject").fill("Generator exhaust vibration Block C");
      await residentPage.getByLabel("Description").fill("Loud rattle reported near shaft C-02.");
      await residentPage.getByRole("button", { name: "Submit request" }).click();
      await expect(residentPage.getByText("Your request was submitted.")).toBeVisible();
      expect(sharedTickets).toHaveLength(1);

      // Step 2: Admin inspects Complaints queue and finds the exact resident ticket
      await adminPage.goto(PORTAL_URLS["community-admin"]);
      const nav = adminPage.getByLabel("Primary navigation");
      const filter = adminPage.getByLabel("Filter navigation menu");
      await filter.fill("Complaints");
      await nav.getByRole("link", { name: "Complaints" }).click();
      await filter.fill("");
      await expect(adminPage.getByRole("heading", { name: "Complaints queue" })).toBeVisible();
      await expect(adminPage.getByText("Generator exhaust vibration Block C")).toBeVisible();
    } finally {
      await residentCtx.close();
      await adminCtx.close();
    }
  });

  test("Journey: Guard emergency SOS escalation preserves safety warning on gateway failure", async ({
    page,
  }) => {
    const state = createInitialOperationsState();
    await attachOperationsBackend(page, state);
    await page.route("**/api/emergency/sos/trigger", (route) =>
      route.fulfill({ status: 503, json: { message: "Dispatch unavailable" } }),
    );

    await page.goto(PORTAL_URLS.operations);
    await page.getByRole("link", { name: "Turnstiles, ANPR & SOS" }).click();
    await page.getByPlaceholder("Incident location (required)").fill("Gate 2 Basement");
    await page.getByRole("button", { name: "Trigger SOS" }).click();
    await expect(
      page.getByText(/SOS could not be confirmed\. Alert the response team directly now\./),
    ).toBeVisible();
  });
});

test.describe("Section 33 Known Mobile Regressions (Static Contract Guard) @regression @critical", () => {
  test.skip(!fs.existsSync(MOBILE_SHARED_ROOT), "Requires mobile monorepo checkout");

  test("Home Services provider deck uses worker API, requires camera photo & PIN, zero stock photos", () => {
    const file = path.join(MOBILE_SHARED_ROOT, "app", "home-services", "provider-deck.tsx");
    const src = fs.readFileSync(file, "utf8");
    expect(src).toContain("getAssignedJobs");
    expect(src).not.toContain("getMyBookings");
    expect(src).not.toMatch(/unsplash\.com/i);
    expect(src).toContain("afterPhoto");
    expect(src).toContain("otp: pin");
  });

  test("Fresh delivery run uses getMyDeliveries and avoids vendorId || 1 fallback", () => {
    const file = path.join(MOBILE_SHARED_ROOT, "app", "vendor", "fresh", "delivery-run.tsx");
    const src = fs.readFileSync(file, "utf8");
    expect(src).toContain("getMyDeliveries");
    expect(src).not.toMatch(/vendorId\s*(\|\||\?\?)\s*1\b/);
  });

  test("Push token registration includes app identity in both profileService and pending screen", () => {
    const profileSrc = fs.readFileSync(path.join(MOBILE_SHARED_ROOT, "services", "profileService.ts"), "utf8");
    const pendingSrc = fs.readFileSync(path.join(MOBILE_SHARED_ROOT, "app", "onboarding", "pending.tsx"), "utf8");
    expect(profileSrc).toContain("app: currentAppId");
    expect(pendingSrc).toMatch(/app:\s*currentAppId/);
  });

  test("Offline queue identity binds appId, workspaceId, and roleVersion", () => {
    const queueSrc = fs.readFileSync(path.join(MOBILE_SHARED_ROOT, "services", "requestQueue.ts"), "utf8");
    expect(queueSrc).toContain("appId?: string");
    expect(queueSrc).toContain("workspaceId?:");
    expect(queueSrc).toContain("roleVersion?:");
  });

  test("Healthcare provider workspace implements full appointment lifecycle transitions", () => {
    const src = fs.readFileSync(path.join(MOBILE_SHARED_ROOT, "app", "health", "provider", "index.tsx"), "utf8");
    expect(src).toContain("getDoctorAppointments");
    for (const status of ["CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"]) {
      expect(src).toContain(status);
    }
  });
});
