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
  currentPlayer: any;
  auctionPlayers: any[];
  auctionTeams: any[];
  referees: any[];
  sponsors: any[];
  merchandise: any[];
  deposits: any[];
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
    currentPlayer: { id: 91, playerName: "Siddharth Menon", currentBid: 250, basePrice: 200 },
    auctionPlayers: [{ id: 91, playerName: "Siddharth Menon", currentBid: 250 }],
    auctionTeams: [{ id: 1, teamName: "Oakridge Strikers", remainingPurse: 4500 }],
    referees: [{ id: 1, name: "Anil Kumar", sport: "BADMINTON" }],
    sponsors: [{ id: 1, name: "Deccan Sports Co", tier: "GOLD" }],
    merchandise: [{ id: 1, name: "Club Match Jersey", price: 599 }],
    deposits: [{ id: 1, memberName: "Block B Captain", reason: "Kit Deposit", amount: 1500, status: "HELD" }],
  };
}

export async function attachSportsBackend(page: Page, state: SportsMockState): Promise<void> {
  let seq = 100;
  await attachPortalApiMock(page, SPORTS_USER, ({ route, path, method, body }) => {
    if (path === "/tournaments/community" && method === "GET") return route.fulfill({ status: 200, json: state.tournaments });
    if (path === "/sports/vendor/coaching/coaches") return route.fulfill({ status: 200, json: state.coaches });
    if (path === "/sports/vendor/coaching/batches") return route.fulfill({ status: 200, json: state.batches });
    if (path === "/sports/trainers") return route.fulfill({ status: 200, json: state.coaches });
    if (/^\/auction\/live\/\d+\/current-player$/.test(path)) return route.fulfill({ status: 200, json: state.currentPlayer });
    if (/^\/auction\/live\/\d+\/players$/.test(path)) return route.fulfill({ status: 200, json: state.auctionPlayers });
    if (/^\/auction\/live\/\d+\/teams$/.test(path)) return route.fulfill({ status: 200, json: state.auctionTeams });
    if (path === "/auction/live/bid" && method === "POST") {
      state.currentPlayer = { ...state.currentPlayer, currentBid: Number(body.amount || state.currentPlayer.currentBid + 50) };
      return route.fulfill({ status: 200, json: state.currentPlayer });
    }
    if (path === "/sports-ops/referees" && method === "GET") return route.fulfill({ status: 200, json: state.referees });
    if (path === "/sports-ops/referees" && method === "POST") {
      const ref = { id: ++seq, ...body };
      state.referees.unshift(ref);
      return route.fulfill({ status: 201, json: ref });
    }
    if (path === "/sports-ops/sponsors" && method === "GET") return route.fulfill({ status: 200, json: state.sponsors });
    if (path === "/sports-ops/sponsors" && method === "POST") {
      const sp = { id: ++seq, ...body };
      state.sponsors.unshift(sp);
      return route.fulfill({ status: 201, json: sp });
    }
    if (path === "/sports-ops/merchandise" && method === "GET") return route.fulfill({ status: 200, json: state.merchandise });
    if (path === "/sports-ops/deposits" && method === "GET") return route.fulfill({ status: 200, json: state.deposits });
    return undefined;
  });
}
