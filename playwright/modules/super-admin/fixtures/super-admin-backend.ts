import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const SUPER_ADMIN_USER: MockUserProfile = {
  userId: 2,
  email: "admin@manacommunity.com",
  fullName: "Platform Root Admin",
  role: "SUPER_ADMIN",
  roles: ["SUPER_ADMIN"],
  communityId: null,
  permissions: ["Manage Communities", "Manage Roles"],
  enabledModules: [],
};

export interface SuperAdminMockState {
  nextId: number;
  communities: any[];
  subscriptions: any[];
}

export function createInitialSuperAdminState(): SuperAdminMockState {
  return {
    nextId: 30,
    communities: [
      { id: 1, name: "Oakridge Residency", type: "APARTMENT", subtype: "GATED", area: "Gachibowli", city: "Hyderabad", state: "Telangana", enabledModules: ["ADMIN_HUB", "PROCUREMENT"], active: true },
      { id: 2, name: "Green Meadows", type: "VILLA", subtype: "TOWNSHIP", area: "Kokapet", city: "Hyderabad", state: "Telangana", enabledModules: ["EVENTS"], active: true },
    ],
    subscriptions: [
      { id: 1, communityId: 1, externalReference: "SUB-001", planCode: "ENTERPRISE", planName: "Enterprise Hub", recurringAmount: 24999, billingPeriodMonths: 12, status: "ACTIVE", currentPeriodStart: "2026-01-01", currentPeriodEnd: "2026-12-31" },
    ],
  };
}

export async function attachSuperAdminBackend(page: Page, state: SuperAdminMockState): Promise<void> {
  await attachPortalApiMock(page, SUPER_ADMIN_USER, ({ route, path, method, body }) => {
    if (path === "/communities/platform" && method === "GET") return route.fulfill({ status: 200, json: state.communities });
    if (path === "/admin/business-revenue/subscriptions" && method === "GET") return route.fulfill({ status: 200, json: state.subscriptions });
    if (path === "/admin/business-revenue/subscriptions" && method === "POST") {
      const created = { id: ++state.nextId, ...body };
      state.subscriptions.push(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (path.startsWith("/admin/business-revenue/summary")) {
      return route.fulfill({
        status: 200,
        json: {
          revenue: { gmv: 250000, commission: 12500 },
          transactions: { paymentsSucceeded: 42 },
          business: {
            activeVendors: 18,
            activePayingCommunities: state.subscriptions.length,
            completedOrders: 39,
            completedBookings: 12,
            refundedAmount: 0,
          },
          modules: [],
          unavailableMetrics: [],
        },
      });
    }
    if (path.startsWith("/users/platform-summary")) {
      return route.fulfill({ status: 200, json: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 } });
    }
    return undefined;
  });
}
