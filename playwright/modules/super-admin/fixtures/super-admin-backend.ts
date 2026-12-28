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
  emailTemplates: any[];
  smsMessages: any[];
  automationRules: any[];
  dataRights: any[];
  partnerKeys: any[];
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
    emailTemplates: [
      { id: 1, name: "MONTHLY_DUES_REMINDER", subject: "Monthly Maintenance Reminder" },
    ],
    smsMessages: [
      { id: 1, phoneNumber: "+919849012345", status: "DELIVERED", template: "GATE_OTP" },
    ],
    automationRules: [
      { id: 1, name: "AUTO_OVERDUE_LATE_FEE", enabled: true },
    ],
    dataRights: [
      { id: 1, requestType: "EXPORT", userEmail: "resident@oakridge.in", status: "PENDING" },
    ],
    partnerKeys: [
      { id: 1, partnerName: "Razorpay Webhook", keyPrefix: "pk_live_9821", status: "ACTIVE" },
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
    if (path === "/v1/admin/open-platform/funnel" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          users: { total: 120, standaloneNonResidents: 45, linkedResidents: 75 },
          discovery: { publicSearchListings: 310, publicResourcePolicies: 14 },
          engagement: {
            savedPersonalAddresses: 64,
            openPlayExternalJoined: 28,
            openPlayActivePaymentHolds: 3,
            externalCircleMemberships: 19,
          },
          generatedAt: "2026-12-28T07:30:00Z",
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
    if (path === "/admin/analytics/pilot-kpis" && method === "GET") {
      return route.fulfill({ status: 200, json: { activeCommunities: state.communities.length, totalPilots: 3 } });
    }
    if (/^\/communities\/\d+\/isolation-status$/.test(path) && method === "GET") {
      return route.fulfill({ status: 200, json: { isolated: true, mode: "ROW_TENANT_ISOLATED" } });
    }
    if (path === "/communities/provision" && method === "POST") {
      const c = { id: ++state.nextId, ...body, active: true };
      state.communities.unshift(c);
      return route.fulfill({ status: 201, json: c });
    }
    if (path === "/email/templates" && method === "GET") return route.fulfill({ status: 200, json: state.emailTemplates });
    if (path === "/email/templates" && method === "POST") {
      const tpl = { id: ++state.nextId, ...body };
      state.emailTemplates.unshift(tpl);
      return route.fulfill({ status: 201, json: tpl });
    }
    if (path === "/v1/admin/sms/dashboard" && method === "GET") return route.fulfill({ status: 200, json: { deliveredCount: 142 } });
    if (path === "/v1/admin/sms/messages" && method === "GET") return route.fulfill({ status: 200, json: state.smsMessages });
    if (path === "/automation/rules" && method === "GET") return route.fulfill({ status: 200, json: state.automationRules });
    if (path === "/privacy/admin/data-rights" && method === "GET") return route.fulfill({ status: 200, json: state.dataRights });
    const dpdpMatch = path.match(/^\/privacy\/admin\/data-rights\/(\d+)\/process$/);
    if (dpdpMatch && method === "POST") {
      const dr = state.dataRights.find((d) => d.id === Number(dpdpMatch[1]));
      if (dr) dr.status = "COMPLETED";
      return route.fulfill({ status: 200, json: dr ?? { ok: true } });
    }
    if (path === "/finance/central/summary" && method === "GET") {
      return route.fulfill({ status: 200, json: { totalSettled: 985000, activeRulesCount: 6 } });
    }
    if (path === "/v1/partners/keys" && method === "GET") return route.fulfill({ status: 200, json: state.partnerKeys });
    if (path === "/v1/partners/keys/rotate" && method === "POST") return route.fulfill({ status: 200, json: { rotated: true } });
    if (path === "/v1/partners/deprecation/laggards" && method === "GET") return route.fulfill({ status: 200, json: [] });
    return undefined;
  });
}
