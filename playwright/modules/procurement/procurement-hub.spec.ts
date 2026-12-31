import { expect, test } from "@playwright/test";
import { PORTAL_URLS as SHARED_PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachProcurementBackend,
  createInitialProcurementState,
  type ProcurementMockState,
} from "./fixtures/procurement-backend.ts";

const PORTAL_URLS = {
  admin: SHARED_PORTAL_URLS["community-admin"],
  vendor: SHARED_PORTAL_URLS.vendor,
  resident: SHARED_PORTAL_URLS.resident,
};

test.describe.serial("Mana Business & Procurement Hub E2E (Admin + Vendor + Resident)", () => {
  let state: ProcurementMockState;

  test.beforeEach(() => {
    if (!state) state = createInitialProcurementState();
  });

  test("1. Admin uses Mana Buddy & RFQ -> Vendor submits quote -> Admin awards PO -> Vendor acknowledges -> Admin records GRN & pays invoice", async ({
    browser,
  }) => {
    const adminCtx = await browser.newContext();
    const vendorCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    const vendorPage = await vendorCtx.newPage();

    await attachProcurementBackend(adminPage, state, "admin");
    await attachProcurementBackend(vendorPage, state, "vendor");

    // 1. Admin navigates to Procurement Hub
    await adminPage.goto(PORTAL_URLS.admin);
    const nav = adminPage.getByLabel("Primary navigation");
    const filter = adminPage.getByLabel("Filter navigation menu");
    await filter.fill("Procurement hub");
    await nav.getByRole("link", { name: "Procurement hub" }).click();
    await filter.fill("");
    await expect(adminPage.getByRole("heading", { name: "Procurement hub" })).toBeVisible();

    // 2. Admin parses RFQ with Mana Buddy AI & publishes it
    await adminPage
      .getByPlaceholder("e.g. 50 litres floor cleaner and 20 mops for Block A next month")
      .fill("50 litres concentrated floor cleaner for Block A next month");
    await adminPage.getByRole("button", { name: "Parse with AI" }).click();
    await expect(adminPage.getByText("Mana Buddy prefilled your RFQ details.")).toBeVisible();
    await expect(adminPage.getByPlaceholder("RFQ title *")).toHaveValue("Monthly Cleaning & Floor Care Supply");

    await adminPage.getByRole("button", { name: "Create & Publish RFQ" }).click();
    await expect(adminPage.getByText("RFQ created and published.")).toBeVisible();
    await expect(adminPage.getByText("Monthly Cleaning & Floor Care Supply")).toBeVisible();

    // 3. Vendor opens Society Procurement and submits an itemized quote
    await vendorPage.goto(PORTAL_URLS.vendor);
    await vendorPage.getByRole("link", { name: "Society Procurement" }).click();
    await expect(vendorPage.getByRole("heading", { name: "Society Procurement" })).toBeVisible();
    await expect(vendorPage.getByText("Monthly Cleaning & Floor Care Supply")).toBeVisible();

    await vendorPage.getByLabel(/Unit price for /).first().fill("180");
    await vendorPage.getByRole("button", { name: "Submit Quote" }).click();
    await expect(vendorPage.getByText("Quotation submitted.")).toBeVisible();
    await expect(vendorPage.getByText(/Submitted quote:/)).toBeVisible();

    // 4. Admin inspects quotes and awards the PO
    await adminPage.getByRole("button", { name: "Refresh" }).click();
    await adminPage.getByRole("button", { name: "Quotes", exact: true }).first().click();
    await expect(adminPage.getByText(/GreenClean Distributors/)).toBeVisible();
    await adminPage.getByRole("button", { name: "Award & Issue PO" }).click();
    await expect(adminPage.getByText("Quote awarded and Purchase Order issued.")).toBeVisible();

    // 5. Vendor refreshes and confirms the Purchase Order
    await vendorPage.getByRole("button", { name: "Refresh" }).click();
    await vendorPage.getByRole("tab", { name: /Purchase Orders/ }).click();
    await expect(vendorPage.getByText(/PO-1-/)).toBeVisible();
    await vendorPage.getByRole("button", { name: "Confirm Order" }).click();
    await expect(vendorPage.getByText("Purchase order acknowledged.")).toBeVisible();
    await expect(vendorPage.getByText(/^ACKNOWLEDGED$/i)).toBeVisible();

    // 6. Admin records GRN (fulfilling PO) and records + pays Supplier Invoice
    await adminPage.getByRole("button", { name: /POs, GRN & Invoices/ }).click();
    await adminPage.getByRole("button", { name: "Manage" }).first().click();
    await adminPage.getByPlaceholder("Challan / LR #").fill("CH-901");
    await adminPage.getByRole("button", { name: "Record GRN" }).click();
    await expect(adminPage.getByText("Goods receipt recorded and PO fulfilled.")).toBeVisible();
    await expect(adminPage.getByText(/GRN-1-/)).toBeVisible();

    await adminPage.getByPlaceholder("Invoice # *").fill("INV-2026-01");
    await adminPage.getByPlaceholder("Voucher ref").fill("PV-402");
    await adminPage.getByRole("button", { name: "Record Invoice" }).click();
    await expect(adminPage.getByText("Supplier invoice recorded.")).toBeVisible();
    await expect(adminPage.getByText("INV-2026-01", { exact: true })).toBeVisible();

    await adminPage.getByRole("button", { name: "Mark Paid" }).click();
    await expect(adminPage.getByText("Invoice marked paid.")).toBeVisible();
    await expect(adminPage.getByText(/INV-2026-01.*PAID/)).toBeVisible();

    await adminCtx.close();
    await vendorCtx.close();
  });

  test("2. Reverse Auction: Admin starts auction -> Vendor places & lowers bid -> Admin awards winning bid", async ({
    browser,
  }) => {
    const adminCtx = await browser.newContext();
    const vendorCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    const vendorPage = await vendorCtx.newPage();

    await attachProcurementBackend(adminPage, state, "admin");
    await attachProcurementBackend(vendorPage, state, "vendor");

    await adminPage.goto(`${PORTAL_URLS.admin}/procurement`);
    await adminPage.getByPlaceholder("RFQ title *").fill("Corridor LED Retrofit");
    await adminPage.getByPlaceholder("Item / product name *").fill("18W LED Tube Light");
    await adminPage.getByPlaceholder("Quantity *").fill("100");
    await adminPage.getByPlaceholder("Estimated budget (₹)").fill("15000");
    await adminPage.getByRole("button", { name: "Create & Publish RFQ" }).click();
    await expect(adminPage.getByText("Corridor LED Retrofit")).toBeVisible();

    await adminPage.getByRole("button", { name: "Start Auction" }).first().click();
    await expect(adminPage.getByText("Reverse auction enabled.")).toBeVisible();

    // Vendor places bid and lowers it
    await vendorPage.goto(PORTAL_URLS.vendor);
    await vendorPage.getByRole("link", { name: "Society Procurement" }).click();
    await vendorPage.getByRole("tab", { name: /Auctions/ }).click();
    await expect(vendorPage.getByText("Corridor LED Retrofit")).toBeVisible();

    await vendorPage.getByPlaceholder("Total bid ₹").fill("12500");
    await vendorPage.getByRole("button", { name: "Place bid", exact: true }).click();
    await expect(vendorPage.getByText("Bid placed.")).toBeVisible();
    await expect(vendorPage.getByText("Rank #1")).toBeVisible();

    await vendorPage.getByPlaceholder("Total bid ₹").fill("11800");
    await vendorPage.getByRole("button", { name: "Place bid", exact: true }).click();
    await expect(vendorPage.getByText(/Lowest bid:.*11,800/)).toBeVisible();

    // Admin awards bid
    await adminPage.getByRole("button", { name: /Reverse Auctions/ }).click();
    await adminPage.getByRole("button", { name: "View Bids" }).first().click();
    await expect(adminPage.getByText(/GreenClean Distributors.*11,800/)).toBeVisible();
    await adminPage.getByRole("button", { name: "Award Bid" }).click();
    await expect(adminPage.getByText("Auction bid awarded.")).toBeVisible();

    await adminCtx.close();
    await vendorCtx.close();
  });

  test("3. Cross-Community BulkBuy: Admin launches pool -> Resident joins pool & searches verified suppliers", async ({
    browser,
  }) => {
    const adminCtx = await browser.newContext();
    const residentCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    const residentPage = await residentCtx.newPage();

    await attachProcurementBackend(adminPage, state, "admin");
    await attachProcurementBackend(residentPage, state, "resident");

    await adminPage.goto(`${PORTAL_URLS.admin}/procurement`);
    await adminPage.getByRole("button", { name: /BulkBuy/ }).click();

    await adminPage.getByPlaceholder("Product name *").fill("Eco Floor Cleaner 5L");
    await adminPage.getByPlaceholder("Campaign title").fill("April Eco Cleaner Pool");
    await adminPage.getByPlaceholder("Min order qty *").fill("100");
    await adminPage.getByPlaceholder("Bulk price/unit (₹) *").fill("425");
    await adminPage.getByPlaceholder("Retail price/unit (₹)").fill("500");
    await adminPage.getByLabel("Open across neighbouring communities").check();
    await adminPage.getByRole("button", { name: "Create & Activate" }).click();
    await expect(adminPage.getByText("BulkBuy campaign launched.")).toBeVisible();
    await expect(adminPage.getByText("April Eco Cleaner Pool")).toBeVisible();

    // Resident opens BulkBuy & Suppliers
    await residentPage.goto(PORTAL_URLS.resident);
    await residentPage.getByRole("link", { name: "BulkBuy & Suppliers" }).click();
    await expect(residentPage.getByRole("heading", { name: "Mana BulkBuy & Local Suppliers" })).toBeVisible();
    await expect(residentPage.getByText("April Eco Cleaner Pool")).toBeVisible();
    await expect(residentPage.getByText("Multi-Community")).toBeVisible();

    await residentPage.getByPlaceholder(/Qty \(/).fill("15");
    await residentPage.getByRole("button", { name: "Join Pool" }).click();
    await expect(residentPage.getByText("Your BulkBuy commitment has been recorded.")).toBeVisible();
    await expect(residentPage.getByText("You committed 15 litres")).toBeVisible();

    // Resident browses verified suppliers
    await residentPage.getByRole("button", { name: /Verified Suppliers/ }).click();
    await expect(residentPage.getByText("GreenClean Distributors")).toBeVisible();
    await expect(residentPage.getByText("Pine Floor Disinfectant 5L")).toBeVisible();

    await adminCtx.close();
    await residentCtx.close();
  });

  test("4. Calendar, Smart Reorder, Savings, Supplier Catalogue & Reliability Feedback + MSME Finance Connect", async ({
    browser,
  }) => {
    const adminCtx = await browser.newContext();
    const vendorCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    const vendorPage = await vendorCtx.newPage();

    await attachProcurementBackend(adminPage, state, "admin");
    await attachProcurementBackend(vendorPage, state, "vendor");

    // 1. Vendor adds a product & replies to reliability feedback
    await vendorPage.goto(PORTAL_URLS.vendor);
    await vendorPage.getByRole("link", { name: "Society Procurement" }).click();
    await vendorPage.getByRole("tab", { name: /Catalogue/ }).click();
    await vendorPage.getByLabel("Product name *").fill("Microfiber Lobby Mop");
    await vendorPage.getByLabel("Wholesale price (₹) *").fill("240");
    await vendorPage.getByRole("button", { name: "Add to catalogue" }).click();
    await expect(vendorPage.getByText("Wholesale product added.")).toBeVisible();
    await expect(vendorPage.getByText("Microfiber Lobby Mop")).toBeVisible();

    await vendorPage.getByRole("tab", { name: /Reliability/ }).click();
    await vendorPage
      .getByPlaceholder("Write supplier response…")
      .fill("Traffic diversion delayed truck; notified gate guard in advance.");
    await vendorPage.getByRole("button", { name: "Submit reply" }).click();
    await expect(vendorPage.getByText("Response saved.")).toBeVisible();
    await expect(
      vendorPage.getByText("Your reply: Traffic diversion delayed truck; notified gate guard in advance."),
    ).toBeVisible();

    // 2. Admin schedules Purchase Calendar, checks Smart Reorder, triggers RFQ, and submits MSME Finance Referral
    await adminPage.goto(`${PORTAL_URLS.admin}/procurement`);
    await adminPage.getByRole("button", { name: "Calendar, Reorder & Savings" }).click();
    await adminPage.getByPlaceholder("Item / service title *").fill("Lobby Sanitizer Refill");
    await adminPage.getByPlaceholder("Est. budget (₹)").fill("8500");
    await adminPage.getByRole("button", { name: "Add Schedule" }).click();
    await expect(adminPage.getByText("Calendar schedule created.")).toBeVisible();
    await expect(adminPage.getByText("Lobby Sanitizer Refill").first()).toBeVisible();
    await expect(adminPage.getByText("URGENT", { exact: true })).toBeVisible();

    await adminPage.getByRole("button", { name: "Create RFQ" }).first().click();
    await expect(adminPage.getByText("RFQ created from calendar.")).toBeVisible();

    // 3. Admin verifies MSME Finance Connect readiness & submits referral application
    await adminPage.getByRole("button", { name: "MSME Finance Connect" }).click();
    await expect(adminPage.getByText("MSME Finance Connect — Readiness Checklist")).toBeVisible();
    await expect(adminPage.getByText(/Active community procurement workspace/)).toBeVisible();
    await adminPage.getByPlaceholder("Amount (₹)").fill("250000");
    await adminPage.getByPlaceholder("GSTIN (optional)").fill("36AABCG1234F1Z5");
    await adminPage.getByRole("button", { name: "Submit Referral Request" }).click();
    await expect(adminPage.getByText("Finance referral submitted.")).toBeVisible();
    await expect(adminPage.getByText(/Invoice Financing · KredX/)).toBeVisible();

    await adminCtx.close();
    await vendorCtx.close();
  });

  test("5. Negative: rejected RFQ creation & invalid reverse auction bid display server error cleanly", async ({
    browser,
  }) => {
    const adminCtx = await browser.newContext();
    const vendorCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    const vendorPage = await vendorCtx.newPage();

    await attachProcurementBackend(adminPage, state, "admin");
    await attachProcurementBackend(vendorPage, state, "vendor");

    await adminPage.route("**/api/procurement-hub/rfqs", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 400, json: { message: "Estimated budget must be greater than zero" } })
        : route.fallback(),
    );
    await adminPage.goto(`${PORTAL_URLS.admin}/procurement`);
    await adminPage.getByPlaceholder("RFQ title *").fill("Invalid Zero-Budget RFQ");
    await adminPage.getByPlaceholder("Item / product name *").fill("Cable Ties");
    await adminPage.getByPlaceholder("Quantity *").fill("10");
    await adminPage.getByPlaceholder("Estimated budget (₹)").fill("0");
    await adminPage.getByRole("button", { name: "Create & Publish RFQ" }).click();
    await expect(adminPage.getByText("Estimated budget must be greater than zero")).toBeVisible();
    await expect(adminPage.getByText("RFQ created and published.")).toHaveCount(0);

    // Create a valid auction RFQ so the vendor has a live auction to bid on
    await adminPage.unroute("**/api/procurement-hub/rfqs");
    await adminPage.getByPlaceholder("RFQ title *").fill("Basement Pump Overhaul");
    await adminPage.getByPlaceholder("Item / product name *").fill("5HP Submersible Pump");
    await adminPage.getByPlaceholder("Quantity *").fill("2");
    await adminPage.getByPlaceholder("Estimated budget (₹)").fill("60000");
    await adminPage.getByRole("button", { name: "Create & Publish RFQ" }).click();
    await expect(adminPage.getByText("Basement Pump Overhaul")).toBeVisible();
    await adminPage.getByRole("button", { name: "Start Auction" }).first().click();
    await expect(adminPage.getByText("Reverse auction enabled.")).toBeVisible();

    await vendorPage.route("**/api/procurement-hub/supplier/auctions/*/bids", (route) =>
      route.fulfill({ status: 400, json: { message: "Bid must be strictly lower than current best bid" } }),
    );
    await vendorPage.goto(PORTAL_URLS.vendor);
    await vendorPage.getByRole("link", { name: "Society Procurement" }).click();
    await vendorPage.getByRole("tab", { name: /Auctions/ }).click();
    await vendorPage.getByPlaceholder("Total bid ₹").first().fill("99999");
    await vendorPage.getByRole("button", { name: "Place bid", exact: true }).first().click();
    await expect(vendorPage.getByText("Bid must be strictly lower than current best bid")).toBeVisible();

    await adminCtx.close();
    await vendorCtx.close();
  });
});
