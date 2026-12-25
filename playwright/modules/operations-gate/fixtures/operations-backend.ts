import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const OPERATIONS_USER: MockUserProfile = {
  userId: 1007,
  email: "guard@portal.test",
  fullName: "Ramesh Guard",
  role: "SECURITY_HEAD",
  roles: ["SECURITY_HEAD", "ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["Manage Gate", "View Visitors", "View Admin", "View Guards", "Manage Guards", "View Parking", "Manage Parking"],
  enabledModules: ["VISITORS", "GUARDS", "PARKING", "BOOKINGS"],
};

export interface OperationsMockState {
  nextId: number;
  passes: any[];
  parcels: any[];
  watchlist: any[];
  cards: any[];
}

export function createInitialOperationsState(): OperationsMockState {
  const now = new Date().toISOString();
  return {
    nextId: 50,
    passes: [
      { id: 1, visitorName: "Plumber Ganesh", flatNumber: "B-202", passCode: "VP-104", passType: "GUEST", status: "CHECKED_IN", checkedInAt: now, createdAt: now },
    ],
    parcels: [],
    watchlist: [{ id: 1, name: "Unverified Solicitor", reason: "Unauthorized leafleting", status: "ACTIVE" }],
    cards: [{ id: 1, cardNumber: "RFID-101", flatNo: "A-101", status: "ACTIVE" }],
  };
}

export async function attachOperationsBackend(page: Page, state: OperationsMockState): Promise<void> {
  await attachPortalApiMock(page, OPERATIONS_USER, ({ route, path, method, body }) => {
    if (path === "/visitors/today" && method === "GET") return route.fulfill({ status: 200, json: state.passes });
    if (path === "/visitors/active" && method === "GET") {
      return route.fulfill({ status: 200, json: state.passes.filter((p) => p.status === "CHECKED_IN") });
    }
    if (path === "/visitors/walk-in" && method === "POST") {
      const created = { id: ++state.nextId, ...body, passCode: `VP-${state.nextId}`, status: "CHECKED_IN", checkedInAt: new Date().toISOString(), createdAt: new Date().toISOString() };
      state.passes.unshift(created);
      return route.fulfill({ status: 200, json: created });
    }
    const checkOutMatch = path.match(/^\/visitors\/(\d+)\/check-out$/);
    if (checkOutMatch && method === "PUT") {
      const pass = state.passes.find((p) => p.id === Number(checkOutMatch[1]));
      if (pass) {
        pass.status = "CHECKED_OUT";
        pass.checkedOutAt = new Date().toISOString();
      }
      return route.fulfill({ status: 200, json: pass });
    }
    if (path === "/parcels/pending" && method === "GET") return route.fulfill({ status: 200, json: state.parcels });
    if (path === "/parcels/receive" && method === "POST") {
      const parcel = { id: ++state.nextId, ...body, status: "PENDING_PICKUP", receivedAt: new Date().toISOString() };
      state.parcels.unshift(parcel);
      return route.fulfill({ status: 200, json: parcel });
    }
    const ackMatch = path.match(/^\/parcels\/(\d+)\/acknowledge$/);
    if (ackMatch && method === "POST") {
      const id = Number(ackMatch[1]);
      const parcel = state.parcels.find((p) => p.id === id);
      state.parcels = state.parcels.filter((p) => p.id !== id);
      return route.fulfill({ status: 200, json: { ...(parcel || {}), status: "COLLECTED" } });
    }
    if (path === "/v1/access/turnstiles/verifier-status" && method === "GET") {
      return route.fulfill({ status: 200, json: { status: "ONLINE", activeTerminals: 4 } });
    }
    if (path === "/parking/anpr/summary" && method === "GET") {
      return route.fulfill({ status: 200, json: { totalEventsToday: 184, pendingAlerts: 1, recognizedPlates: 183 } });
    }
    if (path === "/child-security/exit/dashboard" && method === "GET") {
      return route.fulfill({ status: 200, json: { pendingCount: 2, activeExitRequests: [] } });
    }
    if (path === "/emergency/sos/trigger" && method === "POST") {
      return route.fulfill({
        status: 201,
        json: { id: ++state.nextId, emergencyType: body.emergencyType, location: body.location, status: "DISPATCHED" },
      });
    }
    if (path === "/security/watchlist" && method === "GET") return route.fulfill({ status: 200, json: state.watchlist });
    if (path === "/security/watchlist" && method === "POST") {
      const entry = { id: ++state.nextId, ...body, status: "ACTIVE" };
      state.watchlist.unshift(entry);
      return route.fulfill({ status: 201, json: entry });
    }
    if (path === "/access/cards" && method === "GET") return route.fulfill({ status: 200, json: state.cards });
    if (path === "/access/cards" && method === "POST") {
      const card = { id: ++state.nextId, ...body, status: "ACTIVE" };
      state.cards.unshift(card);
      return route.fulfill({ status: 201, json: card });
    }
    return undefined;
  });
}
