import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const SERVICE_PROVIDER_USER: MockUserProfile = {
  userId: 1006,
  email: "provider@portal.test",
  fullName: "Sparkle Home Services",
  role: "SERVICE_PROVIDER",
  roles: ["SERVICE_PROVIDER"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["Manage Worker", "View Service Catalog"],
  enabledModules: ["HOME_SERVICES", "SERVICE_PLATFORM"],
};

export interface ServiceProviderMockState {
  nextId: number;
  profiles: any[];
  offerings: any[];
  domains: any[];
}

export function createInitialServiceProviderState(): ServiceProviderMockState {
  return {
    nextId: 50,
    profiles: [
      { id: 10, businessName: "Sparkle Home Care", communityId: 1, communityName: "Oakridge Residency", verificationStatus: "VERIFIED" },
    ],
    offerings: [
      { id: 1, categoryId: 101, categoryName: "Deep Cleaning", title: "2BHK Deep Sanitization", basePrice: 1800, pricingUnit: "FLAT", available: true },
    ],
    domains: [
      {
        id: 1,
        name: "Home Services",
        active: true,
        categories: [{ id: 101, name: "Deep Cleaning", active: true, subCategories: [] }],
      },
    ],
  };
}

export async function attachServiceProviderBackend(page: Page, state: ServiceProviderMockState): Promise<void> {
  await attachPortalApiMock(page, SERVICE_PROVIDER_USER, ({ route, path, method, body }) => {
    if (path === "/service-platform/providers/me/profiles" && method === "GET") return route.fulfill({ status: 200, json: state.profiles });
    if (path === "/service-platform/providers/me/offerings" && method === "GET") return route.fulfill({ status: 200, json: state.offerings });
    if (path === "/service-platform/providers/me/offerings" && method === "POST") {
      const created = { id: ++state.nextId, ...body, categoryName: "Deep Cleaning", available: true };
      state.offerings.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (path === "/service-platform/domains" && method === "GET") return route.fulfill({ status: 200, json: state.domains });
    return undefined;
  });
}
