import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const SPORTS_USER: MockUserProfile = {
  userId: 1004,
  email: "sports@portal.test",
  fullName: "Vikram Coach",
  role: "SPORTS_ADMIN",
  roles: ["SPORTS_ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Sports Main", "Create/Edit Sports Main", "View Sports Menu", "View Event Registrations"],
  enabledModules: ["SPORTS"],
};

export interface SportsMockState {
  tournaments: any[];
  coaches: any[];
  batches: any[];
}

export function createInitialSportsState(): SportsMockState {
  return {
    tournaments: [
      {
        id: 1,
        name: "Oakridge Winter Badminton Open",
        registrationStatus: "OPEN",
        eventDateStart: "2027-01-15",
        eventDateEnd: "2027-01-17",
        description: "Inter-block singles and doubles championship",
        sportsEvents: [
          { id: 11, name: "Men Singles", sport: { name: "Badminton" }, venue: { name: "Indoor Court 1" }, registeredCount: 16, maxParticipants: 32, status: "OPEN" },
        ],
      },
    ],
    coaches: [{ id: 1, fullName: "Saina Patel", specialization: "Badminton", status: "APPROVED" }],
    batches: [{ id: 1, name: "Morning Junior Shuttle", sport: "Badminton", capacity: 20, enrolledCount: 14 }],
  };
}

export async function attachSportsBackend(page: Page, state: SportsMockState): Promise<void> {
  await attachPortalApiMock(page, SPORTS_USER, ({ route, path, method }) => {
    if (path === "/tournaments/community" && method === "GET") return route.fulfill({ status: 200, json: state.tournaments });
    if (path === "/sports/vendor/coaching/coaches") return route.fulfill({ status: 200, json: state.coaches });
    if (path === "/sports/vendor/coaching/batches") return route.fulfill({ status: 200, json: state.batches });
    if (path === "/sports/trainers") return route.fulfill({ status: 200, json: state.coaches });
    return undefined;
  });
}
