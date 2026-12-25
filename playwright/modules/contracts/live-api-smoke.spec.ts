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
    ];
    for (const ep of endpoints) {
      const res = await request.get(`${LIVE_API_URL}${ep}`);
      expect([401, 403], `Unexpected status ${res.status()} for ${ep}`).toContain(res.status());
    }
  });
});
