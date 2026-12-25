import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const HEALTHCARE_USER: MockUserProfile = {
  userId: 1005,
  email: "healthcare@portal.test",
  fullName: "Dr. Meera Nair",
  role: "ADMIN",
  roles: ["ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Admin"],
  enabledModules: ["HEALTH"],
};

export interface HealthcareMockState {
  diagnostics: any[];
  utilization: any[];
  referrals: any[];
}

export function createInitialHealthcareState(): HealthcareMockState {
  return {
    diagnostics: [
      {
        id: 1,
        partnerName: "Apollo Diagnostics",
        testCategory: "Complete Blood Count",
        orderId: 501,
        patientUserId: 1001,
        reportDueAt: "2026-12-25T16:00:00Z",
        reportDeliveredAt: null,
        breach: false,
        escalated: false,
      },
    ],
    utilization: [],
    referrals: [],
  };
}

export async function attachHealthcareBackend(page: Page, state: HealthcareMockState): Promise<void> {
  await attachPortalApiMock(page, HEALTHCARE_USER, ({ route, path, method }) => {
    if (path === "/healthcare/diagnostics-sla" && method === "GET") return route.fulfill({ status: 200, json: state.diagnostics });
    if (path.startsWith("/healthcare/utilization/date")) return route.fulfill({ status: 200, json: state.utilization });
    if (path.startsWith("/healthcare/referrals")) return route.fulfill({ status: 200, json: state.referrals });
    const delivMatch = path.match(/^\/healthcare\/diagnostics-sla\/(\d+)\/delivered$/);
    if (delivMatch && method === "PUT") {
      const rec = state.diagnostics.find((d) => d.id === Number(delivMatch[1]));
      if (rec) rec.reportDeliveredAt = new Date().toISOString();
      return route.fulfill({ status: 200, json: rec });
    }
    return undefined;
  });
}
