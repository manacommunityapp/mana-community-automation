import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const STANDALONE_USER: MockUserProfile = {
  userId: 9001,
  email: "openuser@mana.test",
  fullName: "Priya Reddy",
  role: "MEMBER",
  roles: ["MEMBER"],
  communityId: null,
  communityName: null,
  permissions: [],
  enabledModules: [],
};

export const LINKED_RESIDENT_USER: MockUserProfile = {
  userId: 1001,
  email: "resident@mana.test",
  fullName: "Aarav Sharma",
  role: "MEMBER",
  roles: ["MEMBER"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: [
    "View Events",
    "Register Event",
    "View Resource Booking",
    "View Marketplace",
    "View Tickets",
    "Create Ticket",
  ],
  enabledModules: ["EVENTS", "BOOKINGS", "MARKETPLACE", "HELPDESK", "NOTICES", "FRESH", "SOCIAL_CIRCLES"],
};

export interface OpenPlatformMockState {
  nextId: number;
  publicListings: Array<{
    id: string;
    communityId: number | null;
    module: string;
    title: string;
    subtitle: string;
    description: string;
    tags: string[];
  }>;
  invitations: Array<{
    id: number;
    circleId: number;
    circleName: string;
    status: string;
    expiresAt: string;
  }>;
  circles: Array<{
    circleId: number;
    communityId: number;
    name: string;
    role: string;
    isExternal: boolean;
    status: string;
  }>;
  freshOrders: Array<Record<string, unknown>>;
  openPlaySessions: Array<{
    sessionId: number;
    sport: string;
    skillLevel: string;
    sessionDate: string;
    startTime: string;
    status: string;
    confirmed: boolean;
  }>;
  joinRequests: Array<{
    id: number;
    communityId: number;
    communityName: string;
    flatNo: string;
    block?: string;
    note?: string;
    status: string;
    reason?: string;
  }>;
  addresses: Array<{
    id: number;
    label: string;
    addressType: string;
    addressLine1: string;
    area?: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }>;
  schools: Array<{
    id: number;
    code: string;
    name: string;
    institutionType: string;
    board: string;
    address: string;
    micrositePath: string;
    applyPath: string;
  }>;
  designers: Array<{
    providerId: number;
    businessName: string;
    specialization: string;
    area: string;
    city: string;
  }>;
}

export function createInitialOpenPlatformState(): OpenPlatformMockState {
  return {
    nextId: 500,
    publicListings: [
      {
        id: "101",
        communityId: 1,
        module: "SPORTS",
        title: "Saturday Badminton Open Play",
        subtitle: "Miyapur, Hyderabad",
        description: "Open to external intermediate players. 2 slots left.",
        tags: ["badminton", "miyapur", "hyderabad"],
      },
      {
        id: "202",
        communityId: 2,
        module: "FRESH_PRODUCT",
        title: "Organic Alphonso Mangoes",
        subtitle: "Nizampet, Hyderabad",
        description: "Farm direct harvest box deliverable in serviceable zones.",
        tags: ["fresh", "mangoes", "hyderabad"],
      },
    ],
    invitations: [
      {
        id: 77,
        circleId: 301,
        circleName: "Miyapur Ladies Kitty Circle",
        status: "PENDING",
        expiresAt: "2026-12-31T23:59:59Z",
      },
    ],
    circles: [
      {
        circleId: 210,
        communityId: 2,
        name: "Nizampet Weekend Runners",
        role: "MEMBER",
        isExternal: true,
        status: "ACTIVE",
      },
    ],
    freshOrders: [
      { orderId: 801, orderNumber: "FRSH-OPEN-801", status: "DELIVERED" },
    ],
    openPlaySessions: [
      {
        sessionId: 401,
        sport: "Badminton",
        skillLevel: "Intermediate",
        sessionDate: "2026-12-30",
        startTime: "07:00",
        status: "OPEN",
        confirmed: true,
      },
    ],
    joinRequests: [],
    addresses: [],
    schools: [
      {
        id: 11,
        code: "OAK-HYD",
        name: "Oakwood International School",
        institutionType: "SCHOOL",
        board: "CBSE",
        address: "Miyapur, Hyderabad",
        micrositePath: "/education/school/OAK-HYD",
        applyPath: "/education/apply/OAK-HYD",
      },
      {
        id: 12,
        code: "BLR-HIGH",
        name: "Garden Valley High",
        institutionType: "SCHOOL",
        board: "ICSE",
        address: "Whitefield, Bengaluru",
        micrositePath: "/education/school/BLR-HIGH",
        applyPath: "/education/apply/BLR-HIGH",
      },
    ],
    designers: [
      {
        providerId: 31,
        businessName: "Studio Vastu Interiors",
        specialization: "Turnkey Homes",
        area: "Miyapur",
        city: "Hyderabad",
      },
      {
        providerId: 32,
        businessName: "Deccan Craft Living",
        specialization: "Modular Kitchens",
        area: "Gachibowli",
        city: "Hyderabad",
      },
    ],
  };
}

export async function attachPublicExploreMock(
  page: Page,
  state: OpenPlatformMockState,
): Promise<void> {
  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, "");

    if (path === "/users/me" || path === "/v1/auth/me") {
      return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
    }
    if (path === "/public/v1/explore/nearby") {
      const type = (url.searchParams.get("type") || "").trim().toUpperCase();
      const rows = state.publicListings.filter((item) => !type || item.module.toUpperCase() === type);
      return route.fulfill({ status: 200, json: { results: rows, total: rows.length } });
    }
    if (path === "/public/v1/explore") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      const city = (url.searchParams.get("city") || "").trim().toLowerCase();
      const area = (url.searchParams.get("area") || "").trim().toLowerCase();
      const type = (url.searchParams.get("type") || "").trim().toUpperCase();
      const results = state.publicListings.filter((item) => {
        if (type && item.module !== type) return false;
        const haystack = `${item.title} ${item.subtitle} ${item.description} ${item.tags.join(" ")}`.toLowerCase();
        if (q && !haystack.includes(q)) return false;
        if (city && !haystack.includes(city)) return false;
        if (area && !haystack.includes(area)) return false;
        return true;
      });
      return route.fulfill({ status: 200, json: { results, total: results.length } });
    }
    const detailMatch = path.match(/^\/public\/v1\/explore\/listings\/(\d+)$/);
    if (detailMatch) {
      const found = state.publicListings.find((i) => i.id === detailMatch[1]);
      if (!found) return route.fulfill({ status: 404, json: { message: "Not found" } });
      return route.fulfill({ status: 200, json: found });
    }
    return route.fulfill({ status: 401, json: { message: "Unauthorized" } });
  });
}

export async function attachOpenPlatformBackend(
  page: Page,
  user: MockUserProfile,
  state: OpenPlatformMockState,
): Promise<void> {
  await attachPortalApiMock(page, user, ({ route, path, url, method, body }) => {
    // Public Explore
    if (path === "/public/v1/explore" && method === "GET") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      const city = (url.searchParams.get("city") || "").trim().toLowerCase();
      const area = (url.searchParams.get("area") || "").trim().toLowerCase();
      const type = (url.searchParams.get("type") || "").trim().toUpperCase();
      const results = state.publicListings.filter((item) => {
        if (type && item.module !== type) return false;
        const haystack = `${item.title} ${item.subtitle} ${item.description} ${item.tags.join(" ")}`.toLowerCase();
        if (q && !haystack.includes(q)) return false;
        if (city && !haystack.includes(city)) return false;
        if (area && !haystack.includes(area)) return false;
        return true;
      });
      return route.fulfill({ status: 200, json: { results, total: results.length } });
    }

    // Social Hub Invitations & Personal Circle creation
    if (path === "/v1/social/circles" && method === "POST") {
      const name = String(body.name || "").trim();
      if (name.length < 2) {
        return route.fulfill({ status: 400, json: { message: "Circle name must be between 2 and 150 characters" } });
      }
      const created = {
        circleId: ++state.nextId,
        communityId: user.communityId ?? null,
        name,
        role: "OWNER",
        isExternal: false,
        status: "ACTIVE",
      };
      state.circles.unshift(created as typeof state.circles[number]);
      return route.fulfill({ status: 201, json: { id: created.circleId, ...created } });
    }
    if (path === "/v1/social/invitations" && method === "GET") {
      return route.fulfill({ status: 200, json: state.invitations.filter((i) => i.status === "PENDING") });
    }
    if (path === "/v1/social/invitations/accept" && method === "POST") {
      const token = String(body.inviteToken || "").trim();
      if (token !== "VALID-KITTY-TOKEN") {
        return route.fulfill({ status: 400, json: { message: "Invalid invitation token" } });
      }
      const inv = state.invitations.find((i) => i.status === "PENDING");
      if (inv) {
        inv.status = "ACCEPTED";
        state.circles.push({
          circleId: inv.circleId,
          communityId: 2,
          name: inv.circleName,
          role: "MEMBER",
          isExternal: true,
          status: "ACTIVE",
        });
      }
      return route.fulfill({ status: 200, json: inv ?? { status: "ACCEPTED" } });
    }

    // My Mana personal endpoints
    if (path === "/v1/me/profile" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          userId: user.userId,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          hasResidentialCommunity: Boolean(user.communityId),
          communityId: user.communityId ?? null,
          communityName: user.communityName ?? null,
        },
      });
    }
    if (path === "/v1/me/memberships" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          hasResidentialCommunity: Boolean(user.communityId),
          residentialCommunities: user.communityId
            ? [{ id: user.communityId, name: user.communityName || "Community", role: user.role, status: "ACTIVE" }]
            : [],
          socialCircles: state.circles,
        },
      });
    }
    if (path === "/v1/me/activity" && method === "GET") {
      const pending = state.invitations.filter((i) => i.status === "PENDING");
      return route.fulfill({
        status: 200,
        json: {
          counts: {
            pendingInvitations: pending.length,
            activeCircles: state.circles.length,
            freshOrders: state.freshOrders.length,
            openPlaySessions: state.openPlaySessions.length,
            savedAddresses: state.addresses.length,
          },
          pendingInvitations: pending,
          freshOrders: state.freshOrders,
          openPlaySessions: state.openPlaySessions,
        },
      });
    }

    // Join society by invite code
    if (path === "/communities/join-requests/mine" && method === "GET") {
      return route.fulfill({ status: 200, json: state.joinRequests });
    }
    if (path === "/communities/join" && method === "POST") {
      const code = String(body.inviteCode || "").trim().toUpperCase();
      if (code !== "OAK-2026") {
        return route.fulfill({
          status: 400,
          json: { message: "No society has that invite code. Check it with your society office." },
        });
      }
      const created = {
        id: ++state.nextId,
        communityId: 1,
        communityName: "Oakridge Residency",
        flatNo: String(body.flatNo || ""),
        block: body.block ? String(body.block) : undefined,
        note: body.note ? String(body.note) : undefined,
        status: "PENDING",
      };
      state.joinRequests.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    const withdrawMatch = path.match(/^\/communities\/join-requests\/(\d+)\/withdraw$/);
    if (withdrawMatch && method === "POST") {
      const id = Number(withdrawMatch[1]);
      const found = state.joinRequests.find((jr) => jr.id === id);
      if (found) found.status = "WITHDRAWN";
      return route.fulfill({ status: 204, body: "" });
    }

    // Personal Fresh serviceability & zone catalog (no communityId required)
    if (path === "/v1/fresh/storefront/check-location" && method === "GET") {
      const pin = (url.searchParams.get("postalCode") || "").trim();
      if (pin === "500049") {
        return route.fulfill({
          status: 200,
          json: {
            isServiceable: true,
            postalCode: pin,
            cityName: "Hyderabad",
            zoneName: "Miyapur Zone",
            serviceZoneId: 42,
            minOrderAmount: 199,
            deliveryFee: 25,
            estimatedDeliveryMinutes: 45,
          },
        });
      }
      return route.fulfill({
        status: 200,
        json: {
          isServiceable: false,
          postalCode: pin,
          message: `Mana Fresh delivery is not yet available for PIN ${pin}.`,
        },
      });
    }
    if (path === "/v1/fresh/storefront/catalog" && method === "GET") {
      const pin = (url.searchParams.get("postalCode") || "").trim();
      return route.fulfill({
        status: 200,
        json: pin === "500049" ? [{ id: 501, name: "Farm Fresh Tomatoes", sellingPrice: 48, category: "VEGETABLES" }] : [],
      });
    }

    // Personal saved addresses
    if (path === "/v1/me/addresses" && method === "GET") {
      return route.fulfill({ status: 200, json: state.addresses });
    }
    if (path === "/v1/me/addresses" && method === "POST") {
      if (body.isDefault) {
        state.addresses.forEach((a) => { a.isDefault = false; });
      }
      const created = {
        id: ++state.nextId,
        label: String(body.label || "HOME").toUpperCase(),
        addressType: String(body.addressType || "INDEPENDENT_HOUSE"),
        addressLine1: String(body.addressLine1 || ""),
        area: body.area ? String(body.area) : undefined,
        city: String(body.city || ""),
        state: String(body.state || ""),
        pincode: String(body.pincode || ""),
        isDefault: Boolean(body.isDefault),
      };
      state.addresses.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    const defMatch = path.match(/^\/v1\/me\/addresses\/(\d+)\/default$/);
    if (defMatch && method === "PUT") {
      const id = Number(defMatch[1]);
      state.addresses.forEach((a) => { a.isDefault = a.id === id; });
      const found = state.addresses.find((a) => a.id === id);
      return route.fulfill({ status: found ? 200 : 404, json: found ?? { message: "Not found" } });
    }
    const delMatch = path.match(/^\/v1\/me\/addresses\/(\d+)$/);
    if (delMatch && method === "DELETE") {
      const id = Number(delMatch[1]);
      state.addresses = state.addresses.filter((a) => a.id !== id);
      return route.fulfill({ status: 204, body: "" });
    }

    // Money & Services
    if (path === "/v1/personal-finance/dashboard" && method === "GET") {
      return route.fulfill({ status: 200, json: { netWorth: 485000 } });
    }
    if (path === "/v1/gold/price" && method === "GET") {
      return route.fulfill({ status: 200, json: { pricePerGram: 7850 } });
    }
    if (path === "/v1/recharge/operators" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ code: "JIO" }, { code: "AIRTEL" }, { code: "VI" }] });
    }
    if (path === "/v1/fd/products" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ id: 1, bank: "HDFC" }, { id: 2, bank: "ICICI" }] });
    }
    if (path === "/education/public/institutions" && method === "GET") {
      const city = (url.searchParams.get("city") || "").trim().toLowerCase();
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      const rows = state.schools.filter((s) => {
        if (city && !s.address.toLowerCase().includes(city)) return false;
        if (q && !`${s.name} ${s.board} ${s.code} ${s.address}`.toLowerCase().includes(q)) return false;
        return true;
      });
      return route.fulfill({ status: 200, json: rows });
    }
    const enquiryMatch = path.match(/^\/education\/public\/institutions\/([^/]+)\/enquiries$/);
    if (enquiryMatch && method === "POST") {
      const code = decodeURIComponent(enquiryMatch[1]);
      const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
      if (!body.applicantName) {
        return route.fulfill({ status: 400, json: { message: "applicantName is required" } });
      }
      return route.fulfill({
        status: 201,
        json: {
          enquiry_code: `PUB-${code.toUpperCase()}-ABC123`,
          applicantName: body.applicantName,
          status: "NEW",
        },
      });
    }
    const certVerifyMatch = path.match(/^\/education\/certificates\/verify\/([^/]+)$/);
    if (certVerifyMatch && method === "GET") {
      const token = decodeURIComponent(certVerifyMatch[1]);
      if (token === "CERT-VALID-2026") {
        return route.fulfill({
          status: 200,
          json: { valid: true, studentName: "Ananya Reddy", certificateType: "BONAFIDE" },
        });
      }
      return route.fulfill({ status: 404, json: { valid: false, message: "Certificate token not found" } });
    }
    if (path === "/education/parents/me/children" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: [
          {
            student_id: 12,
            institution_id: 11,
            institution_name: "Oakwood International School",
            branch_name: "Miyapur Campus",
            given_name: "Ananya",
            family_name: "Reddy",
            relationship: "MOTHER",
            status: "ADMITTED",
          },
        ],
      });
    }
    if (path === "/education/parents/me/inbox" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: [
          {
            id: 901,
            student_id: 12,
            institution_name: "Oakwood International School",
            subject: "PTM scheduled for Friday",
            body: "Please join between 9:30 AM and 11:00 AM.",
          },
        ],
      });
    }
    if (path === "/education/parents/me/children/12/attendance" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: [{ id: 1, attendance_date: "2026-12-27", status: "PRESENT" }],
      });
    }
    if (path === "/education/parents/me/children/12/academics" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: [
          {
            id: 1,
            title: "Mathematics Term 1",
            course_name: "Mathematics",
            academic_year: "2026-27",
            grade: "A+",
          },
        ],
      });
    }
    if (path === "/education/parents/me/children/12/fees" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          invoices: [
            {
              id: 301,
              academic_year: "2026-27 Term 1",
              net_amount: 25000,
              paid_amount: 25000,
              status: "PAID",
            },
          ],
          payments: [
            {
              id: 401,
              amount: 25000,
              method: "UPI",
              reference: "UPI-SCH-2026-401",
              status: "VERIFIED",
            },
          ],
        },
      });
    }
    if (path === "/service-platform/interiors/designers" && method === "GET") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      const rows = state.designers.filter((d) =>
        !q || `${d.businessName} ${d.specialization} ${d.area} ${d.city}`.toLowerCase().includes(q),
      );
      return route.fulfill({ status: 200, json: rows });
    }

    // Resident account workspace list
    if (path === "/auth/communities" && method === "GET") {
      return route.fulfill({
        status: 200,
        json: {
          communities: user.communityId
            ? [{ communityId: user.communityId, communityName: user.communityName, roles: user.roles }]
            : [],
        },
      });
    }

    return undefined;
  });
}
