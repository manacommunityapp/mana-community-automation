import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const EDUCATION_USER: MockUserProfile = {
  userId: 1020,
  email: "principal@portal.test",
  fullName: "Dr. Sunita Deshmukh",
  role: "PRINCIPAL",
  roles: ["PRINCIPAL"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Education", "Manage Education"],
  enabledModules: ["EDUCATION", "ACADEMY"],
};

export interface EducationMockState {
  nextId: number;
  institutions: any[];
  students: any[];
  branches: any[];
  courses: any[];
}

export function createInitialEducationState(): EducationMockState {
  return {
    nextId: 20,
    institutions: [
      { id: 1, name: "Mana Global School", code: "MGS-01", institutionType: "SCHOOL", city: "Hyderabad" },
    ],
    students: [{ id: 10, fullName: "Rohan Verma", admissionNumber: "ADM-010", grade: "Grade 8" }],
    branches: [{ id: 1, name: "Science & Maths", code: "SCI" }],
    courses: [{ id: 1, name: "Applied Physics", code: "PHY-101" }],
  };
}

export async function attachEducationBackend(page: Page, state: EducationMockState): Promise<void> {
  await attachPortalApiMock(page, EDUCATION_USER, ({ route, path, method, body }) => {
    if (path === "/education/institutions" && method === "GET") return route.fulfill({ status: 200, json: state.institutions });
    if (path === "/education/institutions" && method === "POST") {
      const created = { id: ++state.nextId, ...body };
      state.institutions.push(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (path.includes("/students") && method === "GET") return route.fulfill({ status: 200, json: state.students });
    if (path.includes("/students") && method === "POST") {
      const created = { id: ++state.nextId, ...body, fullName: [body.givenName, body.familyName].filter(Boolean).join(" ") };
      state.students.unshift(created);
      return route.fulfill({ status: 201, json: created });
    }
    if (path.includes("/branches") && method === "GET") return route.fulfill({ status: 200, json: state.branches });
    if (path.includes("/courses") && method === "GET") return route.fulfill({ status: 200, json: state.courses });
    return undefined;
  });
}
