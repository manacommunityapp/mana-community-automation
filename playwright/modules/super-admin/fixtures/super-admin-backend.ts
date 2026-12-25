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
  cpnFeed: any[];
  cpnDirectory: any[];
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
    cpnFeed: [
      { id: 1, title: "Q4 Inter-Community Solar BulkTender", content: "12 member societies joined the rooftop solar buying pool.", authorName: "CPN Desk" },
    ],
    cpnDirectory: [
      { id: 1, name: "Deccan Green Solutions", headline: "Solar & EV Charging", communityName: "Oakridge Residency" },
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
    if (path === "/menu-permissions") {
      return route.fulfill({
        status: 200,
        json: [
          { id: 1, roleName: "COMMUNITY_ADMIN", menuKey: "PROCUREMENT", menuLabel: "Procurement Hub", canView: true, canAdd: true, canUpdate: true, canDelete: false },
        ],
      });
    }
    if (path.startsWith("/admin/audit-logs/stats")) {
      return route.fulfill({ status: 200, json: { eventsToday: 120, usersCreatedToday: 4, auctionEventsToday: 2, permissionChangesToday: 1, bidsToday: 5 } });
    }
    if (path.startsWith("/admin/audit-logs")) {
      return route.fulfill({
        status: 200,
        json: {
          content: [
            { id: 901, module: "PROCUREMENT", action: "CREATE_RFQ", userId: 1002, entityName: "ProcurementRFQ", entityId: "1", createdAt: new Date().toISOString() },
          ],
          page: 0,
          size: 50,
          totalElements: 1,
          totalPages: 1,
        },
      });
    }
    if (path === "/cpn/feed" && method === "GET") {
      return route.fulfill({ status: 200, json: state.cpnFeed });
    }
    if (path === "/cpn/feed" && method === "POST") {
      const post = { id: ++state.nextId, ...body, authorName: "Platform Root Admin", createdAt: new Date().toISOString() };
      state.cpnFeed.unshift(post);
      return route.fulfill({ status: 201, json: post });
    }
    if (path === "/cpn/directory" && method === "GET") {
      return route.fulfill({ status: 200, json: state.cpnDirectory });
    }
    if (path.startsWith("/finops/delivery/summary") && method === "GET") {
      return route.fulfill({ status: 200, json: { totalAlerts: 420 } });
    }
    if (path.startsWith("/finops/storage/summary") && method === "GET") {
      return route.fulfill({ status: 200, json: { totalOriginalBytes: 1342177280 } });
    }
    if (path.startsWith("/forensics/audit/verify") && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          totalLocalEvents: 96,
          totalExternalAnchors: 4,
          chainValid: true,
          signaturesValid: true,
          externalAnchorMatch: true,
          tailTruncationDetected: false,
        },
      });
    }
    if (path === "/recovery/backfill/jobs" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ jobId: "job-1", incidentRef: "INC-GST-2026", status: "COMPLETED", processedItems: 120 }] });
    }
    return undefined;
  });
}
