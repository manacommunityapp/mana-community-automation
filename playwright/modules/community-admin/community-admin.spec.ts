import { expect, test, type Page } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachCommunityAdminBackend,
  createInitialCommunityAdminState,
} from "./fixtures/community-admin-backend.ts";

async function clickAdminNav(page: Page, linkName: string, _groupTitle?: string): Promise<void> {
  const nav = page.getByLabel("Primary navigation");
  const filter = page.getByLabel("Filter navigation menu");
  await filter.fill(linkName);
  await nav.getByRole("link", { name: linkName, exact: true }).click();
  await filter.fill("");
}

test.describe("Community Admin Hub E2E", () => {
  test("publishes announcements, creates & votes on governance proposals, and inspects helpdesk & facilities", async ({ page }) => {
    const state = createInitialCommunityAdminState();
    await attachCommunityAdminBackend(page, state);

    await page.goto(PORTAL_URLS["community-admin"]);

    // 1. Notices / Announcements
    await clickAdminNav(page, "Announcements", "Community administration");
    await expect(page.getByRole("heading", { name: "Governance & announcements" })).toBeVisible();
    await expect(page.getByText("Water Tank Cleaning")).toBeVisible();

    await page.getByLabel("Title").fill("Annual Fire Drill Notice");
    await page.getByLabel("Text").fill("Mandatory evacuation drill on Saturday 10 AM.");
    await page.getByRole("button", { name: "AI Statutory Formatter" }).click();
    await expect(page.getByText("Human-in-the-Loop Trust Check")).toBeVisible();
    await page.getByRole("button", { name: "Publish notice" }).click();
    await expect(page.getByText("Announcement published.")).toBeVisible();
    await expect(page.getByText(/Annual Fire Drill Notice/)).toBeVisible();

    // 2. Association Governance
    await clickAdminNav(page, "Governance & voting", "Community administration");
    await expect(page.getByRole("heading", { name: "Governance & voting" })).toBeVisible();
    await page.getByPlaceholder("Proposal title").fill("EV Charger Bay Expansion");
    await page.getByPlaceholder(/Resolution details/).fill("Add 6 fast AC chargers in Basement 1.");
    await page.getByRole("button", { name: "Create proposal" }).click();
    await expect(page.getByText("Governance proposal created.")).toBeVisible();
    await expect(page.getByText("EV Charger Bay Expansion")).toBeVisible();

    await page.getByRole("button", { name: "Support proposal", exact: true }).first().click();
    await expect(page.getByText("Your support has been recorded.")).toBeVisible();

    // 3. Complaints & Facilities
    await clickAdminNav(page, "Complaints", "Helpdesk & workforce");
    await expect(page.getByRole("heading", { name: "Complaints queue" })).toBeVisible();
    await expect(page.getByText("Lift B intercom intermittent").first()).toBeVisible();

    await clickAdminNav(page, "Facilities", "Events & facilities");
    await expect(page.getByRole("heading", { name: "Facilities" })).toBeVisible();
    await expect(page.getByText("Clubhouse Banquet Hall")).toBeVisible();

    // 4. CPOS Properties & Leases
    await clickAdminNav(page, "CPOS properties & leases", "Property & enterprise");
    await expect(page.getByRole("heading", { name: "CPOS Properties & Leases" })).toBeVisible();
    await expect(page.getByText("Meera Nair")).toBeVisible();
    await page.getByLabel("Unit number").fill("TW-B-501");
    await page.getByLabel("Tower").fill("B");
    await page.getByLabel("Floor").fill("5");
    await page.getByLabel("Project").fill("East Wing");
    await page.getByLabel("Configuration").fill("3BHK");
    await page.getByLabel("Carpet area in square feet").fill("1850");
    await page.getByLabel("Price in lakhs").fill("145");
    await page.getByRole("button", { name: "Add unit" }).click();
    await expect(page.getByText("Unit registered.")).toBeVisible();
    await expect(page.getByText("TW-B-501")).toBeVisible();
    await page.getByPlaceholder("Commercial tenant name").fill("Acme Retail Pvt Ltd");
    await page.getByPlaceholder("Tenant GSTIN").fill("36AABCA1234F1Z5");
    await page.getByRole("button", { name: "Run AI Lease & KYC Check" }).click();
    await expect(page.getByText(/NOT SCREENED|CLEARED/)).toBeVisible();
    await expect(page.getByText(/1,18,800|118,800/).first()).toBeVisible();
    await page.getByRole("button", { name: "Approve AI recommendation" }).click();
    await expect(page.getByText("Approved by Admin")).toBeVisible();

    // 5. IoT, AdTech & Statutory Accounting
    await clickAdminNav(page, "IoT, AdTech & accounting", "Property & enterprise");
    await expect(page.getByRole("heading", { name: "IoT, AdTech & Statutory Compliance" })).toBeVisible();
    await page.getByPlaceholder("Meter ID (e.g. MTR-B2-104)").fill("MTR-C1-208");
    await page.getByPlaceholder("Flat (e.g. B2-104)").fill("C1-208");
    await page.getByRole("button", { name: "Register meter" }).click();
    await expect(page.getByText("Smart meter registered.")).toBeVisible();
    await expect(page.getByText("MTR-C1-208")).toBeVisible();
    await expect(page.getByText("GST rules apply to every community and are published by the platform team.")).toBeVisible();
    await expect(page.getByText(/GST MAINTENANCE .* v1/)).toBeVisible();
    await page.getByPlaceholder(/Paste receipt text/).fill("Deccan Electricals\nCorridor LEDs\nTotal ₹14500");
    await page.getByRole("button", { name: "AI Parse Receipt" }).click();
    await expect(page.getByText(/Receipt read by AI|AI is unavailable, so this is a rough guess/)).toBeVisible();
    await expect(page.getByText("Deccan Electricals", { exact: true })).toBeVisible();

    await page.getByPlaceholder("Flat (e.g. A-502)").fill("A-502");
    await page.getByPlaceholder("Tower", { exact: true }).fill("A");
    await page.getByPlaceholder("Floor", { exact: true }).fill("5");
    await page.getByPlaceholder("Snag issue summary").fill("Balcony waterproofing check");
    await page.getByRole("button", { name: "Log snag" }).click();
    await expect(page.getByText("Builder handover snag logged.")).toBeVisible();
    await expect(page.getByText(/Clubhouse Espresso/)).toBeVisible();

    await page.getByRole("button", { name: "Export Tally Sales XML" }).click();
    await expect(page.getByText(/Downloaded tally-sales-vouchers-.*\.xml\./)).toBeVisible();
  });

  test("reviews pending KYC queue (approve & reject)", async ({ page }) => {
    const state = createInitialCommunityAdminState();
    await attachCommunityAdminBackend(page, state);

    await page.goto(PORTAL_URLS["community-admin"]);
    await clickAdminNav(page, "KYC review", "Community administration");
    await expect(page.getByRole("heading", { name: "KYC Verification Queue" })).toBeVisible();
    await expect(page.getByText("User #1001")).toBeVisible();
    await expect(page.getByText("User #1008")).toBeVisible();

    await page.getByRole("button", { name: "Approve" }).first().click();
    await expect(page.getByText("KYC request #91 marked VERIFIED.")).toBeVisible();

    await page.getByRole("button", { name: "Reject" }).first().click();
    await expect(page.getByText("KYC request #92 marked REJECTED.")).toBeVisible();
    await expect(page.getByText("Queue is clear")).toBeVisible();
  });

  test("negative: shows validation/API error banners and blocks unauthorized resident access", async ({ page }) => {
    const state = createInitialCommunityAdminState();
    await attachCommunityAdminBackend(page, state);

    // 1. CPOS validation when tenant name / GSTIN omitted
    await page.goto(`${PORTAL_URLS["community-admin"]}/cpos/properties`);
    await page.getByRole("button", { name: "Run AI Lease & KYC Check" }).click();
    await expect(page.getByText("Enter the tenant name and GSTIN first.")).toBeVisible();

    // 2. Governance support conflict (409) shows error banner instead of false confirmation
    await page.route("**/api/governance/proposals/*/support", (route) =>
      route.fulfill({ status: 409, json: { message: "You already supported this proposal." } }),
    );
    await clickAdminNav(page, "Governance & voting", "Community administration");
    await page.getByRole("button", { name: "Support proposal", exact: true }).first().click();
    await expect(page.getByText("You already supported this proposal.")).toBeVisible();
    await expect(page.getByText("Your support has been recorded.")).toHaveCount(0);

    // 3. Enterprise Ops empty Tally export & meter server rejection
    await page.route("**/api/finance/tally-export/*", (route) =>
      route.fulfill({ status: 200, contentType: "application/xml", body: "" }),
    );
    await page.route("**/api/v1/iot/meters", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 400, json: { message: "Meter serial already registered" } })
        : route.fallback(),
    );
    await clickAdminNav(page, "IoT, AdTech & accounting", "Property & enterprise");
    await page.getByRole("button", { name: "Export Tally Sales XML" }).click();
    await expect(page.getByText(/Could not export Tally sales vouchers\./)).toBeVisible();

    await page.getByPlaceholder("Meter ID (e.g. MTR-B2-104)").fill("MTR-DUP-01");
    await page.getByPlaceholder("Flat (e.g. B2-104)").fill("A-101");
    await page.getByRole("button", { name: "Register meter" }).click();
    await expect(page.getByText(/Could not register the meter\./)).toBeVisible();

    // 4. Unauthorized MEMBER account is denied admin workspace
    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9001,
        email: "member@portal.test",
        fullName: "Resident Only",
        role: "MEMBER",
        roles: ["MEMBER"],
        communityId: 1,
        permissions: ["View Events"],
        enabledModules: ["EVENTS"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS["community-admin"]);
    await expect(page.getByRole("heading", { name: "Community admin workspace unavailable" })).toBeVisible();
  });

  test("operates extended admin modules: Approvals/Roles, Elections/Bylaws, Finance ERP/TDS, Maintenance & Event Admin", async ({ page }) => {
    const state = createInitialCommunityAdminState();
    await attachCommunityAdminBackend(page, state);

    await page.goto(PORTAL_URLS["community-admin"]);

    // 1. Join Approvals

    await page.goto(PORTAL_URLS["community-admin"]);

    // 1. Join Approvals, Moderation, Roles & Bulk
    await clickAdminNav(page, "Approvals & moderation", "Community administration");
    await expect(page.getByRole("heading", { name: /Join Approvals, Moderation, Roles & Bulk Onboarding/ })).toBeVisible();
    await expect(page.getByText("Priya Menon")).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).first().click();
    await expect(page.getByText("Join request approved.")).toBeVisible();

    // 2. Elections, Bylaws & Polls
    await clickAdminNav(page, "Elections, bylaws & polls", "Community administration");
    await expect(page.getByRole("heading", { name: /Elections, Society Bylaws, Polls & Surveys/ })).toBeVisible();
    await page.getByLabel("Committee position").fill("Sports Sub-Committee 2027");
    await page.getByRole("button", { name: "Launch Election" }).click();
    await expect(page.getByText("Election created.")).toBeVisible();

    // 3. Finance ERP & TDS
    await clickAdminNav(page, "Finance ERP & TDS", "Finance & operations");
    await expect(page.getByRole("heading", { name: /Society Finance ERP/ })).toBeVisible();
    await expect(page.getByText("Platform-managed")).toBeVisible();
    await page.getByRole("button", { name: "Cheque Clearing" }).click();
    await page.getByPlaceholder("Cheque number").fill("CHQ-88412");
    await page.getByPlaceholder("Amount INR").fill("4500");
    await page.getByRole("button", { name: "Record Cheque" }).click();
    await expect(page.getByText("Cheque registered.")).toBeVisible();

    // 4. Assets, DG, Water & AMC
    await clickAdminNav(page, "Maintenance & AMC", "Finance & operations");
    await expect(page.getByRole("heading", { name: /Maintenance & operations/ })).toBeVisible();
    await page.getByRole("button", { name: "Capital projects" }).click();
    await page.getByPlaceholder("Project title (e.g. Solar Rooftop Phase 2)").fill("EV Charging Phase 3");
    await page.getByRole("button", { name: "Create Project" }).click();
    await expect(page.getByText("Project created.")).toBeVisible();

    // 5. Event Venues & Tasks Console
    await clickAdminNav(page, "Event venues & tasks", "Events & facilities");
    await expect(page.getByRole("heading", { name: /Event Venues, Tasks & Volunteers Console/ })).toBeVisible();
    await expect(page.getByText("Clubhouse Auditorium")).toBeVisible();
    await page.getByPlaceholder("Venue name (e.g. Amphitheatre Lawn)").fill("East Pergola Terrace");
    await page.getByRole("button", { name: "Add Venue" }).click();
    await expect(page.getByText("Event venue saved.")).toBeVisible();
  });
});
