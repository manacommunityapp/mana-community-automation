import { expect, test, type Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../shared/auth-helper.ts";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";

type PortalKey = keyof typeof PORTAL_URLS;

const ALL_PORTALS: PortalKey[] = [
  "resident",
  "community-admin",
  "super-admin",
  "vendor",
  "sports",
  "healthcare",
  "service-provider",
  "operations",
  "workforce",
  "education",
];

const EVERY_MODULE = [
  "ADMIN_HUB",
  "COMMUNITY_MGMT",
  "SPORTS",
  "HEALTH",
  "HOME_SERVICES",
  "SERVICE_PLATFORM",
  "VISITORS",
  "GUARDS",
  "SAFETY",
  "PARKING",
  "EDUCATION",
  "ACADEMY",
  "MARKETPLACE",
  "FINANCE_MGMT",
  "EVENTS",
  "BOOKINGS",
  "HELPDESK",
  "NOTICES",
  "FRESH",
  "HRM",
];

/** Default permissions granted to everyday residents by backend PermissionConstants. */
const RESIDENT_DEFAULT_PERMISSIONS = [
  "View Vendor Management",
  "View Visitors",
  "Create Visitor Pass",
  "View Service Catalog",
  "View Service Providers",
  "Create Service Request",
  "View Service Requests",
  "View Work Orders",
  "View Sports Main",
  "View Sports Menu",
  "View Event Registrations",
  "View Live Auction",
  "View Teams Dashboard",
  "View Auction Configuration",
  "View Auction Results",
  "View Player Pool",
  "View Marketplace",
  "View User Dashboard",
];

const DENIED_HEADING_RE =
  /workspace unavailable|portal unavailable|access unavailable|access denied|unauthorized|provider portal access required/i;
const SIGN_IN_HEADING_RE = /sign in to mana/i;
const SESSION_ERROR_RE = /could not verify your session|session check failed|unable to verify session/i;

function makeUser(
  role: string,
  overrides: Partial<MockUserProfile> = {},
): MockUserProfile {
  return {
    userId: 7000 + Math.floor(Math.random() * 1000),
    email: `${role.toLowerCase()}@mana.test`,
    fullName: `${role} Tester`,
    role,
    roles: [role],
    communityId: 1,
    communityName: "Oakridge Residency",
    permissions: [],
    enabledModules: EVERY_MODULE,
    status: "ACTIVE",
    ...overrides,
  };
}

async function mockAuthFailure(page: Page, status: number, message: string): Promise<void> {
  await page.unrouteAll();
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api/, "");
    if (path === "/users/me" || path === "/v1/auth/me") {
      return route.fulfill({ status, json: { message } });
    }
    return route.fulfill({ status: status === 401 ? 401 : 500, json: { message } });
  });
}

async function mockUser(page: Page, user: MockUserProfile): Promise<void> {
  await page.unrouteAll();
  await attachPortalApiMock(page, user, ({ route, path, method }) => {
    if (path === "/auth/communities" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          communities: user.communityId
            ? [{ communityId: user.communityId, communityName: user.communityName || "Oakridge Residency", roles: user.roles }]
            : [],
        },
      });
    }
    if (path.startsWith("/admin/business-revenue/summary") && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          revenue: { gmv: 0, commission: 0 },
          transactions: { paymentsSucceeded: 0 },
          business: {
            activeVendors: 0,
            activePayingCommunities: 0,
            completedOrders: 0,
            completedBookings: 0,
            refundedAmount: 0,
          },
          modules: [],
          unavailableMetrics: [],
        },
      });
    }
    if (path.startsWith("/users/platform-summary") && method === "GET") {
      return route.fulfill({ status: 200, json: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 } });
    }
    if (path.startsWith("/admin/audit-logs/stats") && method === "GET") {
      return route.fulfill({ status: 200, json: { eventsToday: 0, usersCreatedToday: 0, auctionEventsToday: 0, permissionChangesToday: 0, bidsToday: 0 } });
    }
    if (path.startsWith("/admin/audit-logs") && method === "GET") {
      return route.fulfill({ status: 200, json: { content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 } });
    }
    if (path === "/v1/hr/organizations" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: user.communityId
          ? [{ id: 1, name: "Oakridge Facility Services", organizationName: "Oakridge Facility Services", myRole: user.role, memberRole: user.role }]
          : [],
      });
    }
    if (path.startsWith("/v1/hr/dashboard/organizations/") && method === "GET") {
      return route.fulfill({ status: 200, json: { headcount: 0, presentToday: 0, pendingLeaves: 0 } });
    }
    if (path === "/public/v1/explore" && method === "GET") {
      return route.fulfill({ status: 200, json: { results: [], total: 0 } });
    }
    return undefined;
  });
}

async function expectAllowed(page: Page, portal: PortalKey, label: string): Promise<void> {
  await page.goto(PORTAL_URLS[portal]);
  // Ensure auth bootstrap resolves and we are NOT on Sign-in, Error, or Denial screens.
  await expect(page.getByText(/Checking your Mana session|Verifying .* access/i)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: DENIED_HEADING_RE }), label).toHaveCount(0);
  await expect(page.getByRole("heading", { name: SIGN_IN_HEADING_RE }), label).toHaveCount(0);
  await expect(page.getByRole("heading", { name: SESSION_ERROR_RE }), label).toHaveCount(0);
  await expect(page.locator("h1, h2, h3").first(), label).toBeVisible();
}

async function expectDenied(
  page: Page,
  portal: PortalKey,
  label: string,
  messageRe?: RegExp,
): Promise<void> {
  await page.goto(PORTAL_URLS[portal]);
  await expect(page.getByRole("heading", { name: DENIED_HEADING_RE }), label).toBeVisible();
  if (messageRe) {
    await expect(page.getByText(messageRe).first(), label).toBeVisible();
  }
}

interface PortalRoleMatrixEntry {
  portal: PortalKey;
  positiveRoles: string[];
  positivePermissions?: Array<{ role: string; permissions: string[]; label: string }>;
  negativeRoles: Array<{ role: string; permissions?: string[]; note?: string }>;
  moduleGated?: boolean;
  requiresCommunity?: boolean;
}

const PORTAL_ROLE_MATRIX: PortalRoleMatrixEntry[] = [
  {
    portal: "resident",
    positiveRoles: [
      "MEMBER",
      "USER",
      "OWNER",
      "TENANT",
      "CASHIER",
      "STAFF",
      "VENDOR",
      "GUARD",
      "DOCTOR",
      "TEACHER",
      "HR_EMPLOYEE",
      "EVENT_ADMIN",
      "COMMUNITY_ADMIN",
      "SUPER_ADMIN",
    ],
    negativeRoles: [],
  },
  {
    portal: "community-admin",
    moduleGated: true,
    requiresCommunity: true,
    positiveRoles: [
      "COMMUNITY_ADMIN",
      "ADMIN",
      "SOCIETY_ADMIN",
      "ESTATE_MANAGER",
      "FACILITY_MANAGER",
      "FACILITY_ADMIN",
      "MANAGER",
      "SUPER_ADMIN",
    ],
    positivePermissions: [
      { role: "MEMBER", permissions: ["View Admin"], label: "View Admin permission" },
      { role: "STAFF", permissions: ["Manage Roles"], label: "Manage Roles permission" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "USER" },
      { role: "VENDOR" },
      { role: "GUARD" },
      { role: "STAFF" },
      { role: "ACCOUNTANT" },
      { role: "CASHIER" },
      { role: "HR_ADMIN" },
      { role: "SPORTS_ADMIN" },
      { role: "TEACHER" },
      { role: "SERVICE_PROVIDER" },
      { role: "EVENT_ADMIN" },
      { role: "EVENT_COORDINATOR" },
      { role: "EVENT_VOLUNTEER" },
      { role: "PRIEST" },
      { role: "TICKET_CHECKER" },
      { role: "FUNDRAISING_MANAGER" },
      { role: "MEDIA_TEAM" },
    ],
  },
  {
    portal: "super-admin",
    positiveRoles: ["SUPER_ADMIN"],
    negativeRoles: [
      { role: "ADMIN" },
      { role: "COMMUNITY_ADMIN" },
      { role: "SOCIETY_ADMIN" },
      { role: "ESTATE_MANAGER" },
      { role: "FACILITY_ADMIN" },
      { role: "HR_ADMIN" },
      { role: "VENDOR_ADMIN" },
      { role: "EDUCATION_ADMIN" },
      { role: "HEALTHCARE_ADMIN" },
      { role: "SPORTS_ADMIN" },
      { role: "GUARD" },
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "EVENT_ADMIN" },
    ],
  },
  {
    portal: "vendor",
    positiveRoles: ["VENDOR", "VENDOR_ADMIN", "SPORTS_VENDOR", "SUPER_ADMIN"],
    positivePermissions: [
      { role: "VENDOR_MANAGEMENT_ADMIN", permissions: ["Manage Vendors"], label: "Manage Vendors permission" },
      { role: "MEMBER", permissions: ["View Commerce Orders"], label: "View Commerce Orders permission" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS, note: "default View Vendor Management must NOT enter" },
      { role: "USER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "RESIDENT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "OWNER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "TENANT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "CASHIER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "STAFF", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "GUARD" },
      { role: "SERVICE_PROVIDER" },
      { role: "WORKER" },
      { role: "TECHNICIAN" },
      { role: "TEACHER" },
      { role: "SPORTS_ADMIN" },
      { role: "HR_EMPLOYEE" },
      { role: "EVENT_VOLUNTEER" },
    ],
  },
  {
    portal: "sports",
    moduleGated: true,
    positiveRoles: ["SPORTS_ADMIN", "SPORTS_VENDOR", "SUPER_ADMIN"],
    positivePermissions: [
      { role: "MEMBER", permissions: ["Create/Edit Sports Main"], label: "Create/Edit Sports Main permission" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "USER" },
      { role: "VENDOR" },
      { role: "GUARD" },
      { role: "TEACHER" },
      { role: "DOCTOR" },
      { role: "SERVICE_PROVIDER" },
      { role: "HR_EMPLOYEE" },
      { role: "EVENT_COORDINATOR" },
      { role: "MEDIA_TEAM" },
    ],
  },
  {
    portal: "healthcare",
    moduleGated: true,
    requiresCommunity: true,
    positiveRoles: ["ADMIN", "SOCIETY_ADMIN", "COMMUNITY_ADMIN", "SUPER_ADMIN"],
    positivePermissions: [
      { role: "DOCTOR", permissions: ["View Healthcare Admin"], label: "DOCTOR + View Healthcare Admin" },
      { role: "STAFF", permissions: ["Manage Healthcare"], label: "STAFF + Manage Healthcare" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "VENDOR" },
      { role: "GUARD" },
      { role: "TEACHER" },
      { role: "SPORTS_ADMIN" },
      { role: "SERVICE_PROVIDER" },
      { role: "HR_EMPLOYEE" },
      { role: "EVENT_ADMIN" },
      // Matches PORTAL_ACCESS_RULES.healthcare: role alone without healthcare permission is denied.
      { role: "DOCTOR", note: "without healthcare permission" },
      { role: "HOSPITAL_ADMIN", note: "without healthcare permission" },
      { role: "HEALTHCARE_ADMIN", note: "without healthcare permission" },
    ],
  },
  {
    portal: "service-provider",
    moduleGated: true,
    positiveRoles: ["SERVICE_PROVIDER", "WORKER", "TECHNICIAN", "VENDOR", "VENDOR_ADMIN", "SUPER_ADMIN"],
    positivePermissions: [
      { role: "USER", permissions: ["Manage Worker"], label: "Manage Worker permission" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS, note: "default service catalog perms must NOT enter" },
      { role: "USER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "RESIDENT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "OWNER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "TENANT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "CASHIER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "GUARD" },
      { role: "TEACHER" },
      { role: "SPORTS_ADMIN" },
      { role: "HR_EMPLOYEE" },
      { role: "PRIEST" },
      { role: "TICKET_CHECKER" },
    ],
  },
  {
    portal: "operations",
    moduleGated: true,
    positiveRoles: [
      "GUARD",
      "SECURITY",
      "SECURITY_GUARD",
      "SECURITY_STAFF",
      "STAFF",
      "COMMUNITY_ADMIN",
      "ESTATE_MANAGER",
      "FACILITY_MANAGER",
      "SUPER_ADMIN",
    ],
    positivePermissions: [
      { role: "VISITORS_ADMIN", permissions: ["Manage Gate"], label: "Manage Gate permission" },
      { role: "MEMBER", permissions: ["View Parking"], label: "View Parking permission" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS, note: "default View Visitors must NOT enter" },
      { role: "USER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "RESIDENT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "OWNER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "TENANT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "CASHIER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "VENDOR" },
      { role: "SERVICE_PROVIDER" },
      { role: "TEACHER" },
      { role: "SPORTS_ADMIN" },
      { role: "HR_EMPLOYEE" },
      { role: "EVENT_VOLUNTEER" },
      { role: "FUNDRAISING_MANAGER" },
    ],
  },
  {
    portal: "workforce",
    positiveRoles: [
      "HR_ADMIN",
      "HR_MANAGER",
      "HR_LINE_MANAGER",
      "HR_EMPLOYEE",
      "STAFF",
      "ACCOUNTANT",
      "CASHIER",
      "VENDOR",
      "VENDOR_ADMIN",
      "ESTATE_MANAGER",
      "FACILITY_MANAGER",
      "COMMUNITY_ADMIN",
      "SUPER_ADMIN",
    ],
    positivePermissions: [
      { role: "MEMBER", permissions: ["View HRM"], label: "View HRM permission" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "USER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "RESIDENT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "OWNER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "TENANT", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "GUARD" },
      { role: "TEACHER" },
      { role: "STUDENT" },
      { role: "PARENT" },
      { role: "SPORTS_ADMIN" },
      { role: "SERVICE_PROVIDER" },
      { role: "EVENT_ADMIN" },
      { role: "MEDIA_TEAM" },
    ],
  },
  {
    portal: "education",
    moduleGated: true,
    positiveRoles: [
      "ADMIN",
      "COMMUNITY_ADMIN",
      "SUPER_ADMIN",
      "PRINCIPAL",
      "TEACHER",
      "STUDENT",
      "PARENT",
      "EDUCATION_ADMIN",
    ],
    positivePermissions: [
      { role: "MEMBER", permissions: ["View Education"], label: "View Education permission" },
    ],
    negativeRoles: [
      { role: "MEMBER", permissions: RESIDENT_DEFAULT_PERMISSIONS },
      { role: "USER" },
      { role: "VENDOR" },
      { role: "GUARD" },
      { role: "SERVICE_PROVIDER" },
      { role: "SPORTS_ADMIN" },
      { role: "HR_EMPLOYEE" },
      { role: "CASHIER" },
      { role: "ACCOUNTANT" },
      { role: "EVENT_COORDINATOR" },
      { role: "PRIEST" },
    ],
  },
];

test.describe("All 10 Portals × All Roles — Positive & Negative Matrix @rbac @critical @negative", () => {
  test("all 10 portals show Sign-in on 401 and resilient error screen on 500", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    for (const portal of ALL_PORTALS) {
      await mockAuthFailure(page, 401, "Unauthorized");
      await page.goto(PORTAL_URLS[portal]);
      await expect(
        page.getByRole("heading", { name: SIGN_IN_HEADING_RE }),
        `401 Sign-in missing on ${portal}`,
      ).toBeVisible();

      await mockAuthFailure(page, 500, "Identity service unavailable");
      await page.goto(PORTAL_URLS[portal]);
      await expect(
        page.getByRole("heading", { name: SESSION_ERROR_RE }),
        `500 session error screen missing on ${portal}`,
      ).toBeVisible();
      await expect(page.getByRole("button", { name: /Try again|Retry connection|Retry verification/i })).toBeVisible();
    }

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join(" | ")}`).toEqual([]);
  });

  test("blocked account statuses are denied on every portal even for SUPER_ADMIN", async ({ page }) => {
    const blockedStatuses = [
      "SUSPENDED",
      "INACTIVE",
      "BLOCKED",
      "DISABLED",
      "DELETED",
      "REJECTED",
      "BLACKLISTED",
    ];

    for (const portal of ALL_PORTALS) {
      for (const status of blockedStatuses) {
        const user = makeUser("SUPER_ADMIN", { status });
        await mockUser(page, user);
        await expectDenied(
          page,
          portal,
          `${portal} must deny SUPER_ADMIN when status=${status}`,
          /not active/i,
        );
      }
    }
  });

  test("module-gated portals deny authorized roles when required module is disabled", async ({ page }) => {
    const moduleGated: Array<[PortalKey, string]> = [
      ["community-admin", "COMMUNITY_ADMIN"],
      ["sports", "SPORTS_ADMIN"],
      ["healthcare", "ADMIN"],
      ["service-provider", "SERVICE_PROVIDER"],
      ["operations", "GUARD"],
      ["education", "TEACHER"],
    ];

    for (const [portal, role] of moduleGated) {
      await mockUser(page, makeUser(role, { enabledModules: [] }));
      await expectDenied(
        page,
        portal,
        `${portal} must deny ${role} when enabledModules=[]`,
        /not enabled/i,
      );
    }

    // Community Admin intentionally sets allowSuperAdmin=false, so SUPER_ADMIN also needs the module.
    await mockUser(page, makeUser("SUPER_ADMIN", { enabledModules: [] }));
    await expectDenied(
      page,
      "community-admin",
      "community-admin must deny SUPER_ADMIN when ADMIN_HUB/COMMUNITY_MGMT disabled",
      /not enabled/i,
    );
  });

  test("standalone non-resident (communityId: null) boundary across portals", async ({ page }) => {
    // Allowed: resident -> My Mana standalone hub
    await mockUser(page, makeUser("MEMBER", { communityId: null, communityName: null, enabledModules: [] }));
    await page.goto(PORTAL_URLS.resident);
    await expect(page.getByRole("heading", { name: "My Mana" })).toBeVisible();

    // Allowed without society context for authorized roles
    await mockUser(page, makeUser("SUPER_ADMIN", { communityId: null, communityName: null }));
    await expectAllowed(page, "super-admin", "SUPER_ADMIN without community on super-admin");

    await mockUser(page, makeUser("VENDOR", { communityId: null, communityName: null }));
    await expectAllowed(page, "vendor", "VENDOR without community on vendor");

    for (const role of ["HR_EMPLOYEE", "STAFF", "ACCOUNTANT", "VENDOR"]) {
      await mockUser(page, makeUser(role, { communityId: null, communityName: null }));
      await expectAllowed(page, "workforce", `${role} without community on workforce`);
    }

    // Denied without community context even with authorized roles
    await mockUser(page, makeUser("COMMUNITY_ADMIN", { communityId: null, communityName: null }));
    await page.goto(PORTAL_URLS["community-admin"]);
    await expect(
      page.getByRole("heading", { name: /No community workspace found|No community assigned|workspace unavailable/i }),
      "COMMUNITY_ADMIN without community must be blocked on community-admin",
    ).toBeVisible();

    await mockUser(page, makeUser("ADMIN", { communityId: null, communityName: null }));
    await page.goto(PORTAL_URLS.healthcare);
    await expect(
      page.getByRole("heading", { name: /No community workspace found|No community assigned|workspace unavailable/i }),
      "ADMIN without community must be blocked on healthcare",
    ).toBeVisible();

    // Standalone MEMBER must be denied privileged portals
    await mockUser(page, makeUser("MEMBER", { communityId: null, communityName: null }));
    for (const p of ["super-admin", "vendor", "workforce"] as PortalKey[]) {
      await expectDenied(page, p, `standalone MEMBER denied on ${p}`);
    }
  });

  for (const entry of PORTAL_ROLE_MATRIX) {
    test(`${entry.portal}: positive & negative role/permission matrix`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      // Positive roles
      for (const role of entry.positiveRoles) {
        await mockUser(page, makeUser(role));
        await expectAllowed(page, entry.portal, `${entry.portal} ALLOW role=${role}`);
      }

      // Positive permission-based entry
      for (const permCase of entry.positivePermissions ?? []) {
        await mockUser(page, makeUser(permCase.role, { permissions: permCase.permissions }));
        await expectAllowed(page, entry.portal, `${entry.portal} ALLOW ${permCase.label}`);
      }

      // Negative roles (including default resident permission escalation attempts)
      for (const neg of entry.negativeRoles) {
        await mockUser(page, makeUser(neg.role, { permissions: neg.permissions ?? [] }));
        await expectDenied(
          page,
          entry.portal,
          `${entry.portal} DENY role=${neg.role}${neg.note ? ` (${neg.note})` : ""}`,
        );
      }

      expect(pageErrors, `Uncaught errors on ${entry.portal}: ${pageErrors.join(" | ")}`).toEqual([]);
    });
  }
});
