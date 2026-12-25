import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const WORKFORCE_USER: MockUserProfile = {
  userId: 1030,
  email: "hr@portal.test",
  fullName: "Kavya HR Lead",
  role: "HR_ADMIN",
  roles: ["HR_ADMIN", "ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Admin", "View Admin Dashboard", "Manage Worker"],
  enabledModules: ["HRM", "WORKFORCE"],
};

export interface WorkforceMockState {
  nextId: number;
  orgs: any[];
  jobs: any[];
  myApps: any[];
}

export function createInitialWorkforceState(): WorkforceMockState {
  return {
    nextId: 100,
    orgs: [{ id: 1, name: "Oakridge Facility Services", memberRole: "HR_ADMIN" }],
    jobs: [
      { id: 1, title: "Senior HVAC Technician", employmentType: "FULL_TIME", location: "Hyderabad", salaryMin: 28000, salaryMax: 35000, isRemote: false },
    ],
    myApps: [],
  };
}

export async function attachWorkforceBackend(page: Page, state: WorkforceMockState): Promise<void> {
  await attachPortalApiMock(page, WORKFORCE_USER, ({ route, path, method, body }) => {
    if (path === "/v1/hr/organizations" && method === "GET") return route.fulfill({ status: 200, json: state.orgs });
    if (path.startsWith("/v1/hr/dashboard/organizations/")) {
      return route.fulfill({ status: 200, json: { headcount: 24, presentToday: 21, pendingLeaves: 2 } });
    }
    if (path.startsWith("/v1/mw/jobs/board") || path === "/v1/mw/jobs") {
      return route.fulfill({ status: 200, json: state.jobs });
    }
    if (path.includes("/jobs/my-applications")) return route.fulfill({ status: 200, json: state.myApps });
    if (path.includes("/jobs") && method === "GET") return route.fulfill({ status: 200, json: state.jobs });
    if (path.includes("/jobs") && method === "POST" && !path.includes("/apply")) {
      const job = { id: ++state.nextId, ...body };
      state.jobs.unshift(job);
      return route.fulfill({ status: 201, json: job });
    }
    return undefined;
  });
}
