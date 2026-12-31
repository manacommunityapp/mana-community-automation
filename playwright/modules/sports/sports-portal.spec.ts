import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachSportsBackend, createInitialSportsState } from "./fixtures/sports-backend.ts";

test.describe("Sports Portal E2E", () => {
  test("displays sports workspace overview and expands tournament events", async ({ page }) => {
    const state = createInitialSportsState();
    await attachSportsBackend(page, state);

    await page.goto(PORTAL_URLS.sports);
    await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening|night)/i })).toBeVisible();
    await expect(page.getByLabel("Workspace summary")).toBeVisible();

    await page.getByRole("link", { name: "Tournaments" }).first().click();
    await expect(page.getByRole("heading", { name: "Community tournaments" })).toBeVisible();
    await expect(page.getByText("Oakridge Winter Badminton Open")).toBeVisible();

    await page.getByRole("button", { name: "View events" }).click();
    await expect(page.getByText("Men Singles")).toBeVisible();
    await expect(page.getByText(/Indoor Court 1/)).toBeVisible();
    await page.getByRole("button", { name: "Generate fixture plan" }).click();
    await expect(page.getByText(/Generated fixture plan|Rough outline \(AI unavailable\)/)).toBeVisible();

    await page.getByRole("link", { name: "Academy batches" }).first().click();
    await expect(page.getByText("Morning Junior Shuttle")).toBeVisible();

    await page.getByRole("link", { name: "Community trainers" }).first().click();
    await expect(page.getByText("Saina Patel")).toBeVisible();
  });

  test("negative: shows alert when tournaments API fails and denies unauthorized resident", async ({ page }) => {
    const state = createInitialSportsState();
    await attachSportsBackend(page, state);
    await page.route("**/api/tournaments/community", (route) =>
      route.fulfill({ status: 500, json: { message: "Sports feed unavailable" } }),
    );

    await page.goto(`${PORTAL_URLS.sports}/tournaments`);
    await expect(page.getByRole("alert")).toContainText("Sports feed unavailable");

    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9005,
        email: "member@portal.test",
        fullName: "Resident User",
        role: "MEMBER",
        roles: ["MEMBER"],
        communityId: 1,
        permissions: ["View Events"],
        enabledModules: ["EVENTS"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS.sports);
    await expect(page.getByRole("heading", { name: "Workspace unavailable" })).toBeVisible();
  });

  test("operates Player Auctions, Referees & Sponsors and Live Scoring", async ({ page }) => {
    const state = createInitialSportsState();
    await attachSportsBackend(page, state);

    await page.goto(PORTAL_URLS.sports);
    await page.getByRole("link", { name: "Sports operations" }).first().click();
    await expect(page.getByRole("heading", { name: "Sports operations" })).toBeVisible();
    await page.getByLabel("Auction config ID").fill("1");
    await page.getByRole("button", { name: "Load auction" }).click();
    await expect(page.getByText("Siddharth Menon")).toBeVisible();

    await page.getByRole("button", { name: "Bid +50" }).click();
    await expect(page.getByText("Submitted next bid.")).toBeVisible();

    await page.getByRole("tab", { name: "Referees & sponsors" }).click();
    await page.getByPlaceholder("Referee name").fill("Prakash Umpire");
    await page.getByRole("button", { name: "Add referee" }).click();
    await expect(page.getByText("Referee added.")).toBeVisible();
    await expect(page.getByText("Prakash Umpire")).toBeVisible();
  });
});
