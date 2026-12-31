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
    "Register Event",
    "View Resource Booking",
    "Create Resource Booking",
    "View Marketplace",
    "View Tickets",
    "Create Ticket",
  ],
  enabledModules: ["EVENTS", "BOOKINGS", "MARKETPLACE", "HELPDESK", "NOTICES", "PROCUREMENT", "FRESH", "SOCIAL_CIRCLES"],
};

export interface ResidentMockState {
  nextId: number;
  notices: any[];
  events: any[];
  facilities: any[];
  freshProducts: any[];
  freshOrders: any[];
  tickets: any[];
  posts: any[];
  jewellers: any[];
  designers: any[];
  mealPlans: any[];
  diningEvents: any[];
  pets: any[];
  vehicles: any[];
  kittyCircles: any[];
  walletBalance: number;
  vouchers: any[];
  buses: any[];
  wellnessProfile: { dailyCalorieGoal: number; dailyStepGoal: number };
  wellnessPlans: any[];
  properties: any[];
  nocs: any[];
  documents: any[];
  towers: any[];
  aiInsights: any[];
  splits: any[];
  evChargers: any[];
  policies: any[];
  kycStatus: any | null;
}

export function createInitialResidentState(): ResidentMockState {
  return {
    nextId: 100,
    notices: [
      { id: 10, title: "Monsoon Basement Inspection", content: "Please keep B1 slots clear Monday 9-11 AM.", priority: "HIGH", pinned: true, requiresAcknowledgement: true, acknowledged: false, createdAt: "2026-12-23T08:00:00Z" },
    ],
    events: [
      { id: 1, title: "Winter Community Carnival", category: "CULTURAL", location: "Central Lawn", startDate: "2026-12-30T17:00:00Z", registeredCount: 42 },
    ],
    facilities: [
      { id: 5, name: "Badminton Court 1", categoryName: "Sports", status: "ACTIVE", location: "Clubhouse Level 2" },
    ],
    freshProducts: [
      { id: 1, name: "Farm Fresh Idli Batter", freshCategory: "FRESH_BATTERS", unit: "1 kg", packSize: "1 kg", price: 85, stock: 20, availableStock: 20, inStock: true },
    ],
    freshOrders: [],
    tickets: [
      { id: 1, ticketNumber: "HD-301", subject: "Corridor bulb flicker", description: "Floor 3 lobby bulb flickering", category: "ELECTRICAL", priority: "MEDIUM", status: "OPEN", locationArea: "Tower A Floor 3" },
    ],
    posts: [
      { id: 1, title: "Weekend Cycling Club", content: "Meeting at Main Gate at 6:30 AM.", authorName: "Aarav Sharma", likesCount: 4, createdAt: "2026-12-24T09:00:00Z" },
    ],
    jewellers: [
      { id: 1, businessName: "Deccan Hallmarks Jewellers", city: "Hyderabad", specialties: "22K BIS Gold & Silver", verified: true },
    ],
    designers: [
      { id: 10, providerId: 10, businessName: "Studio Vastu Interiors", specialty: "Turnkey Apartment Fitout", city: "Hyderabad" },
    ],
    mealPlans: [
      { id: 1, title: "Home-Style South Tiffin", kitchenName: "Annapurna Kitchen", price: 2400, mealType: "Breakfast & Lunch" },
    ],
    diningEvents: [
      { id: 1, title: "Sunday Millet Brunch", venue: "Oakridge Clubhouse", eventDate: "2026-12-28" },
    ],
    pets: [
      { id: 1, name: "Bruno", species: "Dog", breed: "Golden Retriever", vaccinated: true },
    ],
    vehicles: [
      { id: 1, plateNumber: "TS09CD4567", make: "Hyundai", model: "Creta", vehicleType: "CAR" },
    ],
    kittyCircles: [
      { id: 1, circleName: "Block A Festive Kitty", currentMembersCount: 12, status: "ACTIVE" },
    ],
    walletBalance: 1200,
    vouchers: [
      { id: 1, code: "FRESH50", title: "Fresh Basket ₹50 Off", discountValue: 50 },
    ],
    buses: [
      { id: 1, busNumber: "BUS-04", routeName: "Jubilee Hills Express", status: "ON_ROUTE" },
    ],
    wellnessProfile: { dailyCalorieGoal: 2100, dailyStepGoal: 9000 },
    wellnessPlans: [
      {
        id: 1,
        planType: "ORGANIC_GREENS",
        displayName: "Organic Greens & Sprouts Box",
        name: "Organic Greens & Sprouts Box",
        description: "Farm-fresh Mon-Sat morning greens box",
        price: 699,
        pricePerMonth: 699,
        pricePerDelivery: 58,
        deliveriesPerMonth: 12,
        intervalDays: 7,
        includedFeatures: ["Dietitian curated macros"],
      },
    ],
    properties: [
      {
        id: "flat-101",
        unitNumber: "A-1204",
        tower: "Tower A",
        floor: 12,
        carpetAreaSqFt: 1650,
        configuration: "3BHK",
        ownershipType: "OWNER_OCCUPIED",
      },
    ],
    nocs: [
      {
        id: "noc-1",
        unitNumber: "A-1204",
        residentName: "Aarav Sharma",
        type: "MOVE_IN",
        scheduledDate: "2026-12-20",
        status: "APPROVED",
      },
    ],
    documents: [
      { id: "doc-1", title: "Sale Deed — A-1204", category: "SALE_DEED", lastUpdated: "2026-11-10" },
    ],
    towers: [
      { tower: "Tower A", totalFloors: 14, totalUnits: 56, occupiedCount: 42, rentedCount: 10, vacantCount: 4 },
    ],
    aiInsights: [
      {
        id: "ai-1",
        type: "YIELD",
        title: "Strong Rental Demand in Tower A",
        insight: "3BHK rental yield stands at 4.2% this quarter.",
        recommendation: "Consider 11-month corporate lease renewal.",
        confidenceScore: 91,
      },
    ],
    splits: [
      { id: "sp-1", title: "Clubhouse Dinner", total_amount: 1600, pending_amount: 800, status: "PENDING" },
    ],
    evChargers: [
      { id: 1, name: "Basement B1 Charger 1", status: "AVAILABLE", powerKw: 22 },
    ],
    policies: [
      { id: 1, policyNumber: "POL-9901", providerName: "HDFC Ergo Home", status: "ACTIVE" },
    ],
    kycStatus: null,
  };
}

export async function attachResidentBackend(page: Page, state: ResidentMockState): Promise<void> {
  await attachPortalApiMock(page, RESIDENT_USER, ({ route, path, method, body }) => {
    if (path === "/events" && method === "GET") return route.fulfill({ status: 200, json: state.events });
    if (path === "/events/registrations/my") return route.fulfill({ status: 200, json: [] });
    if (path === "/resource-booking/resources" && method === "GET") return route.fulfill({ status: 200, json: state.facilities });
    if (path === "/v1/notices" && method === "GET") return route.fulfill({ status: 200, json: state.notices });
    const ackMatch = path.match(/^\/v1\/notices\/(\d+)\/acknowledge$/);
    if (ackMatch && method === "POST") {
      const n = state.notices.find((x) => x.id === Number(ackMatch[1]));
      if (n) n.acknowledged = true;
      return route.fulfill({ status: 200, json: n ?? { ok: true } });
    }
    if (path === "/v1/fresh/serviceability" && method === "GET") {
      return route.fulfill({ status: 200, json: { isServiceable: true, serviceable: true, cityName: "Hyderabad", zoneName: "West Zone", deliveryFee: 0, freeDeliveryAbove: 199 } });
    }
    if ((path === "/v1/fresh/products" || path === "/v1/fresh/storefront/catalog") && method === "GET") {
      return route.fulfill({ status: 200, json: state.freshProducts.map((p: any) => ({ sku: p.sku || `FRESH-${p.id}`, variants: [], ...p })) });
    }
    if ((path === "/v1/fresh/orders" || path === "/v1/fresh/storefront/orders") && method === "GET") return route.fulfill({ status: 200, json: state.freshOrders });
    if ((path === "/v1/fresh/orders" || path === "/v1/fresh/storefront/checkout") && method === "POST") {
      const ord = { id: ++state.nextId, orderNumber: `FR-${state.nextId}`, handoverOtp: "4821", status: "PLACED", totalAmount: 85, deliverySlot: body.deliverySlot || "MORNING_6_8AM" };
      state.freshOrders.unshift(ord);
      return route.fulfill({ status: 201, json: ord });
    }
    if (path.startsWith("/helpdesk/my") || (path.startsWith("/helpdesk") && method === "GET")) {
      return route.fulfill({ status: 200, json: { content: state.tickets, totalElements: state.tickets.length, totalPages: 1, number: 0, size: 10 } });
    }
    if (path === "/helpdesk" && method === "POST") {
      const t = { id: ++state.nextId, ticketNumber: `HD-${state.nextId}`, ...body, status: "OPEN" };
      state.tickets.unshift(t);
      return route.fulfill({ status: 201, json: t });
    }
    if (path === "/posts" && method === "GET") {
      return route.fulfill({ status: 200, json: { content: state.posts, totalElements: state.posts.length, totalPages: 1, number: 0, size: 20 } });
    }
    if (path === "/posts" && method === "POST") {
      const p = { id: ++state.nextId, ...body, authorName: "Aarav Sharma", likesCount: 0, createdAt: new Date().toISOString() };
      state.posts.unshift(p);
      return route.fulfill({ status: 201, json: p });
    }
    if (path === "/v1/inter-community/feed") return route.fulfill({ status: 200, json: { content: [], totalElements: 0, totalPages: 0 } });
    if (path === "/social/groups") return route.fulfill({ status: 200, json: [] });
    if (path === "/chat/conversations") return route.fulfill({ status: 200, json: [] });
    if (path === "/jewellery/vendors/nearby" && method === "GET") return route.fulfill({ status: 200, json: state.jewellers });
    if (path === "/service-platform/interiors/designers" && method === "GET") return route.fulfill({ status: 200, json: state.designers });
    if (/^\/service-platform\/interiors\/designers\/\d+\/save$/.test(path) && method === "POST") return route.fulfill({ status: 200, json: { saved: true } });
    if (path === "/food/meal-plans" && method === "GET") return route.fulfill({ status: 200, json: state.mealPlans });
    if (path === "/food/subscriptions" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body } });
    if (path === "/food/dining/events" && method === "GET") return route.fulfill({ status: 200, json: state.diningEvents });
    if (path === "/pets/mine" && method === "GET") return route.fulfill({ status: 200, json: state.pets });
    if (path === "/vehicle-care/vehicles" && method === "GET") return route.fulfill({ status: 200, json: state.vehicles });
    if (path === "/vehicle-care/vehicles" && method === "POST") {
      const v = { id: ++state.nextId, ...body };
      state.vehicles.unshift(v);
      return route.fulfill({ status: 201, json: v });
    }
    if (path === "/v1/kitty-circles/my" && method === "GET") {
      return route.fulfill({ status: 200, json: { content: state.kittyCircles, totalElements: state.kittyCircles.length, totalPages: 1, number: 0, size: 20 } });
    }
    if (path === "/v1/kitty-circles/discover" && method === "GET") {
      return route.fulfill({ status: 200, json: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 } });
    }
    if (path === "/v1/kitty-circles" && method === "POST") {
      const c = { id: ++state.nextId, ...body, currentMembersCount: 1, status: "ACTIVE" };
      state.kittyCircles.unshift(c);
      return route.fulfill({ status: 201, json: c });
    }
    if (path === "/v1/mana-pay/wallet" && method === "GET") return route.fulfill({ status: 200, json: { balance: state.walletBalance, currency: "INR", status: "ACTIVE" } });
    if (path === "/v1/mana-pay/topups" && method === "POST") {
      return route.fulfill({ status: 201, json: { id: ++state.nextId, amount: Number(body.amount || 0), status: "PENDING" } });
    }
    if (path === "/v1/bbps/billers" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, billerName: "TSSPDCL Electricity", category: "ELECTRICITY" }] });
    if (path === "/vouchers" && method === "GET") return route.fulfill({ status: 200, json: state.vouchers });
    if (/^\/vouchers\/\d+\/claim$/.test(path) && method === "POST") return route.fulfill({ status: 200, json: { claimed: true } });
    if (path === "/mobility/school-bus/buses" && method === "GET") return route.fulfill({ status: 200, json: state.buses });
    if (path === "/v1/iot/meters" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, meterNumber: "MTR-RES-01", utilityType: "WATER", unit: "kL", lastReading: 42 }] });
    if (path === "/wellness/profile" && method === "GET") return route.fulfill({ status: 200, json: state.wellnessProfile });
    if (path === "/wellness/profile" && method === "PUT") {
      state.wellnessProfile = { ...state.wellnessProfile, ...body };
      return route.fulfill({ status: 200, json: state.wellnessProfile });
    }
    if (path === "/v1/wellness-basket/plans" && method === "GET") return route.fulfill({ status: 200, json: state.wellnessPlans });
    if (path === "/v1/wellness-basket/subscription" && method === "GET") return route.fulfill({ status: 404, json: { message: "No active subscription" } });
    if (path.startsWith("/v1/wellness-basket/menu/week") && method === "GET") return route.fulfill({ status: 200, json: { cycleWeek: 1, days: [] } });
    if (path === "/v1/wellness-basket/menu/swap-window" && method === "GET") return route.fulfill({ status: 200, json: { isOpen: false, message: "Swap window closed" } });
    if (path === "/cpos/properties/mine" && method === "GET") return route.fulfill({ status: 200, json: state.properties });
    if (path === "/cpos/nocs" && method === "GET") {
      return route.fulfill({ status: 200, json: { content: state.nocs, totalElements: state.nocs.length, totalPages: 1 } });
    }
    if (path === "/cpos/nocs" && method === "POST") {
      const noc = {
        id: `noc-${++state.nextId}`,
        unitNumber: body.unitNumber || "A-1204",
        residentName: "Aarav Sharma",
        type: body.type || "MOVE_IN",
        scheduledDate: body.scheduledDate || "2026-12-30",
        status: "PENDING_APPROVAL",
      };
      state.nocs.unshift(noc);
      return route.fulfill({ status: 200, json: noc });
    }
    if (path === "/cpos/documents" && method === "GET") {
      return route.fulfill({ status: 200, json: { content: state.documents, totalElements: state.documents.length, totalPages: 1 } });
    }
    if (path === "/cpos/towers/summary" && method === "GET") {
      return route.fulfill({ status: 200, json: { towers: state.towers, totalTowers: state.towers.length } });
    }
    if (path === "/cpos/ai-insights" && method === "GET") {
      return route.fulfill({ status: 200, json: { communityId: 1, insights: state.aiInsights } });
    }
    if (path === "/v1/split/my-splits" && method === "GET") return route.fulfill({ status: 200, json: state.splits });
    if (path === "/v1/split/create" && method === "POST") {
      const sp = { id: `sp-${++state.nextId}`, title: body.title, total_amount: body.total_amount, pending_amount: body.total_amount, status: "PENDING" };
      state.splits.unshift(sp);
      return route.fulfill({ status: 201, json: sp });
    }
    if (path === "/parking/ev/chargers" && method === "GET") return route.fulfill({ status: 200, json: state.evChargers });
    if (path === "/insurance/policies" && method === "GET") return route.fulfill({ status: 200, json: state.policies });
    if (path === "/ai/chat" && method === "POST") {
      const prompt = String(body?.message ?? body?.question ?? "").toLowerCase();
      const reply = prompt.includes("shuttle")
        ? "Main Gate shuttle runs every 20 minutes from 7 AM to 10 AM."
        : "Society maintenance bills are generated on the 1st of every month.";
      return route.fulfill({ status: 200, json: { reply } });
    }
    if (path === "/kyc/my-status" && method === "GET") {
      return route.fulfill({ status: 200, json: state.kycStatus });
    }
    if (path === "/kyc/aadhaar/initiate" && method === "POST") {
      state.kycStatus = { id: 701, userId: 1001, idType: "AADHAAR", idNumberLast4: body.aadhaarLast4, status: "OTP_SENT" };
      return route.fulfill({ status: 200, json: state.kycStatus });
    }
    if (path === "/kyc/aadhaar/verify" && method === "POST") {
      if (String(body.otp) !== "123456") {
        return route.fulfill({ status: 400, json: { message: "Invalid Aadhaar OTP." } });
      }
      state.kycStatus = { id: 701, userId: 1001, idType: "AADHAAR", idNumberLast4: state.kycStatus?.idNumberLast4 || "9012", status: "VERIFIED" };
      return route.fulfill({ status: 200, json: state.kycStatus });
    }
    if (path === "/visitors/mine" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, name: "Courier Ravi", passCode: "661209", status: "PRE_APPROVED" }] });
    if (path === "/visitors/pre-approve" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, passCode: "992100", status: "PRE_APPROVED" } });
    if (path === "/group-buying/deals" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, title: "Organic Basmati 25kg", dealPrice: 2150, targetQuantity: 20 }] });
    if (path === "/group-buying/demand" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, upvotes: 1 } });
    if (path === "/v1/personal-finance/dashboard" && method === "GET") return route.fulfill({ status: 200, json: { netWorth: 485000 } });
    if (path === "/v1/personal-finance/accounts" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, name: "HDFC Savings", bankName: "HDFC Bank" }] });
    if (path === "/v1/gold/price" && method === "GET") return route.fulfill({ status: 200, json: { pricePerGram: 7850 } });
    if (path === "/v1/personal-finance/transactions" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body } });
    if (path === "/commute/rides" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, origin: "Oakridge Main Gate", destination: "Hitec City", availableSeats: 3, driverName: "Rohan" }] });
    if (path === "/commute/rides" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body } });
    if (path === "/health/doctors" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, name: "Dr. Kavita Rao", specialization: "General Physician", consultationFee: 500 }] });
    if (path === "/health/appointments" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, uuid: `apt-${state.nextId}`, ...body, status: "CONFIRMED" } });
    if (path === "/forum/posts" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, title: "Solar EV Feasibility", content: "Discuss basement load.", likesCount: 7 }] });
    if (path === "/forum/posts" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, likesCount: 0 } });
    if (path === "/insurance/catalogue" && method === "GET") return route.fulfill({ status: 200, json: [{ id: 1, name: "Family Shield Floater", category: "HEALTH", providerName: "Mana Care Insurance" }] });
    if (path === "/insurance/quote-requests" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body, status: "REQUESTED" } });
    if (path === "/payments/my-transactions" && method === "GET") return route.fulfill({ status: 200, json: [{ intentId: "TXN-801", domain: "MAINTENANCE_BILL", amount: 4200, status: "CAPTURED", receiptNumber: "REC-801" }] });
    if (path === "/v1/ai/chat" && method === "POST") return route.fulfill({ status: 200, json: { reply: "Main Gate shuttle runs every 20 minutes from 7 AM to 10 AM." } });
    if (path === "/households/my" && method === "GET") return route.fulfill({ status: 200, json: { flatNumber: "A-1204", ownershipType: "OWNER" } });
    if (path === "/households/my/vehicles" && method === "POST") return route.fulfill({ status: 201, json: { id: ++state.nextId, ...body } });
    return undefined;
  });
}
