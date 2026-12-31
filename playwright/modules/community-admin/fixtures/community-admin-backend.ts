import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const COMMUNITY_ADMIN_USER: MockUserProfile = {
  userId: 1002,
  email: "community-admin@portal.test",
  fullName: "Neha Rao (Community Admin)",
  role: "COMMUNITY_ADMIN",
  roles: ["COMMUNITY_ADMIN", "ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: [
    "View Admin",
    "View Admin Dashboard",
    "View Events",
    "View Resource Booking",
    "Manage Resources",
    "Approve Bookings",
    "Manage Tickets",
    "View Finance",
  ],
  enabledModules: ["ADMIN_HUB", "EVENTS", "BOOKINGS", "HELPDESK", "FINANCE_MGMT", "NOTICES", "GOVERNANCE"],
};

export interface CommunityAdminMockState {
  nextId: number;
  notices: any[];
  proposals: any[];
  complaints: any[];
  kycPending: any[];
  cposProperties: any[];
  cposLeases: any[];
  smartMeters: any[];
  adCampaigns: any[];
  taxRules: any[];
}

export function createInitialCommunityAdminState(): CommunityAdminMockState {
  return {
    nextId: 50,
    notices: [
      { id: 1, title: "Water Tank Cleaning", content: "Block A tank cleaning on Sunday 7 AM.", priority: "HIGH", pinned: true, createdAt: "2026-12-20T09:00:00Z" },
    ],
    proposals: [
      { id: 1, title: "Install Solar Walkway Lighting", description: "Upgrade perimeter lamps to solar LEDs.", status: "OPEN", supportCount: 18, supportThreshold: 25, hasUserSupported: false },
    ],
    complaints: [
      { id: 101, ticketNumber: "HD-101", subject: "Lift B intercom intermittent", category: "ELECTRICAL", priority: "HIGH", status: "OPEN", residentName: "Kiran Verma", createdAt: "2026-12-22T11:00:00Z" },
    ],
    kycPending: [
      { id: 91, userId: 1001, idType: "PASSPORT", verificationType: "DOCUMENT", idNumberLast4: "8841", status: "PENDING" },
      { id: 92, userId: 1008, idType: "PAN", verificationType: "DOCUMENT", idNumberLast4: "4321", status: "PENDING" },
    ],
    cposProperties: [
      { id: 1, propertyCode: "TW-A-101", title: "3BHK Corner Residence", occupancyStatus: "OCCUPIED", price: 8500000 },
    ],
    cposLeases: [
      { id: 1, tenantName: "Meera Nair", unitNumber: "TW-A-101", status: "ACTIVE", monthlyRent: 38000 },
    ],
    smartMeters: [
      { id: 1, meterSerial: "MTR-A1-001", meterType: "ELECTRICITY", lastReading: 1420, active: true },
    ],
    adCampaigns: [
      { id: 1, title: "Solar Rooftop Vendor Expo", status: "ACTIVE" },
    ],
    taxRules: [
      { ruleVersionId: "tr-1", ruleFamily: "GST_MAINTENANCE", fyCode: "2026-27", versionNo: 1, effectiveFrom: "2026-04-01", gazetteRef: "CBIC-01/2026", ruleSpec: { gstRateBps: 0 } },
    ],
  };
}

export async function attachCommunityAdminBackend(page: Page, state: CommunityAdminMockState): Promise<void> {
  await attachPortalApiMock(page, COMMUNITY_ADMIN_USER, ({ route, path, method, body }) => {
    if (path === "/v1/notices/all" && method === "GET") {
      return route.fulfill({ status: 200, json: state.notices });
    }
    if (path === "/v1/notices" && method === "POST") {
      const created = { id: ++state.nextId, ...body, createdAt: new Date().toISOString() };
      state.notices.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (path === "/governance/proposals" && method === "GET") {
      return route.fulfill({ status: 200, json: state.proposals });
    }
    if (path === "/governance/proposals" && method === "POST") {
      const created = { id: ++state.nextId, ...body, status: "OPEN", supportCount: 0, supportThreshold: 25, hasUserSupported: false };
      state.proposals.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    const supportMatch = path.match(/^\/governance\/proposals\/(\d+)\/support$/);
    if (supportMatch && method === "POST") {
      const p = state.proposals.find((x) => x.id === Number(supportMatch[1]));
      if (p) {
        p.supportCount += 1;
        p.hasUserSupported = true;
      }
      return route.fulfill({ status: 200, json: { supportCount: p?.supportCount ?? 1, hasUserSupported: true } });
    }
    if (path === "/governance/meetings") {
      return route.fulfill({ status: 200, json: [] });
    }
    if (/^\/helpdesk\/\d+$/.test(path) && method === "GET") {
      const id = Number(path.split("/").pop());
      const item = state.complaints.find((c) => c.id === id) ?? state.complaints[0];
      return route.fulfill({
        status: 200,
        json: {
          ...item,
          description: item?.description ?? "Intercom stops working intermittently.",
          raisedByName: item?.residentName ?? "Kiran Verma",
          status: item?.status ?? "OPEN",
        },
      });
    }
    if (path === "/helpdesk" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: { content: state.complaints, totalElements: state.complaints.length, totalPages: 1, number: 0, size: 20 },
      });
    }
    if (path === "/expenses/approval-steps" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          steps: ["COMMUNITY_ADMIN"],
          autoApproveBelow: 1000,
          roles: [{ role: "COMMUNITY_ADMIN", people: 2 }],
          mayChange: true,
        },
      });
    }
    if (path.includes("/members") || path.startsWith("/communities/1/members")) {
      return route.fulfill({
        status: 200,
        json: { content: [{ id: 1001, fullName: "Aarav Sharma", flatNumber: "A-304", role: "MEMBER", status: "ACTIVE" }], totalElements: 1, totalPages: 1, number: 0, size: 20 },
      });
    }
    if (path === "/cfbos/dashboard/summary") {
      return route.fulfill({
        status: 200,
        json: { totalCollected: 485000, pendingDues: 32000, totalExpenses: 210000, netSurplus: 275000 },
      });
    }
    if (path === "/resource-booking/resources") {
      return route.fulfill({
        status: 200,
        json: [{ id: 1, name: "Clubhouse Banquet Hall", categoryName: "Clubhouse", status: "ACTIVE", capacity: 120 }],
      });
    }
    if (path === "/cpos/units" && method === "GET") {
      const content = state.cposProperties.map((p) => ({
        id: String(p.id),
        unitNumber: p.unitNumber ?? p.propertyCode ?? `U-${p.id}`,
        tower: p.tower ?? "A",
        configuration: p.configuration ?? "3BHK",
        status: p.status ?? p.occupancyStatus ?? "AVAILABLE",
      }));
      return route.fulfill({ status: 200, json: { content, totalElements: content.length } });
    }
    if (path === "/v1/cpos/crm/units" && method === "POST") {
      const p = { id: ++state.nextId, ...body, status: "AVAILABLE" };
      state.cposProperties.unshift(p);
      return route.fulfill({ status: 201, json: p });
    }
    if (path === "/cpos/towers/summary" && method === "GET") {
      const total = state.cposProperties.length;
      return route.fulfill({
        status: 200,
        json: { totalUnits: total, occupiedUnits: 1, towers: [{ vacantCount: Math.max(0, total - 1) }] },
      });
    }
    if (path === "/v1/cpos/properties/community/1" && method === "GET") {
      return route.fulfill({ status: 200, json: state.cposProperties });
    }
    if (path === "/v1/cpos/properties" && method === "POST") {
      const p = { id: ++state.nextId, ...body, occupancyStatus: "AVAILABLE" };
      state.cposProperties.unshift(p);
      return route.fulfill({ status: 201, json: p });
    }
    if (path === "/v1/cpos/occupancy/community/1/summary" && method === "GET") {
      const total = state.cposProperties.length;
      return route.fulfill({ status: 200, json: { totalUnits: total, occupiedUnits: 1, vacantUnits: Math.max(0, total - 1) } });
    }
    if (path === "/cpos/leases" && method === "GET") {
      return route.fulfill({ status: 200, json: state.cposLeases });
    }
    if (path === "/v1/iot/meters" && method === "GET") {
      return route.fulfill({ status: 200, json: state.smartMeters });
    }
    if (path === "/v1/iot/meters" && method === "POST") {
      const m = { id: ++state.nextId, ...body, lastReading: 0, active: true };
      state.smartMeters.unshift(m);
      return route.fulfill({ status: 201, json: m });
    }
    if (path === "/adtech/campaigns" && method === "GET") {
      return route.fulfill({ status: 200, json: state.adCampaigns });
    }
    if (path === "/accounting/tax-rules" && method === "GET") {
      return route.fulfill({ status: 200, json: state.taxRules });
    }
    if (path === "/accounting/tax-rules" && method === "POST") {
      const r = { ruleVersionId: `tr-${++state.nextId}`, versionNo: state.taxRules.length + 1, ...body };
      state.taxRules.unshift(r);
      return route.fulfill({ status: 201, json: r });
    }
    if (path === "/move-requests" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ id: 1, flatNumber: "B-302", moveType: "MOVE_IN", status: "APPROVED" }] });
    }
    if (path === "/asset-audit/assets/dashboard" && method === "GET") {
      return route.fulfill({ status: 200, json: { totalAssets: 28, pendingInspections: 3, overdueMaintenance: 1 } });
    }
    if (path === "/builder-handover/snags/dashboard" && method === "GET") {
      return route.fulfill({ status: 200, json: { totalSnags: 4, openSnags: 2, resolvedSnags: 2 } });
    }
    if (path === "/builder-handover/snags/log" && method === "POST") {
      return route.fulfill({ status: 200, json: { id: ++state.nextId, ...body, status: "OPEN" } });
    }
    if (path.startsWith("/clubhouse/pos/orders") && method === "GET") {
      return route.fulfill({ status: 200, json: [{ id: 1, flatNumber: "A-102", itemName: "Clubhouse Espresso", amount: 180, status: "BILLED" }] });
    }
    if (path.startsWith("/finance/tally-export/") && method === "POST") {
      return route.fulfill({ status: 200, contentType: "application/xml", body: "<ENVELOPE><HEADER/></ENVELOPE>" });
    }
    if (path === "/kyc/pending" && method === "GET") {
      return route.fulfill({ status: 200, json: state.kycPending });
    }
    const kycDecision = path.match(/^\/kyc\/(\d+)\/(approve|reject)$/);
    if (kycDecision && method === "POST") {
      const id = Number(kycDecision[1]);
      const status = kycDecision[2] === "approve" ? "VERIFIED" : "REJECTED";
      const existing = state.kycPending.find((k) => k.id === id) ?? { id, userId: 1001 };
      state.kycPending = state.kycPending.filter((k) => k.id !== id);
      return route.fulfill({ status: 200, json: { ...existing, status, rejectionReason: body?.reason } });
    }
    if (path === "/admin/join-requests" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 501, fullName: "Priya Menon", unitNumber: "B-304", role: "OWNER" }] });
    if (/^\/admin\/join-requests\/\d+\/approve$/.test(path)) return route.fulfill({ status: 200, json: { status: "APPROVED" } });
    if (path === "/governance/elections" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, title: "RWA 2026 Committee", totalVotes: 112, status: "OPEN" }] });
    if (path === "/governance/elections" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, totalVotes: 0, status: "OPEN" } });
    if (path === "/governance/bylaws" && method === "GET") return route.fulfill({ status: 200, json: { version: 3, content: "Quiet hours after 10 PM." } });
    if (path === "/cfbos/billing/runs/generate" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, status: "GENERATED" } });
    if (path === "/finance/cheques" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, status: "PENDING" } });
    if (path === "/v1/generator-maintenance/generators" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, name: "DG-Set 500kVA", fuelLevelPercent: 86, status: "STANDBY" }] });
    if (path === "/projects" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, status: "PLANNED" } });
    if (path === "/events/venues" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, name: "Clubhouse Auditorium", capacity: 250 }] });
    if (path === "/events/venues" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body } });
    if (path === "/events/tasks" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, status: "OPEN" } });
    return undefined;
  });
}
