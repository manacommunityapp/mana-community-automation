import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachOpenPlatformBackend,
  attachPublicExploreMock,
  createInitialOpenPlatformState,
  LINKED_RESIDENT_USER,
  STANDALONE_USER,
} from "./fixtures/open-platform-backend.ts";

test.describe("Open User Platform E2E (Guest, Standalone Non-Resident, and Resident)", () => {
  test("unauthenticated guest browses /explore, listing SEO/JSON-LD, 404 private guard, and /robots.txt", async ({ page }) => {
    const state = createInitialOpenPlatformState();
    await attachPublicExploreMock(page, state);

    // 1. Sign-in page offers link to unauthenticated Explore
    await page.goto(PORTAL_URLS.resident);
    await expect(page.getByRole("heading", { name: "Sign in to Mana" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Explore public activities without signing in/ })).toBeVisible();

    // 2. Explore listing with filters
    await page.goto(`${PORTAL_URLS.resident}/explore/Hyderabad`);
    await expect(page.getByRole("heading", { name: "Mana Explore — Hyderabad" })).toBeVisible();
    await expect(page.getByText("Saturday Badminton Open Play")).toBeVisible();
    await expect(page.getByText("Organic Alphonso Mangoes")).toBeVisible();

    await page.getByPlaceholder("Search cricket, fresh, event...").fill("badminton");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText("Saturday Badminton Open Play")).toBeVisible();
    await expect(page.getByText("Organic Alphonso Mangoes")).toHaveCount(0);

    // 2b. Nearby location discovery button invokes /public/v1/explore/nearby
    await page.context().grantPermissions(["geolocation"], { origin: PORTAL_URLS.resident });
    await page.context().setGeolocation({ latitude: 17.4969, longitude: 78.3614 });
    await page.getByLabel("Nearby radius").selectOption("30");
    await page.getByRole("button", { name: "Use my location" }).click();
    await expect(page.getByText(/Showing public listings within 30 km of your location/)).toBeVisible();
    await expect(page.getByText("Organic Alphonso Mangoes")).toBeVisible();
    await page.getByRole("button", { name: "Clear location" }).click();

    // 3. Public listing detail injects SEO canonical tag + JSON-LD SportsEvent
    await page.getByText("Saturday Badminton Open Play").click();
    await expect(page.getByRole("heading", { name: "Saturday Badminton Open Play" })).toBeVisible();
    await expect(page).toHaveTitle(/Saturday Badminton Open Play \| Mana Explore/);
    const jsonLd = await page.locator("#mana-seo-jsonld").textContent();
    expect(jsonLd).toBeTruthy();
    expect(JSON.parse(jsonLd!)).toMatchObject({
      "@context": "https://schema.org",
      "@type": "SportsEvent",
      name: "Saturday Badminton Open Play",
    });

    // 4. Non-public / missing listing fails gracefully (404)
    await page.goto(`${PORTAL_URLS.resident}/explore/listing/999999`);
    await expect(page.getByText("Listing not found")).toBeVisible();

    // 5. robots.txt allows /explore and disallows private paths
    const robots = await page.request.get(`${PORTAL_URLS.resident}/robots.txt`);
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Allow: /explore");
    expect(robotsText).toContain("Disallow: /my-mana");
    expect(robotsText).toContain("Disallow: /api/v1/me");
  });

  test("standalone non-resident uses My Mana end-to-end (Explore, Invitations, Activity, Addresses, Money & Services)", async ({ page }) => {
    const state = createInitialOpenPlatformState();
    await attachOpenPlatformBackend(page, STANDALONE_USER, state);

    // Lands on My Mana — never "No community workspace found"
    await page.goto(PORTAL_URLS.resident);
    await expect(page.getByRole("heading", { name: "My Mana" })).toBeVisible();
    await expect(page.getByText(/Priya Reddy/)).toBeVisible();
    await expect(page.getByText("No community workspace found")).toHaveCount(0);

    // Tab 1: Mana Explore
    await expect(page.getByText("Saturday Badminton Open Play")).toBeVisible();
    await page.getByPlaceholder("Area (e.g. Miyapur)").fill("Nizampet");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText("Organic Alphonso Mangoes")).toBeVisible();

    // Tab 2: External Invitations (negative invalid token -> positive valid token)
    await page.getByRole("button", { name: "Invitations" }).click();
    await expect(page.getByText("Miyapur Ladies Kitty Circle")).toBeVisible();

    await page.getByPlaceholder("Paste invite token").fill("BAD-TOKEN");
    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(page.getByText(/Invalid invitation token/)).toBeVisible();

    await page.getByPlaceholder("Paste invite token").fill("VALID-KITTY-TOKEN");
    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(page.getByText(/Invitation accepted!/)).toBeVisible();

    // Tab 3: My Activity & Memberships reflects newly accepted Kitty circle, Open Play & Join Society flow
    await page.getByRole("button", { name: "My Activity & Memberships" }).click();
    await expect(page.getByText("Nizampet Weekend Runners")).toBeVisible();
    await expect(page.getByText("Miyapur Ladies Kitty Circle")).toBeVisible();
    await expect(page.getByText("Order #FRSH-OPEN-801")).toBeVisible();
    await expect(page.getByText("Badminton")).toBeVisible();

    // Negative invalid society invite code -> positive valid invite code -> withdraw
    await page.getByPlaceholder("Society invite code").fill("INVALID-CODE");
    await page.getByPlaceholder("Flat / Unit No.").fill("402");
    await page.getByRole("button", { name: "Request to join" }).click();
    await expect(page.getByText(/No society has that invite code/)).toBeVisible();

    await page.getByPlaceholder("Society invite code").fill("OAK-2026");
    await page.getByPlaceholder("Flat / Unit No.").fill("402");
    await page.getByPlaceholder("Block (optional)").fill("B");
    await page.getByRole("button", { name: "Request to join" }).click();
    await expect(page.getByText(/Join request submitted for society admin approval/)).toBeVisible();
    await expect(page.getByText("Oakridge Residency")).toBeVisible();
    await expect(page.getByText("Unit: B-402")).toBeVisible();
    await page.getByRole("button", { name: "Withdraw" }).click();
    await expect(page.getByText("Join request withdrawn.")).toBeVisible();
    await expect(page.getByText("WITHDRAWN", { exact: true })).toBeVisible();

    // Create a standalone personal circle -> appears in memberships as OWNER
    await page.getByPlaceholder("Circle name").fill("Miyapur Sunday Cyclists");
    await page.getByRole("button", { name: "Create circle" }).click();
    await expect(page.getByText("Circle created.")).toBeVisible();
    await expect(page.getByText("Miyapur Sunday Cyclists")).toBeVisible();
    await expect(page.getByText(/Role: OWNER/)).toBeVisible();

    // Tab 4: Saved Addresses (independent house + second address -> set default -> remove)
    await page.getByRole("button", { name: "Saved Addresses" }).click();
    await page.getByPlaceholder("House / Plot / Street line").fill("Plot 42, Road 3");
    await page.getByPlaceholder("Area / Locality").fill("Miyapur");
    await page.getByPlaceholder("City").fill("Hyderabad");
    await page.getByPlaceholder("State").fill("Telangana");
    await page.getByPlaceholder("6-digit Pincode").fill("500049");
    await page.getByRole("button", { name: "Save address" }).click();
    await expect(page.getByText("Address saved.")).toBeVisible();
    await expect(page.getByText(/Plot 42, Road 3, Miyapur, Hyderabad, Telangana, 500049/)).toBeVisible();
    await expect(page.getByText("INDEPENDENT HOUSE").first()).toBeVisible();

    // Check Mana Fresh serviceability & zone catalog for independent house PIN 500049
    await page.getByRole("button", { name: "Check Fresh" }).first().click();
    await expect(page.getByText(/Mana Fresh delivers to PIN 500049/)).toBeVisible();
    await expect(page.getByText(/Miyapur Zone/)).toBeVisible();
    await expect(page.getByText("Farm Fresh Tomatoes")).toBeVisible();

    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("No saved addresses yet")).toBeVisible();

    // Tab 5: Money & Services (PFM, Recharge, Public Schools, Interior Designers; Gold & FD gated to SUPER_ADMIN)
    await page.getByRole("button", { name: "Money & Services" }).click();
    await expect(page.getByText("₹485000")).toBeVisible();
    await expect(page.getByText("Check live rate")).toBeVisible();
    await expect(page.getByText("3 operators")).toBeVisible();
    await expect(page.getByText("0 products")).toBeVisible();

    await page.getByPlaceholder("City (e.g. Hyderabad)").fill("Hyderabad");
    await page.getByRole("button", { name: "Search schools" }).click();
    await expect(page.getByText("Oakwood International School").first()).toBeVisible();
    await expect(page.getByText("Garden Valley High")).toHaveCount(0);

    // Inline school admission enquiry & tracker + certificate verification (negative -> positive)
    await page.getByRole("button", { name: "Enquire / Apply" }).first().click();
    await page.getByPlaceholder("Student / applicant name").fill("Ananya Reddy");
    await page.getByPlaceholder("Target class (e.g. Grade 1)").fill("Grade 3");
    await page.getByRole("button", { name: "Submit enquiry" }).click();
    await expect(page.getByText(/Enquiry submitted to Oakwood International School \(ref: PUB-OAK-HYD-ABC123\)/)).toBeVisible();
    await expect(page.getByText("My submitted enquiries")).toBeVisible();
    await expect(page.getByText("PUB-OAK-HYD-ABC123", { exact: true })).toBeVisible();

    await page.getByPlaceholder("Verify school certificate token…").fill("CERT-BAD");
    await page.getByRole("button", { name: "Verify certificate" }).click();
    await expect(page.getByText(/Certificate token not found/)).toBeVisible();

    await page.getByPlaceholder("Verify school certificate token…").fill("CERT-VALID-2026");
    await page.getByRole("button", { name: "Verify certificate" }).click();
    await expect(page.getByText(/Certificate verified for Ananya Reddy \(BONAFIDE\)/)).toBeVisible();

    // Standalone parent/guardian My Children, attendance, grades & school inbox
    await expect(page.getByText("My Children & School Inbox")).toBeVisible();
    await expect(page.getByText("PTM scheduled for Friday")).toBeVisible();
    await page.getByRole("button", { name: "View attendance & grades" }).click();
    await expect(page.getByText("2026-12-27")).toBeVisible();
    await expect(page.getByText("PRESENT", { exact: true })).toBeVisible();
    await expect(page.getByText("Mathematics Term 1")).toBeVisible();
    await expect(page.getByText("A+", { exact: true })).toBeVisible();
    await expect(page.getByText("Fee Invoices & Receipts")).toBeVisible();
    await expect(page.getByText("2026-27 Term 1")).toBeVisible();
    await expect(page.getByText("UPI-SCH-2026-401")).toBeVisible();
    await expect(page.getByText("PAID", { exact: true })).toBeVisible();

    await page.getByPlaceholder("Search designer name or style...").fill("Vastu");
    await page.getByRole("button", { name: "Search designers" }).click();
    await expect(page.getByText("Studio Vastu Interiors")).toBeVisible();
    await expect(page.getByText("Deccan Craft Living")).toHaveCount(0);
  });

  test("linked resident accesses embedded My Mana hub (Explore, Invitations, Addresses, Money & Services) alongside society workspace", async ({ page }) => {
    const state = createInitialOpenPlatformState();
    await attachOpenPlatformBackend(page, LINKED_RESIDENT_USER, state);

    await page.goto(PORTAL_URLS.resident);
    await expect(page.getByRole("heading", { name: /Welcome, Aarav Sharma/ })).toBeVisible();

    await page.getByRole("link", { name: "My Mana" }).click();
    await expect(page.getByRole("heading", { name: "My Mana" })).toBeVisible();
    await expect(page.getByText("Oakridge Residency").first()).toBeVisible();
    await expect(page.getByText("Mana Explore, External Invitations & Activity")).toBeVisible();

    // Embedded Money & Services shows quick deep links for linked residents
    await page.getByRole("button", { name: "Money & Services" }).click();
    await expect(page.getByRole("link", { name: /Open Expense Manager & Wealth/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Mana Pay / UPI" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Interiors Portal" })).toBeVisible();
    await expect(page.getByRole("link", { name: "School Portal" })).toBeVisible();
    await expect(page.getByText("Oakwood International School").first()).toBeVisible();
    await expect(page.getByText("Studio Vastu Interiors")).toBeVisible();

    // Resident can also accept an external circle invitation from another community
    await page.getByRole("button", { name: "Invitations" }).click();
    await expect(page.getByText("Miyapur Ladies Kitty Circle")).toBeVisible();
    await page.getByPlaceholder("Paste invite token").fill("VALID-KITTY-TOKEN");
    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(page.getByText(/Invitation accepted!/)).toBeVisible();
  });
});
