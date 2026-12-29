import { expect, test, type APIRequestContext } from "@playwright/test";

const LIVE_API_URL = process.env.LIVE_API_URL?.replace(/\/$/, "");
const TOKEN_A = process.env.E2E_TOKEN_A;
const TOKEN_B = process.env.E2E_TOKEN_B;
const COMMUNITY_A_ID = process.env.E2E_COMMUNITY_A_ID;
const COMMUNITY_B_ID = process.env.E2E_COMMUNITY_B_ID;
const USER_A_EMAIL = process.env.E2E_USER_A_EMAIL;
const USER_A_PASSWORD = process.env.E2E_USER_A_PASSWORD;
const USER_B_EMAIL = process.env.E2E_USER_B_EMAIL;
const USER_B_PASSWORD = process.env.E2E_USER_B_PASSWORD;
const RESIDENT_TOKEN = process.env.E2E_RESIDENT_TOKEN;
const RESIDENT_EMAIL = process.env.E2E_RESIDENT_EMAIL;
const RESIDENT_PASSWORD = process.env.E2E_RESIDENT_PASSWORD;

async function resolveToken(
  request: APIRequestContext,
  preset?: string,
  email?: string,
  password?: string,
): Promise<string | undefined> {
  // Always prefer fresh login over static JWT secrets (dev access tokens expire after 15 minutes).
  if (LIVE_API_URL && email && password) {
    const res = await request.post(`${LIVE_API_URL}/api/auth/login`, {
      data: { identifier: email, password },
    });
    if (!res.ok()) {
      throw new Error(`Live login failed for ${email}: HTTP ${res.status()}`);
    }
    const body = await res.json();
    const data = body?.data ?? body;
    return data?.token ?? data?.accessToken;
  }
  return preset;
}

test.describe("Authenticated Live API RBAC & 2-Community Isolation @api @rbac @tenant @live @critical", () => {
  test.skip(!LIVE_API_URL, "Requires LIVE_API_URL pointing to an isolated test Spring Boot instance");

  test("unauthenticated requests to protected write and read endpoints return 401/403", async ({
    request,
  }) => {
    const protectedEndpoints: Array<["GET" | "POST", string]> = [
      ["GET", "/api/users/me"],
      ["GET", "/api/v1/notices"],
      ["POST", "/api/v1/notices"],
      ["GET", "/api/helpdesk"],
      ["GET", "/api/kyc/pending"],
      ["GET", "/api/v1/mana-pay/wallet"],
      ["GET", "/api/v1/cpos/properties/community/1"],
    ];

    for (const [method, ep] of protectedEndpoints) {
      const res =
        method === "GET"
          ? await request.get(`${LIVE_API_URL}${ep}`)
          : await request.post(`${LIVE_API_URL}${ep}`, { data: {} });
      expect([401, 403], `${method} ${ep} returned ${res.status()}`).toContain(res.status());
    }
  });

  test("Community A user cannot access Community B scoped endpoints by spoofing X-Community-Id or path ID", async ({
    request,
  }) => {
    test.skip(
      (!TOKEN_A && !(USER_A_EMAIL && USER_A_PASSWORD)) || !COMMUNITY_B_ID,
      "Set E2E_TOKEN_A (or E2E_USER_A_EMAIL/PASSWORD) and E2E_COMMUNITY_B_ID to run authenticated 2-community isolation",
    );
    const tokenA = await resolveToken(request, TOKEN_A, USER_A_EMAIL, USER_A_PASSWORD);
    expect(tokenA).toBeTruthy();

    const crossTenantCalls = [
      `/api/v1/cpos/properties/community/${COMMUNITY_B_ID}`,
      `/api/v1/cpos/occupancy/community/${COMMUNITY_B_ID}/summary`,
      `/api/communities/${COMMUNITY_B_ID}/members`,
    ];

    for (const ep of crossTenantCalls) {
      const res = await request.get(`${LIVE_API_URL}${ep}`, {
        headers: {
          Authorization: `Bearer ${tokenA}`,
          "X-Community-Id": String(COMMUNITY_B_ID),
          "X-Society-Id": String(COMMUNITY_B_ID),
        },
      });
      expect(
        [403, 404],
        `Community A token must be blocked from ${ep}, got HTTP ${res.status()}`,
      ).toContain(res.status());
    }
  });

  test("Community A and Community B residents see disjoint private community feeds", async ({
    request,
  }) => {
    test.skip(
      (!TOKEN_A && !(USER_A_EMAIL && USER_A_PASSWORD)) ||
        (!TOKEN_B && !(USER_B_EMAIL && USER_B_PASSWORD)) ||
        !COMMUNITY_A_ID ||
        !COMMUNITY_B_ID,
      "Set tokens/credentials and IDs for both Community A and Community B",
    );
    const tokenA = await resolveToken(request, TOKEN_A, USER_A_EMAIL, USER_A_PASSWORD);
    const tokenB = await resolveToken(request, TOKEN_B, USER_B_EMAIL, USER_B_PASSWORD);

    const [resA, resB] = await Promise.all([
      request.get(`${LIVE_API_URL}/api/v1/notices`, {
        headers: { Authorization: `Bearer ${tokenA}`, "X-Community-Id": String(COMMUNITY_A_ID) },
      }),
      request.get(`${LIVE_API_URL}/api/v1/notices`, {
        headers: { Authorization: `Bearer ${tokenB}`, "X-Community-Id": String(COMMUNITY_B_ID) },
      }),
    ]);

    expect(resA.status()).toBe(200);
    expect(resB.status()).toBe(200);

    const bodyA = await resA.json();
    const bodyB = await resB.json();
    const listA: Array<{ id?: number | string }> = Array.isArray(bodyA) ? bodyA : bodyA?.content ?? bodyA?.data ?? [];
    const listB: Array<{ id?: number | string }> = Array.isArray(bodyB) ? bodyB : bodyB?.content ?? bodyB?.data ?? [];

    const idsA = new Set(listA.map((x) => x.id).filter((id) => id != null));
    const overlap = listB.filter((x) => x.id != null && idsA.has(x.id));
    expect(overlap, `Unexpected shared private notice IDs between A and B: ${JSON.stringify(overlap)}`).toEqual([]);
  });

  test("Resident token is denied admin-only API operations (403)", async ({ request }) => {
    test.skip(
      !RESIDENT_TOKEN && !(RESIDENT_EMAIL && RESIDENT_PASSWORD),
      "Set E2E_RESIDENT_TOKEN or E2E_RESIDENT_EMAIL/E2E_RESIDENT_PASSWORD to verify live resident RBAC denials",
    );
    const residentToken = await resolveToken(request, RESIDENT_TOKEN, RESIDENT_EMAIL, RESIDENT_PASSWORD);
    expect(residentToken).toBeTruthy();

    const adminOnlyEndpoints: Array<["GET" | "POST", string, Record<string, unknown>?]> = [
      ["GET", "/api/kyc/pending"],
      ["POST", "/api/v1/notices", { title: "Unauthorized test", body: "RBAC check" }],
      ["POST", "/api/accounting/tax-rules", { name: "Unauthorized tax", rate: 5 }],
    ];

    for (const [method, ep, payload] of adminOnlyEndpoints) {
      const headers = { Authorization: `Bearer ${residentToken}` };
      const res =
        method === "GET"
          ? await request.get(`${LIVE_API_URL}${ep}`, { headers })
          : await request.post(`${LIVE_API_URL}${ep}`, { headers, data: payload ?? {} });
      expect(res.status(), `${method} ${ep} must deny resident, got ${res.status()}`).toBe(403);
    }
  });
});
