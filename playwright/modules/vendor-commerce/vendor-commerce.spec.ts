import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachVendorBackend, createInitialVendorState } from "./fixtures/vendor-backend.ts";

test.describe("Vendor Commerce Portal E2E", () => {
  test("creates & pauses marketplace products and confirms customer sales order", async ({ page }) => {
    const state = createInitialVendorState();
    await attachVendorBackend(page, state);

    await page.goto(PORTAL_URLS.vendor);
    await expect(page.getByRole("heading", { name: "Mana Vendor Portal" })).toBeVisible();

    await page.getByRole("link", { name: "Products" }).click();
    await expect(page.getByRole("heading", { name: "Products", exact: true })).toBeVisible();
    await expect(page.getByText("Organic Honey 500g")).toBeVisible();

    await page.getByRole("button", { name: "Add product" }).click();
    await page.getByLabel("Title").fill("Cold-Pressed Groundnut Oil 1L");
    await page.getByLabel("Category").fill("GROCERIES");
    await page.getByLabel("Price", { exact: true }).fill("290");
    await page.getByRole("button", { name: "AI Listing Screener" }).click();
    await expect(page.getByText(/cleared policy screening/)).toBeVisible();
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByText("Cold-Pressed Groundnut Oil 1L")).toBeVisible();

    await page.getByRole("link", { name: "Orders" }).click();
    await expect(page.getByRole("heading", { name: "Orders", exact: true })).toBeVisible();
    await expect(page.getByText("Order ORD-201")).toBeVisible();
    await page.getByRole("button", { name: "Mark confirmed" }).click();
    await expect(page.getByText("CONFIRMED", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Verticals & AdTech" }).click();
    await expect(page.getByRole("heading", { name: "Merchant Verticals & AdTech" })).toBeVisible();
    await expect(page.getByText("Ghar Ka Dabba Weekly")).toBeVisible();
    await expect(page.getByText("Diwali Gourmet Showcase")).toBeVisible();
    await expect(page.getByText(/HONEY15/)).toBeVisible();
    await expect(page.getByText("Ravi Fine Gems")).toBeVisible();
  });
});
