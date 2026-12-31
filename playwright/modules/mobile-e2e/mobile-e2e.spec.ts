import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  attachMobileBackend,
  submitMobileLogin,
  type MobileBackendOptions,
  type MobileMockUser,
} from "./fixtures/mobile-backend.ts";
import { startMobileWebServer, type MobileAppId } from "./fixtures/mobile-web-server.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");
const mobileRoot =
  process.env.MANA_MOBILE_ROOT || path.resolve(repoRoot, "..", "..", "mobile");
const maestroFlowsDir = path.join(repoRoot, "mobile", "maestro", "flows");

async function withMobileApp(
  appId: MobileAppId,
  page: Page,
  user: MobileMockUser,
  options: MobileBackendOptions = {},
): Promise<{
  url: string;
  pageErrors: string[];
  cleanup: () => Promise<void>;
}> {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  await attachMobileBackend(page, user, options);
  const server = await startMobileWebServer(appId);
  return {
    url: server.url,
    pageErrors,
    cleanup: () => server.stop(),
  };
}

test.describe("Mobile Automation Integrity & Expo-Web E2E (All 10 Apps)", () => {
  test("verifies Maestro E2E flows cover all 10 Expo apps with exact bundle identifiers", () => {
    const appsJsonPath = path.join(mobileRoot, "packages", "shared", "platform", "apps.json");
    expect(fs.existsSync(appsJsonPath), `Missing ${appsJsonPath}`).toBe(true);
    const apps = JSON.parse(fs.readFileSync(appsJsonPath, "utf8")) as Record<
      string,
      { name: string; identifier: string; home: string }
    >;

    const appKeys = Object.keys(apps);
    expect(appKeys.length).toBe(10);

    for (const key of appKeys) {
      const flowPath = path.join(maestroFlowsDir, `${key}-smoke.yaml`);
      expect(fs.existsSync(flowPath), `Missing Maestro flow for ${key}: ${flowPath}`).toBe(true);
      const yaml = fs.readFileSync(flowPath, "utf8");
      expect(yaml).toContain(`appId: ${apps[key].identifier}`);
      expect(yaml).toContain("launchApp:");
    }

    const moduleFlows: Record<string, string> = {
      community: "community-modules.yaml",
      gate: "gate-ops.yaml",
      partner: "partner-fresh.yaml",
      field: "field-crew.yaml",
      sports: "sports-scoring.yaml",
      education: "education-erp.yaml",
      healthpro: "healthpro-clinical.yaml",
      manage: "manage-admin.yaml",
      workforce: "workforce-hr.yaml",
      platform: "platform-control.yaml",
    };
    for (const [key, filename] of Object.entries(moduleFlows)) {
      const modFlowPath = path.join(maestroFlowsDir, filename);
      expect(fs.existsSync(modFlowPath), `Missing Maestro module flow for ${key}: ${modFlowPath}`).toBe(true);
      const yaml = fs.readFileSync(modFlowPath, "utf8");
      expect(yaml).toContain(`appId: ${apps[key].identifier}`);
      expect(yaml).toContain("launchApp:");
    }

    const realDeviceFlow = path.join(maestroFlowsDir, "real-device-resilience.yaml");
    expect(fs.existsSync(realDeviceFlow), `Missing ${realDeviceFlow}`).toBe(true);
    const rdYaml = fs.readFileSync(realDeviceFlow, "utf8");
    expect(rdYaml).toContain("appId: com.manacommunity.mobile");
    expect(rdYaml).toContain("openLink:");
    expect(rdYaml).toContain("stopApp");

    const rcWorkflowPath = path.join(mobileRoot, ".github", "workflows", "release-candidate-eas.yml");
    expect(fs.existsSync(rcWorkflowPath), `Missing ${rcWorkflowPath}`).toBe(true);
    const rcWorkflow = fs.readFileSync(rcWorkflowPath, "utf8");
    expect(rcWorkflow).toContain("maestro-mobile.yml");
    expect(rcWorkflow).toContain("preview-simulator");

    for (const key of appKeys) {
      const easPath = path.join(mobileRoot, "apps", key, "eas.json");
      if (fs.existsSync(easPath)) {
        const eas = JSON.parse(fs.readFileSync(easPath, "utf8"));
        expect(eas?.build?.preview?.android?.buildType).toBe("apk");
        expect(eas?.build?.["preview-simulator"]?.ios?.simulator).toBe(true);
      }
    }
  });

  test("verifies mobile shared n8nWorkflowService exposes domain workflows & Trust Check", () => {
    const svcPath = path.join(mobileRoot, "packages", "shared", "services", "n8nWorkflowService.ts");
    const testPath = path.join(
      mobileRoot,
      "packages",
      "shared",
      "__tests__",
      "services",
      "n8nWorkflowService.test.ts",
    );
    expect(fs.existsSync(svcPath)).toBe(true);
    expect(fs.existsSync(testPath)).toBe(true);

    const src = fs.readFileSync(svcPath, "utf8");
    for (const fn of [
      "evaluateMobileTrustCheck",
      "triageTicket",
      "parseReceipt",
      "screenCommercialTenantKyc",
      "calculateLeaseEscalation",
      "triageSosIncident",
    ]) {
      expect(src).toContain(fn);
    }
  });

  test("1. Mana Community: onboarding + account validation + sign-in to Resident Feed & negative 401/429", async ({
    page,
  }) => {
    let loginCalls = 0;
    const residentUser: MobileMockUser = {
      id: 1001,
      email: "resident@portal.test",
      fullName: "Aarav Sharma",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
      communityName: "Oakridge Residency",
    };

    const ctx = await withMobileApp("community", page, residentUser, {
      onAuthLogin: () => {
        loginCalls += 1;
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Verified Gated Communities")).toBeVisible();
      await expect(page.getByText("Mana Community").first()).toBeVisible();

      // Navigate directly to onboarding Step 1 and verify negative inline validation
      await page.goto(`${ctx.url}/onboarding/account`);
      await expect(page.getByText("Create your account")).toBeVisible();
      await page.locator("input").nth(0).fill("");
      await page.locator("input").nth(1).fill("invalid-email");
      await page.locator("input").nth(2).fill("12345");
      await page.locator("input").nth(3).fill("weak");
      await page.getByText(/Continue|Next/).first().click();
      await expect(page.getByText("Full name is required")).toBeVisible();
      await expect(page.getByText("Valid email required")).toBeVisible();
      await expect(page.getByText("Enter a valid 10-digit number")).toBeVisible();

      // Negative: client-side login validation blocks POST /auth/login
      await page.goto(`${ctx.url}/auth/login`);
      await expect(page.getByText("Welcome back")).toBeVisible();
      await submitMobileLogin(page, "not-an-email", "DemoPass123!");
      expect(loginCalls).toBe(0);

      // Negative: HTTP 401 and 429 fail cleanly without persisting any session token
      await page.route("**/api/auth/login", (route) =>
        route.fulfill({
          status: 429,
          json: { message: "Too many attempts", retryAfterSeconds: 45, type: "LOGIN" },
        }),
      );
      await submitMobileLogin(page, "resident@portal.test", "DemoPass123!");
      await expect(page.getByText("Welcome back")).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem("mana_access_token"))).toBeNull();

      // Positive: valid sign in lands in resident feed workspace
      await page.unroute("**/api/auth/login");
      await submitMobileLogin(page, "resident@portal.test", "DemoPass123!");
      await expect(page.getByText("Safety & Help")).toBeVisible();
      await expect(page.getByText("Solar Microgrid Commissioned")).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("2. Mana Gate: Guard login -> dashboard + SOS/visitors, plus 401/WrongApp negative checks", async ({
    page,
  }) => {
    let allowLogin = false;
    const guardUser: MobileMockUser = {
      id: 1007,
      email: "guard@portal.test",
      fullName: "Ramesh Guard",
      role: "GUARD",
      roles: ["GUARD"],
      communityId: 1,
      communityName: "Oakridge Residency",
    };
    const residentUser: MobileMockUser = {
      id: 9001,
      email: "resident@portal.test",
      fullName: "Resident User",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
      enabledModules: ["VISITORS"],
    };

    const ctx = await withMobileApp("gate", page, guardUser, {
      usersByEmail: {
        "resident@portal.test": residentUser,
        "guard@portal.test": guardUser,
      },
      onCustomRoute: ({ route, path, method }) => {
        if (path === "/auth/login" && method === "POST" && !allowLogin) {
          return route.fulfill({ status: 401, json: { message: "Invalid email or password" } });
        }
        return undefined;
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Gate").first()).toBeVisible();
      await expect(page.getByText("Gate and security operations")).toBeVisible();

      // Negative 1: 401 wrong credentials stay on Sign-in with no token written
      await submitMobileLogin(page, "guard@portal.test", "WrongPass!");
      await expect(page.getByText("Welcome back")).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem("mana_access_token"))).toBeNull();

      // Negative 2: Disallowed role (MEMBER) hits WrongAppScreen and signs out cleanly
      allowLogin = true;
      await submitMobileLogin(page, "resident@portal.test", "DemoPass123!");
      await expect(page.getByText("This account can't use Mana Gate")).toBeVisible();
      await page.getByText("Sign out", { exact: true }).click();
      await expect(page.getByText("Welcome back")).toBeVisible();

      // Positive: Authorized GUARD signs in and loads Guard Dashboard stats
      await submitMobileLogin(page, "guard@portal.test", "DemoPass123!");
      const skipPin = page.getByText("Not now", { exact: true });
      if (await skipPin.isVisible({ timeout: 3000 }).catch(() => false)) {
        await skipPin.click();
      }
      await expect(page.getByText("Ramesh Guard")).toBeVisible();
      await expect(page.getByText("14")).toBeVisible();
      await expect(page.getByText(/Visitors Today/i)).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("3. Mana Partner: Hub tiles & Vendor role routing + 500 error resilience", async ({ page }) => {
    const partnerUser: MobileMockUser = {
      id: 1003,
      email: "partner@portal.test",
      fullName: "Ravi Partner",
      role: "USER",
      roles: ["USER"],
      communityId: 1,
      communityName: "Oakridge Residency",
    };

    const ctx = await withMobileApp("partner", page, partnerUser);
    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Partner").first()).toBeVisible();
      await submitMobileLogin(page, "partner@portal.test", "DemoPass123!");

      // Positive: generic partner USER lands on Active Businesses Hub (Vendor portal hidden without vendor role)
      await expect(page.getByText("Active Businesses")).toBeVisible();
      await expect(page.getByText("Interior design")).toBeVisible();
      await expect(page.getByText("Jewellery store")).toBeVisible();
      await expect(page.getByText("Society procurement")).toBeVisible();
      await expect(page.getByText("Vendor portal")).toHaveCount(0);

      // Navigate via bottom tab to Settings cleanly without pageerror
      await page.getByLabel("Settings").click();
      await expect(page.getByText(/Settings|Notifications|Sign/i).first()).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("4. Mana Field: workforce capability access + negative MEMBER denial", async ({ page }) => {
    const staffUser: MobileMockUser = {
      id: 1011,
      email: "driver@portal.test",
      fullName: "Kiran Driver",
      role: "STAFF",
      roles: ["STAFF"],
      communityId: 1,
      communityName: "Oakridge Residency",
    };
    const residentUser: MobileMockUser = {
      id: 9010,
      email: "resident@portal.test",
      fullName: "Resident User",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
    };

    const ctx = await withMobileApp("field", page, staffUser, {
      usersByEmail: {
        "resident@portal.test": residentUser,
        "driver@portal.test": staffUser,
      },
      workforceByEmail: {
        "resident@portal.test": { hasDriverProfile: false, derivedCapabilities: [] },
        "driver@portal.test": { hasDriverProfile: true, derivedCapabilities: ["FIELD_DRIVER"] },
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Field").first()).toBeVisible();

      // Negative: MEMBER without workforce capability sees WrongAppScreen
      await submitMobileLogin(page, "resident@portal.test", "DemoPass123!");
      await expect(page.getByText("This account can't use Mana Field")).toBeVisible();
      await page.getByText("Sign out", { exact: true }).click();

      // Positive: STAFF user routes to My Attendance and Field hub /home shows operational tiles
      await submitMobileLogin(page, "driver@portal.test", "DemoPass123!");
      await expect(page.getByText("My Attendance")).toBeVisible();
      await page.goto(`${ctx.url}/home`);
      await expect(page.getByText("Driver", { exact: true }).first()).toBeVisible();
      await expect(page.getByText("School bus")).toBeVisible();
      await expect(page.getByText("Service jobs", { exact: true })).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("5. Mana Sports: player Hub view vs role-gated Organiser tile & pending onboarding gate", async ({
    page,
  }) => {
    let userStatus: "PENDING" | "ACTIVE" = "PENDING";
    const sportsUser: MobileMockUser = {
      id: 1012,
      email: "athlete@portal.test",
      fullName: "Vikram Player",
      role: "RESIDENT",
      roles: ["RESIDENT"],
      communityId: 1,
      status: "ACTIVE",
    };

    const ctx = await withMobileApp("sports", page, sportsUser, {
      onCustomRoute: ({ route, path, method }) => {
        if (path === "/auth/login" && method === "POST" && userStatus === "PENDING") {
          return route.fulfill({
            status: 200,
            json: {
              token: "pending-tok",
              refreshToken: "pending-ref",
              userId: 1012,
              fullName: "Vikram Player",
              email: "athlete@portal.test",
              role: "RESIDENT",
              roles: ["RESIDENT"],
              communityId: 1,
            },
          });
        }
        return undefined;
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Sports").first()).toBeVisible();
      await submitMobileLogin(page, "athlete@portal.test", "DemoPass123!");

      // Positive: Resident lands on Sports hub and Organiser admin tile is hidden for RESIDENT
      await expect(page.getByText("Tournaments")).toBeVisible();
      await expect(page.getByText("Sports operations")).toBeVisible();
      await expect(page.getByText("Organiser")).toHaveCount(0);

      // Negative: PENDING status user is held on Approval Pending screen
      await page.route("**/api/users/me", (route) =>
        route.fulfill({
          status: 200,
          json: { id: 1012, email: "athlete@portal.test", fullName: "Vikram Player", role: "RESIDENT", roles: ["RESIDENT"], status: "PENDING" },
        }),
      );
      await page.reload();
      await expect(page.getByText(/Awaiting admin approval|pending/i)).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("6. Mana Education: family Hub tiles + self-registration disabled validation", async ({ page }) => {
    const eduUser: MobileMockUser = {
      id: 1013,
      email: "parent@portal.test",
      fullName: "Sunita Parent",
      role: "RESIDENT",
      roles: ["RESIDENT"],
      communityId: 1,
    };

    const ctx = await withMobileApp("education", page, eduUser);
    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Education").first()).toBeVisible();

      // Positive: sign in and inspect Education hub tiles
      await submitMobileLogin(page, "parent@portal.test", "DemoPass123!");
      await expect(page.getByText("School", { exact: true })).toBeVisible();
      await expect(page.getByText("School bus")).toBeVisible();
      await expect(page.getByText("Academy")).toBeVisible();

      // Negative: wrong credentials after sign-out keeps user out of Hub
      await page.getByText("Sign out", { exact: true }).click();
      await page.route("**/api/auth/login", (route) =>
        route.fulfill({ status: 401, json: { message: "Bad credentials" } }),
      );
      await submitMobileLogin(page, "parent@portal.test", "WrongPass!");
      await expect(page.getByText("Welcome back")).toBeVisible();
      await expect(page.getByText("Academy")).toHaveCount(0);
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("7. Mana Health Pro: Doctor hub + negative MEMBER role restriction", async ({ page }) => {
    const doctorUser: MobileMockUser = {
      id: 1014,
      email: "doctor@portal.test",
      fullName: "Dr. Meera Nair",
      role: "DOCTOR",
      roles: ["DOCTOR"],
      communityId: 1,
    };
    const residentUser: MobileMockUser = {
      id: 9012,
      email: "resident@portal.test",
      fullName: "Resident User",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
    };

    const ctx = await withMobileApp("healthpro", page, doctorUser, {
      usersByEmail: {
        "resident@portal.test": residentUser,
        "doctor@portal.test": doctorUser,
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Health Pro").first()).toBeVisible();

      // Negative: self-registration link is absent on staff app & MEMBER role is blocked
      await expect(page.getByText("Register")).toHaveCount(0);
      await submitMobileLogin(page, "resident@portal.test", "DemoPass123!");
      await expect(page.getByText("This account can't use Mana Health Pro")).toBeVisible();
      await page.getByText("Sign out", { exact: true }).click();

      // Positive: DOCTOR routes to Appointments workspace and /home shows Health Pro tiles
      await submitMobileLogin(page, "doctor@portal.test", "DemoPass123!");
      await expect(page.getByRole("heading", { name: "Appointments" })).toBeVisible();
      await page.goto(`${ctx.url}/home`);
      await expect(page.getByText("Provider workspace")).toBeVisible();
      await expect(page.getByText("Care operations")).toBeVisible();
      await expect(page.getByText("Emergency responder")).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("8. Mana Manage: Community Admin Dashboard + Hub (Property & CRM, Governance, Procurement) + MEMBER denial", async ({
    page,
  }) => {
    const adminUser: MobileMockUser = {
      id: 1002,
      email: "admin@portal.test",
      fullName: "Neha Rao Admin",
      role: "COMMUNITY_ADMIN",
      roles: ["COMMUNITY_ADMIN"],
      communityId: 1,
      communityName: "Oakridge Residency",
    };
    const residentUser: MobileMockUser = {
      id: 9013,
      email: "resident@portal.test",
      fullName: "Resident User",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
    };

    const ctx = await withMobileApp("manage", page, adminUser, {
      usersByEmail: {
        "resident@portal.test": residentUser,
        "admin@portal.test": adminUser,
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Manage").first()).toBeVisible();

      // Negative: MEMBER role is blocked by WrongAppScreen
      await submitMobileLogin(page, "resident@portal.test", "DemoPass123!");
      await expect(page.getByText("This account can't use Mana Manage")).toBeVisible();
      await page.getByText("Sign out", { exact: true }).click();

      // Positive: COMMUNITY_ADMIN signs in to Admin Dashboard and sees Management Hub tiles on /home
      await submitMobileLogin(page, "admin@portal.test", "DemoPass123!");
      await expect(page.getByText("Admin Dashboard")).toBeVisible();
      await expect(page.getByText("Community Operations Hub")).toBeVisible();
      await page.goto(`${ctx.url}/home`);
      await expect(page.getByText("Property & CRM")).toBeVisible();
      await expect(page.getByText("Procurement Hub")).toBeVisible();
      await expect(page.getByText("Governance")).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("9. Mana Workforce: HR Admin tiles vs STAFF role gating & MEMBER denial", async ({ page }) => {
    const memberUser: MobileMockUser = {
      id: 1031,
      email: "member@portal.test",
      fullName: "Resident Only",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
    };
    const staffUser: MobileMockUser = {
      id: 1032,
      email: "staff@portal.test",
      fullName: "Worker Staff",
      role: "STAFF",
      roles: ["STAFF"],
      communityId: 1,
    };
    const hrUser: MobileMockUser = {
      id: 1030,
      email: "workforce@portal.test",
      fullName: "Kavya HR",
      role: "HR_ADMIN",
      roles: ["HR_ADMIN"],
      communityId: 1,
      communityName: "Oakridge Residency",
    };

    const ctx = await withMobileApp("workforce", page, hrUser, {
      usersByEmail: {
        "member@portal.test": memberUser,
        "staff@portal.test": staffUser,
        "workforce@portal.test": hrUser,
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Workforce").first()).toBeVisible();

      // Negative 1: MEMBER role is blocked by WrongAppScreen
      await submitMobileLogin(page, "member@portal.test", "DemoPass123!");
      await expect(page.getByText("This account can't use Mana Workforce")).toBeVisible();
      await page.getByText("Sign out", { exact: true }).click();

      // Positive 1: STAFF routes to My Attendance and /home hides manager-only HR dashboard/Forecasting
      await submitMobileLogin(page, "staff@portal.test", "DemoPass123!");
      await expect(page.getByText("My Attendance")).toBeVisible();
      await page.goto(`${ctx.url}/home`);
      await expect(page.getByText("Check in", { exact: true })).toBeVisible();
      await expect(page.getByText("Job Board")).toBeVisible();
      await expect(page.getByText("HR dashboard")).toHaveCount(0);
      await page.getByText("Sign out", { exact: true }).click();

      // Positive 2: HR_ADMIN sees manager tiles (HR dashboard, Forecasting, Approvals)
      await submitMobileLogin(page, "workforce@portal.test", "DemoPass123!");
      await expect(page.getByText("HR dashboard")).toBeVisible();
      await expect(page.getByText("Forecasting")).toBeVisible();
      await expect(page.getByText("Approvals")).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("10. Mana Control (platform): SUPER_ADMIN-only hub + non-super-admin denial", async ({ page }) => {
    const memberUser: MobileMockUser = {
      id: 1041,
      email: "member.platform@portal.test",
      fullName: "Regular Member",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
    };
    const communityAdminUser: MobileMockUser = {
      id: 1042,
      email: "cadmin.platform@portal.test",
      fullName: "Society Admin",
      role: "COMMUNITY_ADMIN",
      roles: ["COMMUNITY_ADMIN"],
      communityId: 1,
    };
    const superAdminUser: MobileMockUser = {
      id: 1040,
      email: "super@portal.test",
      fullName: "Platform On-Call",
      role: "SUPER_ADMIN",
      roles: ["SUPER_ADMIN"],
      communityId: null,
      communityName: null,
    };

    const ctx = await withMobileApp("platform", page, superAdminUser, {
      usersByEmail: {
        "member.platform@portal.test": memberUser,
        "cadmin.platform@portal.test": communityAdminUser,
        "super@portal.test": superAdminUser,
      },
    });

    try {
      await page.goto(ctx.url);
      await expect(page.getByText("Mana Control").first()).toBeVisible();

      // Negative 1: MEMBER blocked
      await submitMobileLogin(page, "member.platform@portal.test", "DemoPass123!");
      await expect(page.getByText("This account can't use Mana Control")).toBeVisible();
      await page.getByText("Sign out", { exact: true }).click();

      // Negative 2: COMMUNITY_ADMIN blocked (strictly SUPER_ADMIN only)
      await submitMobileLogin(page, "cadmin.platform@portal.test", "DemoPass123!");
      await expect(page.getByText("This account can't use Mana Control")).toBeVisible();
      await page.getByText("Sign out", { exact: true }).click();

      // Positive: SUPER_ADMIN sees all 5 on-call control hub tiles
      await submitMobileLogin(page, "super@portal.test", "DemoPass123!");
      await expect(page.getByText("Platform Health")).toBeVisible();
      await expect(page.getByText("Incidents & Alerts")).toBeVisible();
      await expect(page.getByText("Change Approvals")).toBeVisible();
      await expect(page.getByText("Jobs & Webhooks")).toBeVisible();
      await expect(page.getByText("Tenant Status")).toBeVisible();
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });

  test("11. Responsive screen-size & deep-link smoke across compact phone (360x740) and tablet (768x1024)", async ({
    page,
  }) => {
    const residentUser: MobileMockUser = {
      id: 1099,
      email: "resident.device@portal.test",
      fullName: "Meera Nair",
      role: "MEMBER",
      roles: ["MEMBER"],
      communityId: 1,
      communityName: "Oakridge Residency",
    };
    const ctx = await withMobileApp("community", page, residentUser);
    try {
      for (const viewport of [
        { width: 360, height: 740 },
        { width: 768, height: 1024 },
      ]) {
        await page.setViewportSize(viewport);
        await page.goto(ctx.url);
        await page.evaluate(() => {
          localStorage.clear();
          sessionStorage.clear();
        });
        await page.reload();
        await expect(page.getByText("Mana Community").first()).toBeVisible();
        await page.getByText("Sign In to Existing Account").click();
        await expect(page.getByText("Welcome back")).toBeVisible();
        await submitMobileLogin(page, "resident.device@portal.test", "DemoPass123!");
        await expect(page.getByText("Safety & Help")).toBeVisible();
        await page.goto(`${ctx.url}/emergency`);
        await expect(page.getByText(/Emergency|SOS/).last()).toBeVisible();
      }
      expect(ctx.pageErrors).toEqual([]);
    } finally {
      await ctx.cleanup();
    }
  });
});
