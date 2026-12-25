import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachOperationsBackend, createInitialOperationsState } from "./fixtures/operations-backend.ts";

test.describe("Operations & Gate Management E2E", () => {
  test("records walk-in visitor, checks out guest, registers parcel and verifies pickup OTP", async ({ page }) => {
    const state = createInitialOperationsState();
    await attachOperationsBackend(page, state);

    await page.goto(PORTAL_URLS.operations);
    await page.getByRole("link", { name: "Visitor Entry" }).click();
    await expect(page.getByRole("heading", { name: "Visitor entry" })).toBeVisible();
    await expect(page.getByText("Plumber Ganesh")).toBeVisible();

    await page.getByLabel("Visitor name").fill("Technician Suman");
    await page.getByLabel("Flat number").fill("C-401");
    await page.getByLabel("Purpose").fill("Broadband repair");
    await page.getByRole("button", { name: "Record entry" }).click();
    await expect(page.getByText(/Entry recorded/)).toBeVisible();
    await expect(page.getByText("Technician Suman")).toBeVisible();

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

    await page.getByPlaceholder("Card # (e.g. RFID-901)").fill("RFID-905");
    await page.getByPlaceholder("Flat (e.g. A-204)").fill("C-302");
    await page.getByRole("button", { name: "Issue card" }).click();
    await expect(page.getByText("RFID access card issued.")).toBeVisible();
    await expect(page.getByText("RFID-905")).toBeVisible();
  });
});
