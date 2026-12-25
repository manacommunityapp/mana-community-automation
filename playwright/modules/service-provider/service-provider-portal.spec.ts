import { expect, test } from "@playwright/test";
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
    await expect(page.getByText(/AI Optimizer:/)).toBeVisible();

    await page.getByLabel("Category").selectOption("101");
    await page.getByLabel("Service title").fill("AC Foam Jet Wash");
    await page.getByLabel("Base price").fill("599");
    await page.getByRole("button", { name: "Add offering" }).click();

    await expect(page.getByText("Service offering created.")).toBeVisible();
    await expect(page.getByText("AC Foam Jet Wash")).toBeVisible();
  });
});
