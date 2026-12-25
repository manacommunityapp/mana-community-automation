import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachCommunityAdminBackend,
  createInitialCommunityAdminState,
} from "./fixtures/community-admin-backend.ts";

test.describe("Community Admin Hub E2E", () => {
  test("publishes announcements, creates & votes on governance proposals, and inspects helpdesk & facilities", async ({ page }) => {
    const state = createInitialCommunityAdminState();
    await attachCommunityAdminBackend(page, state);

    await page.goto(PORTAL_URLS["community-admin"]);
    const nav = page.getByLabel("Community Admin navigation");

    // 1. Notices / Announcements
    await nav.getByRole("link", { name: "Announcements" }).click();
    await expect(page.getByRole("heading", { name: "Community Announcements" })).toBeVisible();
    await expect(page.getByText("Water Tank Cleaning")).toBeVisible();

    await page.getByPlaceholder("Announcement title").fill("Annual Fire Drill Notice");
    await page.getByPlaceholder("Details for residents...").fill("Mandatory evacuation drill on Saturday 10 AM.");
    await page.getByRole("button", { name: "Publish announcement" }).click();
    await expect(page.getByText("Announcement published.")).toBeVisible();
    await expect(page.getByText("Annual Fire Drill Notice")).toBeVisible();

    // 2. Association Governance & Voting
    await nav.getByRole("link", { name: "Governance & Voting" }).click();
    await expect(page.getByRole("heading", { name: "Association Governance & Voting" })).toBeVisible();
    await page.getByPlaceholder("Proposal title").fill("EV Charger Bay Expansion");
    await page.getByPlaceholder(/Resolution details/).fill("Add 6 fast AC chargers in Basement 1.");
    await page.getByRole("button", { name: "Create proposal" }).click();
    await expect(page.getByText("Governance proposal created.")).toBeVisible();
    await expect(page.getByText("EV Charger Bay Expansion")).toBeVisible();

    await page.getByRole("button", { name: /^Yes \(/ }).first().click();
    await expect(page.getByText("Vote (YES) recorded.")).toBeVisible();

    // 3. Complaints & Facilities
    await nav.getByRole("link", { name: "Complaints" }).click();
    await expect(page.getByRole("heading", { name: "Complaints" })).toBeVisible();
    await expect(page.getByText("Lift B intercom intermittent")).toBeVisible();

    await nav.getByRole("link", { name: "Facilities" }).click();
    await expect(page.getByRole("heading", { name: "Facilities" })).toBeVisible();
    await expect(page.getByText("Clubhouse Banquet Hall")).toBeVisible();
  });
});
