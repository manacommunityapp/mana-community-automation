import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachServiceProviderBackend, createInitialServiceProviderState } from "./fixtures/service-provider-backend.ts";

test.describe("Service Provider Portal E2E", () => {
  test("publishes a new service offering in the verified provider catalog", async ({ page }) => {
    const state = createInitialServiceProviderState();
    await attachServiceProviderBackend(page, state);

    await page.goto(`${PORTAL_URLS["service-provider"]}/services`);
    await expect(page.getByRole("heading", { name: "Services" })).toBeVisible();
    await expect(page.getByText("2BHK Deep Sanitization")).toBeVisible();
    await page.getByRole("button", { name: "AI Schedule Optimizer" }).click();
    await expect(
      page.getByText(/AI Optimizer:|The AI schedule optimizer is not available right now/),
    ).toBeVisible();

    await page.getByLabel("Category").selectOption("101");
    await page.getByLabel("Service title").fill("AC Foam Jet Wash");
    await page.getByLabel("Base price").fill("599");
    await page.getByRole("button", { name: "Publish Offering" }).click();

    await expect(page.getByText("Service offering created and published.")).toBeVisible();
    await expect(page.getByText("AC Foam Jet Wash")).toBeVisible();
  });

  test("negative: shows server validation error on offering failure and denies resident with catalog view only", async ({ page }) => {
    const state = createInitialServiceProviderState();
    await attachServiceProviderBackend(page, state);
    await page.route("**/api/service-platform/providers/me/offerings", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 400, json: { message: "Base price below category floor" } })
        : route.fallback(),
    );

    await page.goto(`${PORTAL_URLS["service-provider"]}/services`);
    await page.getByLabel("Category").selectOption("101");
    await page.getByLabel("Service title").fill("Underpriced TestWash");
    await page.getByLabel("Base price").fill("1");
    await page.getByRole("button", { name: "Publish Offering" }).click();
    await expect(page.getByText("Base price below category floor")).toBeVisible();
    await expect(page.getByText("Service offering created and published.")).toHaveCount(0);

    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9008,
        email: "resident@portal.test",
        fullName: "Resident User",
        role: "MEMBER",
        roles: ["MEMBER"],
        communityId: 1,
        permissions: ["View Service Catalog"],
        enabledModules: ["SERVICE_PLATFORM"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS["service-provider"]);
    await expect(page.getByRole("heading", { name: "Provider portal access required" })).toBeVisible();
  });

  test("operates Provider GST Invoices and AMC Plans", async ({ page }) => {
    const state = createInitialServiceProviderState();
    await attachServiceProviderBackend(page, state);

    await page.goto(PORTAL_URLS["service-provider"]);
    await page.getByRole("link", { name: "Invoices & AMC" }).click();
    await expect(page.getByRole("heading", { name: "Billing & Maintenance Plans" })).toBeVisible();

    await page.getByLabel("Client / unit name").fill("Villa B-14");
    await page.getByLabel("Amount (INR)").fill("3600");
    await page.getByRole("button", { name: "Issue Invoice" }).click();
    await expect(page.getByText("GST invoice created.")).toBeVisible();

    await page.getByRole("tab", { name: "AMC Service Plans" }).click();
    await page.getByLabel("Plan name").fill("Annual Split AC Care");
    await page.getByLabel("Annual price (INR)").fill("5200");
    await page.getByRole("button", { name: "Add AMC Plan" }).click();
    await expect(page.getByText("AMC plan published.")).toBeVisible();
    await expect(page.getByText("Annual Split AC Care")).toBeVisible();
  });
});
