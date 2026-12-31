import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachSuperAdminBackend, createInitialSuperAdminState } from "./fixtures/super-admin-backend.ts";

test.describe("Super Admin Platform Control E2E", () => {
  test("filters platform communities and creates a new SaaS subscription plan", async ({ page }) => {
    const state = createInitialSuperAdminState();
    await attachSuperAdminBackend(page, state);

    await page.goto(PORTAL_URLS["super-admin"]);
    await expect(page.getByRole("heading", { name: "Admin Control Center" })).toBeVisible();
    await expect(page.getByText("Platform snapshot")).toBeVisible();
    await page.getByRole("link", { name: "Communities" }).click();
    await expect(page.getByRole("heading", { name: "Communities" })).toBeVisible();
    await expect(page.getByText("Oakridge Residency")).toBeVisible();
    await page.getByLabel("Search communities").fill("Green Meadows");
    await expect(page.getByText("Green Meadows")).toBeVisible();

    await page.getByRole("link", { name: "Subscriptions" }).click();
    await expect(page.getByRole("heading", { name: "Subscriptions" })).toBeVisible();
    await page.getByRole("button", { name: "Add subscription" }).click();
    await page.getByLabel("Community").selectOption("2");
    await page.getByLabel("Plan code").fill("PRO_PLUS");
    await page.getByLabel("Plan name").fill("Mana Pro Plus");
    await page.getByLabel("Recurring amount").fill("9999");
    await page.getByRole("button", { name: "Save subscription" }).click();
    await expect(page.getByText("Mana Pro Plus")).toBeVisible();

    await page.getByRole("link", { name: "Permissions" }).click();
    await expect(page.getByRole("heading", { name: "Permissions" })).toBeVisible();
    await expect(page.getByText("Procurement Hub")).toBeVisible();

    await page.getByRole("link", { name: "Audit logs" }).click();
    await expect(page.getByRole("heading", { name: "Audit logs" })).toBeVisible();
    await expect(page.getByText("CREATE_RFQ")).toBeVisible();

    await page.getByRole("link", { name: "CPN Network" }).click();
    await expect(page.getByRole("heading", { name: "CPN Cross-Platform Network" })).toBeVisible();
    await expect(page.getByText("Deccan Green Solutions")).toBeVisible();
    await page.getByPlaceholder("Headline (optional)").fill("EV Inter-Community Tariff");
    await page.getByPlaceholder("Share announcement across CPN network...").fill("Uniform fast-charging rate live across 8 partner societies.");
    await page.getByRole("button", { name: "AI Moderate Post" }).click();
    await expect(page.getByText(/AI Moderation:|AI moderation is not available right now/i)).toBeVisible();
    await page.getByRole("button", { name: "Publish CPN post" }).click();
    await expect(page.getByText("CPN broadcast published.")).toBeVisible();
    await expect(page.getByText("EV Inter-Community Tariff")).toBeVisible();

    await page.getByRole("link", { name: "FinOps & Recovery" }).click();
    await expect(page.getByRole("heading", { name: "FinOps, Forensics & Recovery" })).toBeVisible();
    await expect(page.getByText("Verified").first()).toBeVisible();
    await expect(page.getByText(/INC-GST-2026/)).toBeVisible();
  });

  test("negative: forensic hash tamper shows Mismatch (never Verified), 500 shows Unavailable, non-super-admin denied", async ({ page }) => {
    const state = createInitialSuperAdminState();
    await attachSuperAdminBackend(page, state);

    // 1. Tampered hash chain must never claim Verified
    await page.route("**/api/forensics/audit/verify*", (route) =>
      route.fulfill({
        status: 200,
        json: {
          totalLocalEvents: 50,
          totalExternalAnchors: 4,
          chainValid: false,
          signaturesValid: true,
          externalAnchorMatch: true,
          tailTruncationDetected: false,
          failureReason: "Hash chain broken at event 42",
        },
      }),
    );
    await page.goto(PORTAL_URLS["super-admin"]);
    await page.getByRole("link", { name: "FinOps & Recovery" }).click();
    await expect(page.getByText("Mismatch").first()).toBeVisible();
    await expect(page.getByText(/Hash chain broken at event 42/)).toBeVisible();
    await expect(page.getByText("Verified", { exact: true })).toHaveCount(0);

    // 2. HTTP 500 on verification shows Unavailable / Unchecked
    await page.route("**/api/forensics/audit/verify*", (route) =>
      route.fulfill({ status: 500, json: { message: "Forensic store unreachable" } }),
    );
    await page.getByRole("button", { name: "Refresh" }).click();
    await expect(page.getByText("Unavailable").first()).toBeVisible();

    // 3. Community Admin cannot access Super Admin portal
    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9003,
        email: "cadmin@portal.test",
        fullName: "Community Admin Only",
        role: "COMMUNITY_ADMIN",
        roles: ["COMMUNITY_ADMIN"],
        communityId: 1,
        permissions: ["View Admin", "Manage Communities"],
        enabledModules: ["ADMIN_HUB"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS["super-admin"]);
    await expect(page.getByRole("heading", { name: "Platform workspace unavailable" })).toBeVisible();
  });

  test("operates Tenant Provisioning, Email/SMS Comms, DPDP Rights, Partner Keys & Fresh Hub", async ({ page }) => {
    const state = createInitialSuperAdminState();
    await attachSuperAdminBackend(page, state);

    await page.goto(PORTAL_URLS["super-admin"]);
    await page.getByRole("link", { name: "Provisioning, Comms & DPDP" }).click();
    await expect(page.getByRole("heading", { name: "Provisioning, Comms & DPDP Compliance" })).toBeVisible();

    await page.getByPlaceholder("Community display name").fill("Serene Hills Villas");
    await page.getByPlaceholder("Invite code (optional)").fill("serene-hills");
    await page.getByRole("button", { name: "Provision Community" }).click();
    await expect(page.getByText("Community tenant provisioned.")).toBeVisible();

    await page.getByRole("tab", { name: "Email & SMS Ops" }).click();
    await page.getByPlaceholder("Community ID").fill("1");
    await page.getByPlaceholder("Template name").fill("VISITOR_CHECKIN");
    await page.getByPlaceholder("Email subject").fill("Visitor Arrived");
    await page.getByLabel("Email text").fill("<p>Visitor has arrived.</p>");
    await page.getByRole("button", { name: "Create Template" }).click();
    await expect(page.getByText("Template saved.")).toBeVisible();

    await page.getByRole("tab", { name: /Automation & DPDP/ }).click();
    await page.getByRole("button", { name: "Process" }).first().click();
    await expect(page.getByText("Data rights request processed.")).toBeVisible();

    await page.getByRole("tab", { name: "Partner Keys & Central Finance" }).click();
    await page.getByPlaceholder("Partner ID").fill("partner-webhook-1");
    await page.getByRole("button", { name: "Rotate key" }).click();
    await expect(page.getByText("New partner key issued.")).toBeVisible();

    await page.getByRole("link", { name: "Mana Fresh Hub" }).click();
    await expect(page.getByRole("heading", { name: "Mana Fresh Platform Control" })).toBeVisible();
  });

  test("operates new Super Admin workflows: Directory, Email Tools, Pilot KPIs, Payment Settings, Verticals, Migration & Dashboard Modes", async ({ page }) => {
    const state = createInitialSuperAdminState();
    await attachSuperAdminBackend(page, state);

    await page.goto(PORTAL_URLS["super-admin"]);

    await page.getByRole("link", { name: "Directory & Committees" }).click();
    await expect(page.getByRole("heading", { name: "Directory & Committees" })).toBeVisible();

    await page.getByRole("link", { name: "Email Builder & Logs" }).click();
    await expect(page.getByRole("heading", { name: "Email Builder & Delivery Logs" })).toBeVisible();

    await page.getByRole("link", { name: "Pilot KPIs" }).click();
    await expect(page.getByRole("heading", { name: "Pilot KPIs" })).toBeVisible();

    await page.getByRole("link", { name: "Payment Settings & Analytics" }).click();
    await expect(page.getByRole("heading", { name: "Payment Settings & Analytics" })).toBeVisible();

    await page.getByRole("link", { name: "Sports Meta & Jewellery" }).click();
    await expect(page.getByRole("heading", { name: "Sports & Jewellery" })).toBeVisible();

    await page.getByRole("link", { name: "Client Migration" }).click();
    await expect(page.getByRole("heading", { name: "Client Migration Workspace" })).toBeVisible();

    await page.getByRole("link", { name: "Analytics Hub" }).click();
    await expect(page.getByRole("group", { name: "Dashboard mode" })).toBeVisible();
  });
});
