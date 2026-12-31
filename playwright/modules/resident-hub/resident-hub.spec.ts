import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachResidentBackend, createInitialResidentState } from "./fixtures/resident-backend.ts";

test.describe("Resident Hub E2E", () => {
  test("explores overview, acknowledges notice, orders Mana Fresh, raises helpdesk ticket & posts socially", async ({ page }) => {
    const state = createInitialResidentState();
    await attachResidentBackend(page, state);

    await page.goto(PORTAL_URLS.resident);
    await expect(page.getByRole("heading", { name: /Welcome, Aarav Sharma/ })).toBeVisible();
    await expect(page.getByText("Winter Community Carnival", { exact: true })).toBeVisible();
    await expect(page.getByText("Badminton Court 1")).toBeVisible();

    // Announcements
    await page.getByRole("link", { name: "Announcements" }).click();
    await expect(page.getByRole("heading", { name: "Community Announcements" })).toBeVisible();
    await expect(page.getByText("Monsoon Basement Inspection")).toBeVisible();
    await page.getByRole("button", { name: "Acknowledge notice" }).click();
    await expect(page.getByText("Notice acknowledged.")).toBeVisible();

    // Mana Fresh
    await page.getByRole("link", { name: "Mana Fresh" }).click();
    await expect(page.getByRole("heading", { name: "Mana Fresh" })).toBeVisible();
    await expect(page.getByText("Farm Fresh Idli Batter")).toBeVisible();
    await page.getByRole("button", { name: "Add", exact: true }).first().click();
    await page.getByPlaceholder("Tower / Flat / Delivery Address").fill("A-1204 Oakridge");
    await page.getByRole("button", { name: "Checkout Storefront Order" }).click();
    await expect(page.getByText(/Mana Fresh order #.*placed\./)).toBeVisible();

    // Helpdesk
    await page.getByRole("link", { name: "Helpdesk" }).click();
    await expect(page.getByRole("heading", { name: "Helpdesk" })).toBeVisible();
    await page.getByLabel("Subject").fill("Basement water seepage near B2");
    await page.getByLabel("Description").fill("Slow leak spotted near pillar B2-04.");
    await page.getByRole("button", { name: "AI Triage Assist" }).click();
    await expect(page.getByText("AI Triage Suggestion")).toBeVisible();
    await page.getByRole("button", { name: "Submit request" }).click();
    await expect(page.getByText("Your request was submitted.")).toBeVisible();
    await expect(page.getByText("Basement water seepage near B2")).toBeVisible();

    // Social
    await page.getByRole("link", { name: "Social & Chat" }).click();
    await expect(page.getByRole("heading", { name: "Community Social & Chat" })).toBeVisible();
    await page.getByPlaceholder("Optional headline").fill("Table Tennis Meetup");
    await page.getByPlaceholder(/Share an update/).fill("Join us in Clubhouse Court 2 at 7 PM.");
    await page.getByRole("button", { name: "Publish post" }).click();
    await expect(page.getByText("Table Tennis Meetup")).toBeVisible();

    // Lifestyle & Verticals (Jewellery, Interiors, Food, Pets & Vehicle Care)
    await page.getByRole("link", { name: "Lifestyle & Verticals" }).click();
    await expect(page.getByRole("heading", { name: "Lifestyle, Dining & Verticals" })).toBeVisible();
    await expect(page.getByText("Deccan Hallmarks Jewellers")).toBeVisible();
    await page.getByRole("button", { name: /Interiors \(/ }).click();
    await expect(page.getByText("Studio Vastu Interiors")).toBeVisible();
    await page.getByRole("button", { name: "Save designer" }).click();
    await expect(page.getByText("Interior designer saved to your shortlist.")).toBeVisible();
    await page.getByRole("button", { name: /Food & Dining \(/ }).click();
    await expect(page.getByText("Home-Style South Tiffin")).toBeVisible();
    await page.getByRole("button", { name: "Pets & Vehicles" }).click();
    await expect(page.getByText("Bruno")).toBeVisible();
    await page.getByPlaceholder("Registration (e.g. TS09AB1234)").fill("TS09XY9876");
    await page.getByPlaceholder("Make (e.g. Tata)").fill("Tata");
    await page.getByPlaceholder("Model (e.g. Nexon)").fill("Nexon");
    await page.getByRole("button", { name: "Add vehicle" }).click();
    await expect(page.getByText("Vehicle added to Vehicle Care.")).toBeVisible();
    await expect(page.getByText("TS09XY9876")).toBeVisible();

    // Kitty & Circles
    await page.getByRole("link", { name: "Kitty & Circles" }).click();
    await expect(page.getByRole("heading", { name: "Kitty Party & Social Circles" })).toBeVisible();
    await page.getByPlaceholder("Circle name").fill("Tower B Sunday Club");
    await page.getByRole("button", { name: "Create circle" }).click();
    await expect(page.getByText("Kitty circle created.")).toBeVisible();
    await expect(page.getByText("Tower B Sunday Club")).toBeVisible();

    // Wallet & Mobility
    await page.getByRole("link", { name: "Wallet & Mobility" }).click();
    await expect(page.getByRole("heading", { name: "Mana Pay, Utilities & Mobility" })).toBeVisible();
    await page.getByPlaceholder("Amount ₹").fill("750");
    await page.getByRole("button", { name: "Request top-up" }).click();
    await expect(page.getByText(/Top-up request #\d+ for ₹750 created\. It is not paid yet, so your balance has not changed\./)).toBeVisible();
    await expect(page.getByText("₹1,200")).toBeVisible();
    await expect(page.getByText("BUS-04")).toBeVisible();
    await page.getByRole("button", { name: "Claim" }).click();
    await expect(page.getByText("Claimed voucher FRESH50.")).toBeVisible();

    // Wellness & Basket
    await page.getByRole("link", { name: "Wellness & Basket" }).click();
    await expect(page.getByRole("heading", { name: "Wellness & Basket" })).toBeVisible();
    await page.getByPlaceholder("Daily calories").fill("2200");
    await page.getByRole("button", { name: "Save goals" }).click();
    await expect(page.getByText("Daily wellness targets updated.")).toBeVisible();
    await expect(page.getByText("Organic Greens & Sprouts Box").first()).toBeVisible();

    // My Property & NOCs (CPOS)
    await page.getByRole("link", { name: "My Property & NOCs" }).click();
    await expect(page.getByRole("heading", { name: "My Property & NOCs" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Unit A-1204" })).toBeVisible();
    await expect(page.getByText("Sale Deed — A-1204")).toBeVisible();
    await page.getByLabel("Scheduled Date").fill("2026-12-30");
    await page.getByRole("button", { name: "Submit NOC Request" }).click();
    await expect(page.getByText("Move-in/out NOC request submitted.")).toBeVisible();
    await expect(page.getByText("PENDING_APPROVAL")).toBeVisible();

    // Split Bills, EV & AI
    await page.getByRole("link", { name: "Split Bills, EV & AI" }).click();
    await expect(page.getByRole("heading", { name: "Split Bills, EV & Assistant" })).toBeVisible();
    await expect(page.getByText("Basement B1 Charger 1")).toBeVisible();
    await page.getByPlaceholder("Expense title (e.g. Badminton Lights)").fill("Court Light Fee");
    await page.getByPlaceholder("Total ₹").fill("600");
    await page.getByPlaceholder("Split with (names, separated by commas)").fill("Rohan, Priya");
    await page.getByRole("button", { name: "Create split" }).click();
    await expect(page.getByText("Split bill created.")).toBeVisible();
    await expect(page.getByText("Court Light Fee")).toBeVisible();
    await page.getByPlaceholder("Ask about dues, bookings, or society rules...").fill("When are dues billed?");
    await page.getByRole("button", { name: "Ask AI" }).click();
    await expect(page.getByText(/generated on the 1st of every month/)).toBeVisible();
  });

  test("resident Aadhaar KYC verification with negative validation & invalid OTP + wallet/session negative cases", async ({ page }) => {
    const state = createInitialResidentState();
    await attachResidentBackend(page, state);

    await page.goto(PORTAL_URLS.resident);
    await page.getByRole("link", { name: "KYC verification" }).click();
    await expect(page.getByRole("heading", { name: "KYC & Identity Verification" })).toBeVisible();

    // 1. Negative: short Aadhaar blocked client-side before sending
    await page.getByPlaceholder("12-digit Aadhaar number (hashed client-side)").fill("12345");
    await page.getByRole("button", { name: "Send OTP" }).click();
    await expect(page.getByText("Enter a valid 12-digit Aadhaar number (hashed locally before sending).")).toBeVisible();

    // 2. Initiate with valid 12 digits -> negative invalid OTP -> positive valid OTP
    await page.getByPlaceholder("12-digit Aadhaar number (hashed client-side)").fill("123456789012");
    await page.getByRole("button", { name: "Send OTP" }).click();
    await expect(page.getByText("OTP sent to your registered Aadhaar mobile.")).toBeVisible();

    await page.getByPlaceholder("Enter 6-digit OTP").fill("000000");
    await page.getByRole("button", { name: "Verify OTP" }).click();
    await expect(page.getByText("Invalid Aadhaar OTP.")).toBeVisible();

    await page.getByPlaceholder("Enter 6-digit OTP").fill("123456");
    await page.getByRole("button", { name: "Verify OTP" }).click();
    await expect(page.getByText("KYC verified.")).toBeVisible();
    await expect(page.getByText("VERIFIED", { exact: true })).toBeVisible();

    // 3. Negative: wallet top-up server error leaves balance unchanged and surfaces error
    await page.route("**/api/v1/mana-pay/topups", (route) =>
      route.fulfill({ status: 400, json: { message: "Daily wallet limit exceeded" } }),
    );
    await page.getByRole("link", { name: "Wallet & Mobility" }).click();
    await page.getByPlaceholder("Amount ₹").fill("500");
    await page.getByRole("button", { name: "Request top-up" }).click();
    await expect(page.getByText(/Could not create the top-up\./)).toBeVisible();
    await expect(page.getByText("₹1,200")).toBeVisible();

    // 4. Negative: expired/unauthenticated session (401) renders sign-in form
    await page.unrouteAll();
    await page.route("**/api/**", (route) => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/users/me") || url.pathname.endsWith("/v1/auth/me")) {
        return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
      }
      return route.fulfill({ status: 200, json: [] });
    });
    await page.goto(PORTAL_URLS.resident);
    await expect(page.getByRole("heading", { name: "Sign in to Mana" })).toBeVisible();
  });

  test("operates extended resident modules: Visitors, Group Buy, Personal Finance, Travel, Doctors, Forums, Insurance, UPI/AI/mKit & Household", async ({ page }) => {
    const state = createInitialResidentState();
    await attachResidentBackend(page, state);

    await page.goto(PORTAL_URLS.resident);

    // 1. Visitors & Gate Passes
    await page.getByRole("link", { name: "Visitors & Gate Passes" }).click();
    await expect(page.getByRole("heading", { name: /Visitors, Parcels, Gate Passes & Child Exit/ })).toBeVisible();
    await page.getByPlaceholder("Visitor full name").fill("Guest Vikram");
    await page.getByRole("button", { name: "Generate Gate Pass" }).click();
    await expect(page.getByText(/Visitor pre-approval created/)).toBeVisible();

    // 2. Group Buying & Marketplace Hub
    await page.getByRole("link", { name: "Group Buy, Bazaar & Sell" }).click();
    await expect(page.getByRole("heading", { name: /Marketplace Hub, Group Buying & Bazaar/ })).toBeVisible();
    await expect(page.getByText("Organic Basmati 25kg")).toBeVisible();
    await page.getByPlaceholder("What should neighbors buy together?").fill("Fresh Alphonso Boxes");
    await page.getByRole("button", { name: "Request Group Deal" }).click();
    await expect(page.getByText("Demand request posted.")).toBeVisible();

    // 3. Personal Finance & Gold
    await page.getByRole("link", { name: "Personal Finance & Gold" }).click();
    await expect(page.getByRole("heading", { name: /Personal Finance, Wealth & Khata/ })).toBeVisible();
    await expect(page.getByText("INR 485000")).toBeVisible();
    await page.getByPlaceholder("Description").fill("Grocery Basket");
    await page.getByPlaceholder("Amount INR").fill("850");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Expense/transaction recorded.")).toBeVisible();

    // 4. Travel, Carpool & Movies
    await page.getByRole("link", { name: "Travel, Carpool & Movies" }).click();
    await expect(page.getByRole("heading", { name: /Travel, Commute, Movies & Experiences/ })).toBeVisible();
    await expect(page.getByText(/Oakridge Main Gate to Hitec City/)).toBeVisible();

    // 5. Doctors, Health & SOS + Community Forums
    await page.getByRole("link", { name: "Doctors, Health & SOS" }).click();
    await expect(page.getByRole("heading", { name: /Health Care, HealthGuard & Emergency SOS/ })).toBeVisible();
    await expect(page.getByText("Dr. Kavita Rao")).toBeVisible();

    await page.getByRole("link", { name: "Forums, Polls & Services" }).click();
    await expect(page.getByRole("heading", { name: /Community Forums, Home Services, Sports & Household/ })).toBeVisible();
    await expect(page.getByText("Solar EV Feasibility")).toBeVisible();

    // 6. Insurance Hub
    await page.getByRole("link", { name: "Insurance Hub" }).click();
    await expect(page.getByRole("heading", { name: /Insurance Hub, Claims Assistance & Group Cover/ })).toBeVisible();
    await expect(page.getByText("Family Shield Floater")).toBeVisible();
    await page.getByRole("button", { name: "Insurer Consents" }).click();
    await page.getByRole("button", { name: "Allow sharing my details for quotes" }).click();
    await expect(page.getByText("Insurer data sharing consent granted.")).toBeVisible();

    // 7. UPI Pay & History, AI Concierge & mKit Calculators
    await page.getByRole("link", { name: "UPI Pay & History" }).click();
    await expect(page.getByRole("heading", { name: /UPI Payments, AI Concierge & Resident mKit/ })).toBeVisible();
    await expect(page.getByText("REC-801")).toBeVisible();

    await page.getByRole("link", { name: "AI Concierge Chat" }).click();
    await page.getByPlaceholder("Ask Mana AI...").fill("When does the shuttle run?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/Main Gate shuttle runs every 20 minutes/)).toBeVisible();

    await page.getByRole("link", { name: "mKit Calculators" }).click();
    await expect(page.getByText("Loan / Home EMI Calculator")).toBeVisible();

    // 8. Household & Daily Help
    await page.getByRole("link", { name: "Household & Daily Help" }).click();
    await expect(page.getByRole("heading", { name: /Household Vehicles & Daily Help Attendance/ })).toBeVisible();
    await expect(page.getByText("A-1204")).toBeVisible();
    await page.getByPlaceholder("Plate number (e.g. KA01MJ1234)").fill("TS09MK4321");
    await page.getByRole("button", { name: "Add Vehicle" }).click();
    await expect(page.getByText("Vehicle registered.")).toBeVisible();
  });
});
