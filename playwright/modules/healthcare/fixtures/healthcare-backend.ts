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
  doctorAppointments: any[];
  doctors: any[];
  consents: any[];
  incidents: any[];
  ambulances: any[];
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
    referrals: [
      { id: 1, patientName: "Rohan Verma", specialty: "Cardiology", status: "PENDING" },
    ],
    doctorAppointments: [
      { uuid: "apt-101", patientName: "Ananya Iyer", scheduledAt: "2026-12-26 10:30", status: "CONFIRMED" },
    ],
    doctors: [
      { id: 201, name: "Dr. Karthik Rao", specialization: "General Medicine", verified: false },
    ],
    consents: [
      { id: 301, caregiverName: "Suresh Iyer", patientName: "Ananya Iyer", status: "GRANTED" },
    ],
    incidents: [
      { id: 401, residentName: "Senior Citizen Unit D-402", severity: "HIGH", status: "DISPATCHED" },
    ],
    ambulances: [
      { id: 501, vehicleNumber: "TS-09-AMB-108", status: "AVAILABLE" },
    ],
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
    if (path === "/health/doctor/appointments" && method === "GET") return route.fulfill({ status: 200, json: state.doctorAppointments });
    const aptMatch = path.match(/^\/health\/doctor\/appointments\/([^/]+)\/status$/);
    if (aptMatch && method === "PUT") {
      const apt = state.doctorAppointments.find((a) => a.uuid === aptMatch[1]);
      if (apt) apt.status = "COMPLETED";
      return route.fulfill({ status: 200, json: apt ?? { ok: true } });
    }
    if (path === "/health/admin/doctors" && method === "GET") return route.fulfill({ status: 200, json: state.doctors });
    const verifyDocMatch = path.match(/^\/health\/admin\/doctors\/(\d+)\/verified$/);
    if (verifyDocMatch && method === "PUT") {
      const doc = state.doctors.find((d) => d.id === Number(verifyDocMatch[1]));
      if (doc) doc.verified = !doc.verified;
      return route.fulfill({ status: 200, json: doc ?? { ok: true } });
    }
    if (path === "/healthcare/caregiver-consents" && method === "GET") return route.fulfill({ status: 200, json: state.consents });
    if (path === "/healthguard/admin/incidents" && method === "GET") return route.fulfill({ status: 200, json: state.incidents });
    if (path === "/healthguard/ambulance/all" && method === "GET") return route.fulfill({ status: 200, json: state.ambulances });
    return undefined;
  });
}
