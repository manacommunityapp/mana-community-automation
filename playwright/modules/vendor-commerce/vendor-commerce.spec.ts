import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachVendorBackend, createInitialVendorState } from "./fixtures/vendor-backend.ts";

test.describe("Vendor Commerce Portal E2E", () => {
  test("creates & pauses marketplace products and confirms customer sales order", async ({ page }) => {
    const state = createInitialVendorState();
    await attachVendorBackend(page, state);

    await page.goto(PORTAL_URLS.vendor);
    await expect(page.getByRole("heading", { name: "Mana Vendor Portal" })).toBeVisible();

    await page.getByRole("link", { name: "Products" }).click();
    await expect(page.getByRole("heading", { name: /^Products\b/ })).toBeVisible();
    await expect(page.getByText("Organic Honey 500g").first()).toBeVisible();

    await page.getByRole("button", { name: "Add product" }).click();
    await page.getByLabel(/Product title/).fill("Cold-Pressed Groundnut Oil 1L");
    await page.getByLabel(/Category/).fill("GROCERIES");
    await page.getByLabel(/Price \(₹ INR\)/).fill("290");
    await page.getByRole("button", { name: "Run AI Listing Screener" }).click();
    await expect(
      page.getByText(/cleared policy screening|The AI listing screener is not available right now/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save listing" }).click();
    await expect(page.getByText("Cold-Pressed Groundnut Oil 1L").first()).toBeVisible();

    await page.getByRole("button", { name: "Pause" }).first().click();
    await expect(page.getByText(/^PAUSED$/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Resume" }).first().click();
    await expect(page.getByText(/^ACTIVE$/i).first()).toBeVisible();

    await page.getByRole("link", { name: "Orders", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Orders", exact: true })).toBeVisible();
    await expect(page.getByText("ORD-201")).toBeVisible();
    await page.getByRole("button", { name: "Confirm order" }).click();
    await expect(page.getByText(/^CONFIRMED$/i).first()).toBeVisible();

    await page.getByRole("link", { name: "Verticals & AdTech" }).click();
    await expect(page.getByRole("heading", { name: "Merchant Verticals & AdTech" })).toBeVisible();
    await expect(page.getByText("Ghar Ka Dabba Weekly")).toBeVisible();
    await expect(page.getByText("Diwali Gourmet Showcase")).toBeVisible();
    await expect(page.getByText(/HONEY15/)).toBeVisible();
    await expect(page.getByText("Ravi Fine Gems")).toBeVisible();
  });

  test("negative: shows error alert on failed listing save and denies resident without vendor role", async ({ page }) => {
    const state = createInitialVendorState();
    await attachVendorBackend(page, state);
    await page.route("**/api/marketplace/listings", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 400, json: { message: "Listing price violates cap" } })
        : route.fallback(),
    );

    await page.goto(PORTAL_URLS.vendor);
    await page.getByRole("link", { name: "Products" }).click();
    await page.getByRole("button", { name: "Add product" }).click();
    await page.getByLabel(/Product title/).fill("Blocked Sample");
    await page.getByLabel(/Category/).fill("GROCERIES");
    await page.getByLabel(/Price \(₹ INR\)/).fill("999");
    await page.getByRole("button", { name: "Save listing" }).click();
    await expect(page.getByRole("alert")).toContainText("Listing price violates cap");

    await page.unrouteAll();
    await attachPortalApiMock(
      page,
      {
        userId: 9004,
        email: "resident@portal.test",
        fullName: "Resident User",
        role: "MEMBER",
        roles: ["MEMBER"],
        communityId: 1,
        permissions: ["View Marketplace"],
        enabledModules: ["MARKETPLACE"],
      },
      () => undefined,
    );
    await page.goto(PORTAL_URLS.vendor);
    await expect(page.getByRole("heading", { name: "Vendor workspace unavailable" })).toBeVisible();
  });

  test("operates GST Billing, Khata Ledger and Mana Fresh Seller Ops", async ({ page }) => {
    const state = createInitialVendorState();
    await attachVendorBackend(page, state);

    await page.goto(PORTAL_URLS.vendor);
    await page.getByRole("link", { name: "GST, Khata & Group-Buy" }).click();
    await expect(page.getByRole("heading", { name: /Vendor GST Billing, Khata Ledger/ })).toBeVisible();

    await page.getByLabel(/Customer \/ Community/).fill("Maple Towers Association");
    await page.getByLabel(/Item or service/).fill("Housekeeping Supplies");
    await page.getByLabel(/Price before GST/).fill("8400");
    await page.getByRole("button", { name: "Issue tax invoice" }).click();
    await expect(page.getByText("Tax invoice generated.")).toBeVisible();
    await expect(page.getByText(/8,?400/)).toBeVisible();

    await page.getByRole("tab", { name: "Vendor Khata Ledger" }).click();
    await page.getByPlaceholder("Party name").fill("Deccan Dairy Supply");
    await page.getByRole("button", { name: "Add Party" }).click();
    await expect(page.getByText("Khata party added.")).toBeVisible();
    await expect(page.getByText("Deccan Dairy Supply")).toBeVisible();

    await page.getByRole("link", { name: "Mana Fresh Ops" }).click();
    await expect(page.getByRole("heading", { name: "Mana Fresh Vendor Operations" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Catalog, Pricing & Bank" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Batches & QC/ })).toBeVisible();
  });
});
