import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const VENDOR_USER: MockUserProfile = {
  userId: 1003,
  email: "vendor@portal.test",
  fullName: "Ravi Kumar (Vendor)",
  role: "VENDOR",
  roles: ["VENDOR", "VENDOR_ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  vendorId: 77,
  permissions: [
    "View Marketplace",
    "Manage Vendors",
    "View Commerce Products",
    "View Commerce Orders",
    "View Commerce Inventory",
    "View Commerce Settlements",
    "Create Listing",
    "Delete Listing",
    "Manage Commerce Inventory",
  ],
  enabledModules: ["MARKETPLACE", "VENDOR_MGMT", "PROCUREMENT"],
};

export interface VendorMockState {
  nextId: number;
  listings: any[];
  orders: any[];
}

export function createInitialVendorState(): VendorMockState {
  const now = new Date().toISOString();
  return {
    nextId: 20,
    listings: [
      { id: 1, title: "Organic Honey 500g", description: "Wild forest honey", category: "GROCERIES", price: 320, availableQuantity: 25, condition: "NEW", transactionMode: "IN_APP_PAYMENT", visibility: "COMMUNITY", status: "ACTIVE", imageUrls: [], updatedAt: now },
    ],
    orders: [
      { id: 201, orderNumber: "ORD-201", buyer: { fullName: "Aarav Sharma" }, totalAmount: 640, status: "PENDING", paymentMode: "CASH_ON_HANDOVER", paymentStatus: "PENDING", items: [{ id: 1, listingTitle: "Organic Honey 500g", quantity: 2, unitPrice: 320 }], createdAt: now },
    ],
  };
}

export async function attachVendorBackend(page: Page, state: VendorMockState): Promise<void> {
  await attachPortalApiMock(page, VENDOR_USER, ({ route, path, url, method, body }) => {
    if (path === "/marketplace/listings/mine" && method === "GET") return route.fulfill({ status: 200, json: state.listings });
    if (path === "/marketplace/listings" && method === "POST") {
      const created = { id: ++state.nextId, ...body, availableQuantity: 10, status: "ACTIVE", imageUrls: body.imageUrls || [], updatedAt: new Date().toISOString() };
      state.listings.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    const statusMatch = path.match(/^\/marketplace\/listings\/(\d+)\/status$/);
    if (statusMatch && (method === "PUT" || method === "PATCH")) {
      const item = state.listings.find((l) => l.id === Number(statusMatch[1]));
      if (item) item.status = url.searchParams.get("status") ?? body.status;
      return route.fulfill({ status: 200, json: item });
    }
    if (path === "/marketplace/orders/sales" && method === "GET") {
      return route.fulfill({ status: 200, json: { content: state.orders, totalElements: state.orders.length, totalPages: 1, number: 0, size: 10 } });
    }
    const ordStatusMatch = path.match(/^\/marketplace\/orders\/(\d+)\/status$/);
    if (ordStatusMatch && (method === "PUT" || method === "PATCH")) {
      const ord = state.orders.find((o) => o.id === Number(ordStatusMatch[1]));
      if (ord) ord.status = url.searchParams.get("status") ?? body.status;
      return route.fulfill({ status: 200, json: ord });
    }
    if (path === "/food/meal-plans" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ id: 1, title: "Ghar Ka Dabba Weekly", price: 1800 }] });
    }
    if (path === "/adtech/campaigns" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ id: 1, title: "Diwali Gourmet Showcase", status: "ACTIVE" }] });
    }
    if (path === "/vouchers" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ id: 1, code: "HONEY15", title: "15% Off Organic Store", discountValue: 150 }] });
    }
    if (path === "/jewellery/vendors/nearby" && method === "GET") {
      return route.fulfill({ status: 200, json: [{ id: 1, businessName: "Ravi Fine Gems" }] });
    }
    return undefined;
  });
}
