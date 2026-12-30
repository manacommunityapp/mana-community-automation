import { expect, test, type APIRequestContext } from "@playwright/test";

const EDUCATION_URL = (
  process.env.E2E_EDUCATION_URL || "https://education.dev.manacommunityhub.com"
).replace(/\/$/, "");
const LIVE_API_URL = (process.env.LIVE_API_URL || EDUCATION_URL).replace(/\/$/, "");
const USER_A_EMAIL = process.env.E2E_USER_A_EMAIL;
const USER_A_PASSWORD = process.env.E2E_USER_A_PASSWORD;
const RESIDENT_EMAIL = process.env.E2E_RESIDENT_EMAIL;
const RESIDENT_PASSWORD = process.env.E2E_RESIDENT_PASSWORD;

async function login(
  request: APIRequestContext,
  email: string,
  password: string,
): Promise<string> {
  const res = await request.post(`${LIVE_API_URL}/api/auth/login`, {
    data: { identifier: email, password },
  });
  if (!res.ok()) {
    throw new Error(`Live login failed for ${email}: HTTP ${res.status()}`);
  }
  const body = await res.json();
  const data = body?.data ?? body;
  const token = data?.token ?? data?.accessToken;
  if (!token) {
    throw new Error(`Login succeeded for ${email} but no JWT token was returned`);
  }
  return token;
}

test.describe("Education Portal Live Smoke (Read-Only) @education @live @smoke", () => {
  test("live Education SPA shell loads with zero script errors and valid version.json", async ({
    page,
    request,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const versionRes = await request.get(`${EDUCATION_URL}/version.json`);
    expect(versionRes.status(), "GET /version.json should return 200").toBe(200);
    const version = await versionRes.json();
    expect(version?.portal).toBe("education");

    const res = await page.goto(EDUCATION_URL, { waitUntil: "domcontentloaded" });
    expect(res?.status(), `GET ${EDUCATION_URL} should return 200`).toBe(200);
    await expect(page.locator("#root")).toBeAttached();
    await page.waitForTimeout(1000);
    expect(pageErrors, `Unexpected uncaught page errors: ${pageErrors.join("; ")}`).toEqual([]);
  });

  test("unauthenticated requests to Education APIs return 401/403", async ({ request }) => {
    const protectedEndpoints = [
      "/api/education/institutions",
      "/api/education/super-admin/overview",
      "/api/education/parents/me/dashboard",
      "/api/education/students/me/dashboard",
    ];

    for (const ep of protectedEndpoints) {
      const res = await request.get(`${LIVE_API_URL}${ep}`);
      expect(
        [401, 403],
        `GET ${ep} must deny unauthenticated caller, got HTTP ${res.status()}`,
      ).toContain(res.status());
    }
  });

  test("plain resident is denied Education super-admin overview and institution creation (403)", async ({
    request,
  }) => {
    test.skip(
      !RESIDENT_EMAIL || !RESIDENT_PASSWORD,
      "Set E2E_RESIDENT_EMAIL and E2E_RESIDENT_PASSWORD to verify live Education RBAC denials",
    );
    const token = await login(request, RESIDENT_EMAIL!, RESIDENT_PASSWORD!);
    const headers = { Authorization: `Bearer ${token}` };

    const overviewRes = await request.get(`${LIVE_API_URL}/api/education/super-admin/overview`, {
      headers,
    });
    expect(
      overviewRes.status(),
      `Resident must be denied super-admin overview, got HTTP ${overviewRes.status()}`,
    ).toBe(403);

    const createRes = await request.post(`${LIVE_API_URL}/api/education/institutions`, {
      headers,
      data: { name: "Unauthorized Smoke Check", code: "UNAUTH-CHK" },
    });
    expect(
      createRes.status(),
      `Resident must be denied institution creation, got HTTP ${createRes.status()}`,
    ).toBe(403);
  });

  test("authenticated QA user receives valid status from Education institutions endpoint", async ({
    request,
  }) => {
    test.skip(
      !USER_A_EMAIL || !USER_A_PASSWORD,
      "Set E2E_USER_A_EMAIL and E2E_USER_A_PASSWORD to probe authenticated Education endpoint",
    );
    const token = await login(request, USER_A_EMAIL!, USER_A_PASSWORD!);
    const res = await request.get(`${LIVE_API_URL}/api/education/institutions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(
      [200, 403],
      `GET /api/education/institutions returned unexpected HTTP ${res.status()}`,
    ).toContain(res.status());
  });
});
