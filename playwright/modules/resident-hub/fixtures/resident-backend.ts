import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const RESIDENT_USER: MockUserProfile = {
  userId: 1001,
  email: "resident@portal.test",
  fullName: "Aarav Sharma",
  role: "MEMBER",
  roles: ["MEMBER"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: [
    "View Events",
    "View Resource Booking",
    "Create Resource Booking",
    "View Marketplace",
    "View Helpdesk",
    "Create Tickets",
  ],
  enabledModules: ["EVENTS", "BOOKINGS", "MARKETPLACE", "HELPDESK", "NOTICES", "PROCUREMENT"],
};

export interface ResidentMockState {
  notices: any[];
  events: any[];
  facilities: any[];
}

export function createInitialResidentState(): ResidentMockState {
  return {
    notices: [
      { id: 10, title: "Monsoon Basement Inspection", content: "Please keep B1 slots clear Monday 9-11 AM.", priority: "HIGH", pinned: true, requiresAcknowledgement: true, acknowledged: false, createdAt: "2026-12-23T08:00:00Z" },
    ],
    events: [
      { id: 1, title: "Winter Community Carnival", category: "CULTURAL", location: "Central Lawn", startDate: "2026-12-30T17:00:00Z", registeredCount: 42 },
    ],
    facilities: [
      { id: 5, name: "Badminton Court 1", categoryName: "Sports", status: "ACTIVE", location: "Clubhouse Level 2" },
    ],
  };
}

export async function attachResidentBackend(page: Page, state: ResidentMockState): Promise<void> {
  await attachPortalApiMock(page, RESIDENT_USER, ({ route, path, method }) => {
    if (path === "/events" && method === "GET") return route.fulfill({ status: 200, json: state.events });
    if (path === "/resource-booking/resources" && method === "GET") return route.fulfill({ status: 200, json: state.facilities });
    if (path === "/v1/notices" && method === "GET") return route.fulfill({ status: 200, json: state.notices });
    const ackMatch = path.match(/^\/v1\/notices\/(\d+)\/acknowledge$/);
    if (ackMatch && method === "POST") {
      const n = state.notices.find((x) => x.id === Number(ackMatch[1]));
      if (n) n.acknowledged = true;
      return route.fulfill({ status: 200, json: n ?? { ok: true } });
    }
    return undefined;
  });
}
