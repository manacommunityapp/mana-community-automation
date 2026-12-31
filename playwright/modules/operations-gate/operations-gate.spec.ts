import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachOperationsBackend, createInitialOperationsState } from "./fixtures/operations-backend.ts";

test.describe("Operations & Gate Management E2E", () => {
  test("records walk-in visitor, checks out guest, registers parcel and verifies pickup OTP", async ({ page }) => {
    const state = createInitialOperationsState();
    await attachOperationsBackend(page, state);

    await page.goto(PORTAL_URLS.operations);
    await page.getByRole("link", { name: "Visitor Entry" }).click();
    await expect(page.getByRole("heading", { name: "Visitor entry" })).toBeVisible();
    await expect(page.getByText("Plumber Ganesh").first()).toBeVisible();

    await page.getByLabel("Visitor name").fill("Technician Suman");
    await page.getByLabel("Flat number").fill("C-401");
    await page.getByLabel("Purpose").fill("Broadband repair");
    await page.getByRole("button", { name: "Record entry" }).click();
    await expect(page.getByText(/Entry recorded/)).toBeVisible();
    await expect(page.getByText("Technician Suman").first()).toBeVisible();

    await page.getByRole("button", { name: "Check out" }).first().click();
    await expect(page.getByText(/checked out\./)).toBeVisible();

    // Parcel desk
    await page.getByRole("link", { name: "Parcel Desk" }).click();
    await expect(page.getByRole("heading", { name: "Parcel desk" })).toBeVisible();
    await page.getByLabel("Flat number").fill("A-101");
    await page.getByLabel("Courier").fill("BlueDart");
    await page.getByLabel("Tracking number").fill("BD-99012");
    await page.getByRole("button", { name: "Register parcel" }).click();
    await expect(page.getByText("Parcel registered for the selected flat.")).toBeVisible();
    await expect(page.getByText("A-101")).toBeVisible();

    await page.getByPlaceholder("Resident OTP").fill("4321");
    await page.getByRole("button", { name: "Confirm pickup" }).click();
    await expect(page.getByText(/Parcel for A-101 was marked as collected\./)).toBeVisible();

    // Turnstiles, ANPR & SOS
    await page.getByRole("link", { name: "Turnstiles, ANPR & SOS" }).click();
    await expect(page.getByRole("heading", { name: "Turnstiles, ANPR & Safety Dispatch" })).toBeVisible();
    await expect(page.getByText("Configured")).toBeVisible();
    await page.getByPlaceholder("Incident location (required)").fill("Tower B Lobby");
    await page.getByRole("button", { name: "AI SOS Triage" }).click();
    await expect(page.getByText("Suggested Incident Plan")).toBeVisible();
    await page.getByRole("button", { name: "Trigger SOS" }).click();
    await expect(page.getByText("Emergency SOS (MEDICAL) raised for Tower B Lobby.")).toBeVisible();

    await page.getByPlaceholder("Subject name").fill("Tailgate Suspect");
    await page.getByRole("button", { name: "Flag subject" }).click();
    await expect(page.getByText("Watchlist entry added.")).toBeVisible();
    await expect(page.getByText("Tailgate Suspect")).toBeVisible();

    await page.getByPlaceholder("Resident's name").fill("Aarav");
    await page.getByRole("button", { name: "Find" }).click();
    await page.getByLabel("Card holder").selectOption("1001");
    await page.getByPlaceholder("Card # (e.g. RFID-901)").fill("RFID-905");
    await page.getByPlaceholder("Flat (e.g. A-204)").fill("C-302");
    await page.getByRole("button", { name: "Issue card" }).click();
    await expect(page.getByText("RFID access card issued.")).toBeVisible();
    await expect(page.getByText("RFID-905")).toBeVisible();
  });

  test("negative: wrong parcel OTP, SOS 500 safety alert, degraded hardware status, and resident role denial", async ({ page }) => {
    const state = createInitialOperationsState();
    await attachOperationsBackend(page, state);

    // Seed pending parcel and reject wrong OTP
    state.parcels.push({
      id: 77,
      flatNumber: "B-404",
      courierName: "DTDC",
      trackingNumber: "DT-7700",
      status: "PENDING_PICKUP",
      receivedAt: new Date().toISOString(),
    });
    await page.route("**/api/parcels/*/acknowledge", (route) =>
      route.fulfill({ status: 400, json: { message: "Invalid pickup OTP" } }),
    );
    await page.goto(PORTAL_URLS.operations);
    await page.getByRole("link", { name: "Parcel Desk" }).click();
    await expect(page.getByText("B-404")).toBeVisible();
    await page.getByPlaceholder("Resident OTP").fill("0000");
    await page.getByRole("button", { name: "Confirm pickup" }).click();
    await expect(page.getByText("Invalid pickup OTP")).toBeVisible();
    await expect(page.getByText("B-404")).toBeVisible();

    // Hardware degraded & SOS failure must show Unavailable + urgent fallback warning
    await page.route("**/api/v1/access/turnstiles/verifier-status", (route) =>
      route.fulfill({ status: 500, json: { message: "Verifier offline" } }),
    );
    await page.route("**/api/child-security/exit/dashboard", (route) =>
      route.fulfill({ status: 500, json: { message: "Service unavailable" } }),
    );
    await page.route("**/api/emergency/sos/trigger", (route) =>
      route.fulfill({ status: 500, json: { message: "Dispatch gateway down" } }),
    );
    await page.getByRole("link", { name: "Turnstiles, ANPR & SOS" }).click();
    await expect(page.getByText("Unavailable").first()).toBeVisible();
    await expect(page.getByText("Configured")).toHaveCount(0);

    await page.getByPlaceholder("Incident location (required)").fill("Basement P2");
    await page.getByRole("button", { name: "Trigger SOS" }).click();
    await expect(page.getByText(/SOS could not be confirmed\. Alert the response team directly now\./)).toBeVisible();

    // Resident holding View Visitors only must be denied Operations portal access
    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9002,
        email: "resident@portal.test",
        fullName: "Resident User",
        role: "MEMBER",
        roles: ["MEMBER"],
        communityId: 1,
        permissions: ["View Visitors"],
        enabledModules: ["VISITORS"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS.operations);
    await expect(page.getByRole("heading", { name: "Workspace unavailable" })).toBeVisible();
  });

  test("operates Mana Fresh Dispatch, CCTV/Patrol/Bus RFID & Active SOS, and Intercom/Displays/Bus Crew", async ({ page }) => {
    const state = createInitialOperationsState();
    await attachOperationsBackend(page, state);

    await page.goto(PORTAL_URLS.operations);

    // 1. Mana Fresh Dispatch
    await page.getByRole("link", { name: "Mana Fresh Dispatch" }).click();
    await expect(page.getByRole("heading", { name: /Mana Fresh/ })).toBeVisible();

    // 2. CCTV, Guard Patrols, Bus RFID & Active SOS
    await page.getByRole("link", { name: "CCTV, Patrol, Bus & SOS" }).click();
    await expect(page.getByRole("heading", { name: /CCTV Wall, Guard Patrols/ })).toBeVisible();
    await expect(page.getByText("Main Gate In-Cam")).toBeVisible();
    await page.getByRole("button", { name: "Snapshot" }).click();
    await expect(page.getByText("Camera snapshot captured.")).toBeVisible();
    await page.getByRole("button", { name: "Guard Patrols" }).click();
    await expect(page.getByText("Basement Pillar B12")).toBeVisible();

    // 3. Intercom, Wakeup Matrix, Displays & Bus Crew
    await page.getByRole("link", { name: "Intercom, Displays & Crew" }).click();
    await expect(page.getByRole("heading", { name: /Intercom Console, Lobby Terminals & Bus Crew Mode/ })).toBeVisible();
    await page.getByPlaceholder("Flat number (e.g. A-402)").fill("A-402");
    await page.getByPlaceholder("Visitor's name").fill("Guest Rohan");
    await page.getByRole("button", { name: "Call Flat" }).click();
    await expect(page.getByText("Intercom call initiated.")).toBeVisible();
    await page.getByRole("button", { name: "Test OEM Wakeup Matrix" }).click();
    await expect(page.getByText("OEM wakeup probe completed.")).toBeVisible();

    await page.getByRole("button", { name: "Bus Crew Trip Mode" }).click();
    await expect(page.getByText("KA-01-BUS-12")).toBeVisible();
    await page.getByRole("button", { name: "Roster" }).click();
    await expect(page.getByText(/Ananya/)).toBeVisible();
    await page.getByRole("button", { name: "Board" }).click();
    await expect(page.getByText("Marked ON BOARD.")).toBeVisible();
  });
});
