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
      { id: 1, title: "Install Solar Walkway Lighting", description: "Upgrade perimeter lamps to solar LEDs.", status: "OPEN", yesVotes: 18, noVotes: 2, abstainVotes: 1 },
    ],
    complaints: [
      { id: 101, ticketNumber: "HD-101", subject: "Lift B intercom intermittent", category: "ELECTRICAL", priority: "HIGH", status: "OPEN", residentName: "Kiran Verma", createdAt: "2026-12-22T11:00:00Z" },
    ],
    cposProperties: [
      { id: 1, propertyCode: "TW-A-101", title: "3BHK Corner Residence", occupancyStatus: "OCCUPIED", price: 8500000 },
    ],
    cposLeases: [
      { id: 1, tenantName: "Meera Nair", unitNumber: "TW-A-101", status: "ACTIVE", monthlyRent: 38000 },
    ],
    smartMeters: [
      { id: 1, meterNumber: "MTR-A1-001", utilityType: "ELECTRICITY", unit: "kWh", lastReading: 1420 },
    ],
    adCampaigns: [
      { id: 1, title: "Solar Rooftop Vendor Expo", status: "ACTIVE" },
    ],
    taxRules: [
      { id: 1, ruleName: "Corpus Fund Exempt", taxType: "GST", ratePercent: 0 },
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
      const created = { id: ++state.nextId, ...body, status: "OPEN", yesVotes: 0, noVotes: 0, abstainVotes: 0 };
      state.proposals.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    const voteMatch = path.match(/^\/governance\/proposals\/(\d+)\/vote$/);
    if (voteMatch && method === "POST") {
      const p = state.proposals.find((x) => x.id === Number(voteMatch[1]));
      if (p) {
        if (body.choice === "YES") p.yesVotes += 1;
        else if (body.choice === "NO") p.noVotes += 1;
        else p.abstainVotes += 1;
      }
      return route.fulfill({ status: 200, json: p ?? { ok: true } });
    }
    if (path === "/governance/meetings") {
      return route.fulfill({ status: 200, json: [] });
    }
    if (path.startsWith("/helpdesk")) {
      return route.fulfill({
        status: 200,
        json: { content: state.complaints, totalElements: state.complaints.length, totalPages: 1, number: 0, size: 20 },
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
      const m = { id: ++state.nextId, ...body, lastReading: 0 };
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
      const r = { id: ++state.nextId, ...body };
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
    return undefined;
  });
}
