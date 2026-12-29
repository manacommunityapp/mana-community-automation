import { expect, test } from "@playwright/test";

const LIVE_API_URL = process.env.LIVE_API_URL;

/**
 * Unmocked Live Backend API Contract Smoke Suite.
 * Skips when LIVE_API_URL is unset so local mock runs stay green.
 * Example: LIVE_API_URL=http://127.0.0.1:8080 pnpm run test:contracts
 */
test.describe("Live Backend API Contract Smoke (Unmocked)", () => {
  test.skip(!LIVE_API_URL, "Requires LIVE_API_URL pointing to a running Spring Boot backend");

  test("GET /actuator/health returns UP", async ({ request }) => {
    const res = await request.get(`${LIVE_API_URL}/actuator/health`);
    expect(res.status()).toBe(200);
    const contentType = res.headers()["content-type"] || "";
    test.skip(
      contentType.includes("text/html"),
      "Target is a standalone portal proxy that does not expose /actuator/health; backend health is verified via /api/* checks.",
    );
    const body = await res.json();
    expect(body.status).toBe("UP");
  });

  test("GET /api/auth/public-key returns RSA-OAEP-256 publicKey contract", async ({ request }) => {
    const res = await request.get(`${LIVE_API_URL}/api/auth/public-key`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("publicKey");
    expect(body).toHaveProperty("algorithm");
  });

  test("Protected procurement endpoint enforces 401 when unauthenticated", async ({ request }) => {
    const res = await request.get(`${LIVE_API_URL}/api/procurement-hub/supplier/me`);
    expect(res.status()).toBe(401);
  });

  test("Protected ported ecosystem endpoints enforce authentication (no 404/5xx)", async ({ request }) => {
    const endpoints = [
      "/api/jewellery/vendors/nearby",
      "/api/food/meal-plans",
      "/api/v1/kitty-circles/my",
      "/api/v1/mana-pay/wallet",
      "/api/v1/cpos/properties/community/1",
      "/api/v1/iot/meters",
      "/api/accounting/tax-rules",
      "/api/parking/anpr/summary",
      "/api/cpn/feed",
      "/api/v1/me/profile",
      "/api/v1/me/memberships",
      "/api/v1/me/activity",
      "/api/v1/me/addresses",
      "/api/v1/social/invitations",
    ];
    for (const ep of endpoints) {
      const res = await request.get(`${LIVE_API_URL}${ep}`);
      expect([401, 403], `Unexpected status ${res.status()} for ${ep}`).toContain(res.status());
    }
  });

  test("Public Open User Platform endpoints respond without authentication", async ({ request }) => {
    const publicJson = [
      "/api/public/v1/explore",
      "/api/public/v1/explore/categories",
      "/api/education/public/institutions",
    ];
    for (const ep of publicJson) {
      const res = await request.get(`${LIVE_API_URL}${ep}`);
      expect(res.status(), `Expected 200 for ${ep}`).toBe(200);
    }
    const sitemap = await request.get(`${LIVE_API_URL}/api/public/v1/explore/sitemap.xml`);
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
  });
});
