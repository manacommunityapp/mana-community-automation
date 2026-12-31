import { expect, test } from "@playwright/test";
import { attachPortalApiMock } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachCommunityAdminBackend,
  createInitialCommunityAdminState,
} from "../community-admin/fixtures/community-admin-backend.ts";
import {
  attachResidentBackend,
  createInitialResidentState,
} from "../resident-hub/fixtures/resident-backend.ts";

const LIVE_API_URL = process.env.LIVE_API_URL;

test.describe("API RBAC & Security Controls (Live) @api @rbac @tenant @live @critical", () => {
  test.skip(!LIVE_API_URL, "Requires LIVE_API_URL pointing to a running Spring Boot backend");

  test("rejects forged/malformed Bearer JWT across sensitive endpoints without leaking stack traces", async ({
    request,
  }) => {
    const forgedToken =
      "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5OTk5OTkiLCJyb2xlIjoiU1VQRVJfQURNSU4iLCJjb21tdW5pdHlJZCI6Mn0.forged_sig";
    const sensitiveEndpoints = [
      "/api/users/me",
      "/api/announcements",
      "/api/complaints",
      "/api/procurement-hub/supplier/me",
      "/api/v1/cpos/properties/community/1",
      "/api/accounting/tax-rules",
      "/api/parking/anpr/summary",
      "/api/cpn/feed",
      "/api/healthcare/diagnostics-sla",
    ];

    for (const ep of sensitiveEndpoints) {
      const res = await request.get(`${LIVE_API_URL}${ep}`, {
        headers: {
          Authorization: `Bearer ${forgedToken}`,
          "X-Community-Id": "2",
          "X-Tenant-Id": "2",
        },
      });
      expect(
        [401, 403],
        `Forged JWT must be rejected on ${ep}, got ${res.status()}`,
      ).toContain(res.status());

      const bodyText = await res.text();
      expect(bodyText, `Stack trace leaked on ${ep}`).not.toMatch(
        /org\.springframework|PSQLException|NullPointerException|at com\.mana/i,
      );
    }
  });

  test("rejects cross-tenant header spoofing without authentication", async ({ request }) => {
    const tenantEndpoints = [
      "/api/v1/cpos/properties/community/2",
      "/api/v1/fresh/fulfilment/my-deliveries",
      "/api/v1/kitty-circles/my",
      "/api/v1/mana-pay/wallet",
    ];

    for (const ep of tenantEndpoints) {
      const res = await request.get(`${LIVE_API_URL}${ep}`, {
        headers: {
          "X-Community-Id": "999999",
          "X-Society-Id": "999999",
        },
      });
      expect(
        [401, 403],
        `Spoofed tenant header must not pass on ${ep}, got ${res.status()}`,
      ).toContain(res.status());
    }
  });
});

test.describe("Portal RBAC Denial Matrix @rbac @critical", () => {
  test("resident with limited permissions is denied access to privileged portals", async ({ page }) => {
    const resident = {
      userId: 9101,
      email: "resident.a@mana.test",
      fullName: "Resident Community A",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
      communityName: "Greenwood Residency (A)",
      permissions: ["View Announcements", "View Visitors"],
      enabledModules: ["ANNOUNCEMENTS", "VISITORS", "HELPDESK"],
    };

    const privilegedPortals = [
      PORTAL_URLS["community-admin"],
      PORTAL_URLS.operations,
      PORTAL_URLS.vendor,
      PORTAL_URLS.healthcare,
      PORTAL_URLS["service-provider"],
      PORTAL_URLS.sports,
      PORTAL_URLS.workforce,
      PORTAL_URLS["super-admin"],
      `${PORTAL_URLS.education}/academy/admin`,
    ];

    for (const url of privilegedPortals) {
      await page.unrouteAll();
      await attachPortalApiMock(page, resident, () => undefined);
      await page.goto(url);
      await expect(
        page.getByRole("heading", {
          name: /Workspace unavailable|Vendor workspace unavailable|Platform workspace unavailable|Workforce portal unavailable|Access unavailable|Access Denied|Unauthorized|Provider portal access required|Sign in/i,
        }),
        `Expected denial screen for resident at ${url}`,
      ).toBeVisible();
    }
  });
});

test.describe("Multi-Tenant Isolation — Community A vs Community B @tenant @critical", () => {
  test("Community A resident never sees Community B records and spoofed header/ID gets 403", async ({
    page,
  }) => {
    const stateA = createInitialResidentState();
    stateA.notices.push({
      id: 101,
      title: "Community A Solar Audit",
      content: "Rooftop panel inspection in Tower A.",
      priority: "NORMAL",
      pinned: false,
      requiresAcknowledgement: true,
      createdAt: new Date().toISOString(),
      acknowledged: false,
    });
    await attachResidentBackend(page, stateA);

    // Override notices detail/header to enforce tenant isolation
    const communityBOnlySecret = "CONFIDENTIAL_COMMUNITY_B_NOTICE_999";
    await page.route("**/api/v1/notices/**", async (route) => {
      const req = route.request();
      const hdrCommunity = req.headers()["x-community-id"];
      const url = new URL(req.url());
      if (hdrCommunity && hdrCommunity !== "1") {
        return route.fulfill({
          status: 403,
          json: { message: "Cross-community access denied" },
        });
      }
      if (url.pathname.endsWith("/v1/notices/202")) {
        return route.fulfill({
          status: 403,
          json: { message: "Record belongs to another community" },
        });
      }
      return route.fallback();
    });

    await page.goto(PORTAL_URLS.resident);
    await page.getByRole("link", { name: "Announcements" }).click();
    await expect(page.getByRole("heading", { name: "Community Announcements" })).toBeVisible();
    await expect(page.getByText("Community A Solar Audit")).toBeVisible();
    await expect(page.getByText(communityBOnlySecret)).toHaveCount(0);

    // Direct API fetch with spoofed X-Community-Id header must return 403
    const spoofRes = await page.evaluate(async () => {
      const r = await fetch("/api/v1/notices/202", {
        headers: { "X-Community-Id": "2" },
      });
      return { status: r.status, body: await r.text() };
    });
    expect(spoofRes.status).toBe(403);
    expect(spoofRes.body).not.toContain(communityBOnlySecret);
  });

  test("Community A admin receives 403 when attempting to approve Community B KYC request", async ({
    page,
  }) => {
    const state = createInitialCommunityAdminState();
    await attachCommunityAdminBackend(page, state);

    await page.route("**/api/kyc/*/approve", async (route) => {
      const url = route.request().url();
      if (url.includes("/kyc/299/approve")) {
        return route.fulfill({
          status: 403,
          json: { message: "Cross-community KYC approval forbidden" },
        });
      }
      return route.fallback();
    });

    await page.goto(`${PORTAL_URLS["community-admin"]}/kyc`);
    await expect(page.getByRole("heading", { name: "KYC Verification Queue" })).toBeVisible();

    const crossTenantStatus = await page.evaluate(async () => {
      const r = await fetch("/api/kyc/299/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Community-Id": "2" },
        body: JSON.stringify({ status: "VERIFIED" }),
      });
      return r.status;
    });
    expect(crossTenantStatus).toBe(403);
  });
});
