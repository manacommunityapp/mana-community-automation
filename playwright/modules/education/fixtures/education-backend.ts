import type { Page } from "@playwright/test";
import { attachPortalApiMock, type MockUserProfile } from "../../../shared/auth-helper.ts";

export const EDUCATION_USER: MockUserProfile = {
  userId: 1020,
  email: "principal@portal.test",
  fullName: "Dr. Sunita Deshmukh",
  role: "PRINCIPAL",
  roles: ["PRINCIPAL", "EDUCATION_ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Education", "Manage Education", "View Admin"],
  enabledModules: ["EDUCATION", "ACADEMY"],
};

export const TEACHER_USER: MockUserProfile = {
  userId: 2010,
  email: "teacher@portal.test",
  fullName: "Ananya Sharma",
  role: "EDUCATION_ADMIN",
  roles: ["TEACHER", "EDUCATION_ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Education", "Manage Education"],
  enabledModules: ["EDUCATION", "ACADEMY"],
};

export const ACCOUNTANT_USER: MockUserProfile = {
  userId: 2020,
  email: "accountant@portal.test",
  fullName: "Vikram Patel",
  role: "EDUCATION_ADMIN",
  roles: ["ACCOUNTANT", "EDUCATION_ADMIN"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Education", "Manage Education"],
  enabledModules: ["EDUCATION"],
};

export const PARENT_USER: MockUserProfile = {
  userId: 3010,
  email: "parent@portal.test",
  fullName: "Rajesh Nair",
  role: "MEMBER",
  roles: ["MEMBER", "PARENT"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Education"],
  enabledModules: ["EDUCATION", "ACADEMY"],
};

export const STUDENT_USER: MockUserProfile = {
  userId: 4010,
  email: "student@portal.test",
  fullName: "Meera Nair",
  role: "MEMBER",
  roles: ["MEMBER", "STUDENT"],
  communityId: 1,
  communityName: "Oakridge Residency",
  permissions: ["View Education"],
  enabledModules: ["EDUCATION", "ACADEMY"],
};

export const SUPER_ADMIN_USER: MockUserProfile = {
  userId: 1,
  email: "superadmin@portal.test",
  fullName: "Mana Super Admin",
  role: "SUPER_ADMIN",
  roles: ["SUPER_ADMIN"],
  communityId: 1,
  communityName: "Mana HQ",
  permissions: ["View Admin", "Manage Communities", "Manage Education"],
  enabledModules: ["EDUCATION", "ACADEMY"],
};

export interface EducationMockState {
  nextId: number;
  institutions: any[];
  branches: any[];
  verifications: any[];
  years: any[];
  departments: any[];
  classes: any[];
  sections: any[];
  courses: any[];
  students: any[];
  enquiries: any[];
  guardians: any[];
  documents: any[];
  medical: Record<string, unknown>;
  promotions: any[];
  corrections: any[];
  staffAttendance: any[];
  exams: any[];
  reportCards: any[];
  certificates: any[];
  rubrics: any[];
  holistic: any[];
  homework: any[];
  quizzes: any[];
  virtualClasses: any[];
  timetable: any[];
  feeStructures: any[];
  dues: any[];
  expenses: any[];
  scholarships: any[];
  leaves: any[];
  payrollRuns: any[];
  books: any[];
  routes: any[];
  buses: any[];
  canteenItems: any[];
  vendors: any[];
  cctvLinks: any[];
  incidents: any[];
  houses: any[];
  ptmSlots: any[];
  surveys: any[];
  parentGroups: any[];
  diary: any[];
  notifications: any[];
  parentInbox: any[];
  members: any[];
  roles: any[];
  audit: any[];
  edusysConnector: Record<string, unknown>;
  edusysRuns: any[];
  edusysDeadLetters: any[];
  recoveryItems: any[];
  branding: Record<string, unknown>;
  moduleOverrides: Record<string, boolean>;
  groups: any[];
  platformModules: any[];
  subscriptions: any[];
}

export function createInitialEducationState(): EducationMockState {
  return {
    nextId: 100,
    institutions: [
      { id: 1, name: "Mana Global School", code: "MGS-01", institutionType: "SCHOOL", institution_type: "SCHOOL", city: "Hyderabad", status: "VERIFIED", plan_code: "CAMPUS_PRO", branch_count: 1, student_count: 1 },
    ],
    branches: [{ id: 1, name: "Science & Maths", code: "SCI", status: "ACTIVE" }],
    verifications: [{ id: 1, institution_id: 1, institution_name: "Mana Global School", institution_code: "MGS-01", status: "PENDING", notes: "CBSE Affiliation", submitted_at: "2026-12-20" }],
    years: [{ id: 1, name: "2025-2026", status: "DRAFT" }],
    departments: [{ id: 1, name: "Mathematics", code: "MATH" }],
    classes: [{ id: 1, name: "Grade 8", code: "G8" }],
    sections: [{ id: 1, name: "Grade 8-A", code: "8A", capacity: 40 }],
    courses: [{ id: 1, name: "Applied Physics", code: "PHY-101" }],
    students: [{ id: 10, fullName: "Rohan Verma", full_name: "Rohan Verma", admissionNumber: "ADM-010", status: "ACTIVE", institution_name: "Mana Global School" }],
    enquiries: [{ id: 1, applicant_name: "Meera Nair", guardian_name: "Rajesh Nair", contact_phone: "9876543210", target_grade: "Grade 5", status: "NEW" }],
    guardians: [{ id: 1, name: "Suresh Verma", guardian_name: "Suresh Verma", relationship: "FATHER", phone: "9876500001", guardian_phone: "9876500001", status: "ACTIVE" }],
    documents: [{ id: 1, title: "Birth Certificate", document_type: "BIRTH_CERTIFICATE", status: "PENDING" }],
    medical: { blood_group: "O+", allergies: "None" },
    promotions: [],
    corrections: [{ id: 1, student_id: 10, requested_status: "PRESENT", reason: "Bus delay", status: "PENDING" }],
    staffAttendance: [],
    exams: [{ id: 1, title: "Midterm Mathematics", max_marks: 100, status: "SCHEDULED", exam_date: "2026-12-28" }],
    reportCards: [{ id: 1, term: "TERM_1", percentage: 92, gpa: 9.2, status: "DRAFT" }],
    certificates: [],
    rubrics: [{ id: 1, domain: "COGNITIVE", competency_code: "COG-01", title: "Critical Thinking", active: true }],
    holistic: [],
    homework: [{ id: 1, title: "Algebra Worksheet", due_date: "2026-12-29", status: "OPEN" }],
    quizzes: [],
    virtualClasses: [],
    timetable: [{ id: 1, day_of_week: 1, starts_at: "09:00:00", course_name: "Applied Physics", room: "Room 101" }],
    feeStructures: [{ id: 1, name: "Annual Tuition 2026-27", status: "DRAFT" }],
    dues: [{ id: 50, studentName: "Rohan Verma", dueDate: "2026-12-31", amount: 15000, balance_amount: 15000, status: "ISSUED" }],
    expenses: [],
    scholarships: [],
    leaves: [{ id: 1, staff_user_id: 2010, leave_type: "CASUAL", starts_on: "2026-12-27", ends_on: "2026-12-28", reason: "Family event", status: "PENDING" }],
    payrollRuns: [{ id: 1, period_label: "2026-12", total_net: 450000, status: "DRAFT" }],
    books: [{ id: 1, title: "Physics Essentials", author: "H.C. Verma", available_copies: 4 }],
    routes: [{ id: 1, name: "Route A - Whitefield", routeName: "Route A - Whitefield", code: "RT-01", status: "ACTIVE" }],
    buses: [{ id: 1, busNumber: "KA-01-AB-1234", driverName: "Ramesh Kumar", status: "ACTIVE" }],
    canteenItems: [{ id: 1, name: "Veg Sandwich", price: 45 }],
    vendors: [{ id: 1, name: "EduBooks Supplies" }],
    cctvLinks: [{ id: 1, camera_code: "CAM-GATE-01", zone_label: "Main Gate", access_level: "ADMIN_ONLY" }],
    incidents: [],
    houses: [{ id: 1, name: "Emerald House", color: "#047857", total_points: 120 }],
    ptmSlots: [{ id: 1, slotTime: "Sat 10:00 AM", status: "OPEN" }],
    surveys: [{ id: 1, title: "Annual Parent Feedback", audience: "PARENTS", status: "OPEN", response_count: 12, avg_rating: 4.8 }],
    parentGroups: [{ id: 1, name: "Grade 8 Parents", status: "ACTIVE" }],
    diary: [{ id: 1, title: "Math Revision", notes: "Practice Chapter 4", entry_type: "HOMEWORK_NOTE" }],
    notifications: [{ id: 1, title: "Annual Day Notice", message: "Annual Day is scheduled for Jan 15", status: "UNREAD", read_at: null }],
    parentInbox: [{ id: 1, subject: "Attendance Update", body: "Rohan was present today." }],
    members: [{ user_id: 2010, full_name: "Ananya Sharma", email: "teacher@portal.test", primary_role: "TEACHER", roles: ["TEACHER"], branch_ids: [] }],
    roles: [
      { code: "OWNER", title: "Owner", description: "Full access", editable: false, permissions: [] },
      { code: "TEACHER", title: "Subject Teacher", description: "Teaches allocated sections", editable: true, permissions: ["STUDENTS_VIEW", "ATTENDANCE_MARK"] },
    ],
    audit: [],
    edusysConnector: { base_url: "https://edusys.example/api", status: "CONNECTED" },
    edusysRuns: [{ id: 1, status: "FAILED" }],
    edusysDeadLetters: [{ id: 1, error_message: "Timeout syncing student #10", status: "OPEN" }],
    recoveryItems: [{ id: 9, entity_type: "STUDENT", entity_id: "77", display_label: "Archived Test Student", deleted_by_name: "Dr. Sunita Deshmukh", status: "ARCHIVED" }],
    branding: { institution_id: 1, custom_domain: "mgs.mana.edu", tagline: "Excellence in Learning", primary_color: "#047857", admissions_open: true },
    moduleOverrides: {},
    groups: [{ id: 1, code: "MANA-TRUST", name: "Mana Educational Trust", group_type: "EDUCATIONAL_TRUST", headquarters_city: "Hyderabad", institution_count: 1, total_students: 1 }],
    platformModules: [{ module_code: "SURVEYS", display_name: "Surveys & Feedback", category: "COMMUNICATION", description: "Structured feedback", default_tier: "STANDARD", platform_enabled: true }],
    subscriptions: [{ id: 1, institution_id: 1, institution_name: "Mana Global School", institution_code: "MGS-01", plan_code: "CAMPUS_PRO", plan_name: "Campus Pro", billing_cycle: "MONTHLY", status: "ACTIVE", renews_on: "2027-01-25" }],
  };
}

export async function attachEducationBackend(
  page: Page,
  state: EducationMockState,
  user: MockUserProfile = EDUCATION_USER,
): Promise<void> {
  await attachPortalApiMock(page, user, ({ route, path, method, body }) => {
    const ok = (json: unknown, status = 200) => route.fulfill({ status, json });

    // Super Admin Education APIs
    if (path === "/education/super-admin/overview") {
      return ok({ totalInstitutions: state.institutions.length, verifiedInstitutions: state.institutions.filter((i) => i.status === "VERIFIED").length, pendingVerifications: state.verifications.filter((v) => v.status === "PENDING").length, totalGroups: state.groups.length, totalStudents: state.students.length, enabledPlatformModules: state.platformModules.filter((m) => m.platform_enabled).length, totalPlatformModules: state.platformModules.length, activeSubscriptions: state.subscriptions.length });
    }
    if (path === "/education/super-admin/institutions") return ok(state.institutions);
    if (path === "/education/super-admin/verifications") return ok(state.verifications);
    if (/\/education\/super-admin\/verifications\/\d+\/review$/.test(path) && method === "POST") {
      const id = Number(path.split("/")[4]);
      const v = state.verifications.find((x) => x.id === id);
      if (v) v.status = body.decision ?? "APPROVED";
      return ok(v ?? { id, status: "APPROVED" });
    }
    if (path === "/education/super-admin/groups" && method === "GET") return ok(state.groups);
    if (path === "/education/super-admin/groups" && method === "POST") {
      const g = { id: ++state.nextId, code: body.code, name: body.name, group_type: body.groupType, headquarters_city: body.headquartersCity, institution_count: 0, total_students: 0 };
      state.groups.push(g);
      return ok(g, 201);
    }
    if (/\/education\/super-admin\/groups\/\d+\/institutions\/\d+$/.test(path) && method === "POST") {
      const parts = path.split("/");
      const grp = state.groups.find((g) => g.id === Number(parts[4]));
      if (grp) grp.institution_count = (grp.institution_count ?? 0) + 1;
      return ok({ linked: true });
    }
    if (/\/education\/super-admin\/groups\/\d+\/analytics$/.test(path)) {
      return ok({ institutionCount: state.institutions.length, totalBranches: state.branches.length, totalStudents: state.students.length, totalStaff: state.members.length });
    }
    if (path === "/education/super-admin/modules") return ok(state.platformModules);
    if (path.startsWith("/education/super-admin/modules/") && method === "PUT") {
      const code = decodeURIComponent(path.split("/")[4]);
      const m = state.platformModules.find((x) => x.module_code === code);
      if (m) m.platform_enabled = Boolean(body.platformEnabled);
      return ok(m ?? { module_code: code, platform_enabled: Boolean(body.platformEnabled) });
    }
    if (path === "/education/super-admin/subscriptions") return ok(state.subscriptions);
    if (/\/education\/super-admin\/institutions\/\d+\/subscription$/.test(path) && method === "PUT") {
      const id = Number(path.split("/")[4]);
      const sub = state.subscriptions.find((s) => s.institution_id === id);
      if (sub) sub.plan_code = body.planCode;
      return ok(sub ?? { institution_id: id, plan_code: body.planCode });
    }

    // Core Institution & Structure
    if (path === "/education/institutions" && method === "GET") return ok(state.institutions);
    if (path === "/education/institutions" && method === "POST") {
      const created = { id: ++state.nextId, ...body, status: "PENDING" };
      state.institutions.push(created);
      return ok(created, 201);
    }
    if (path.endsWith("/modules") && method === "GET") {
      return ok({ institutionId: 1, planCode: "CAMPUS_PRO", planName: "Campus Pro", status: "ACTIVE", strictGating: false, enabledModules: ["ADMIN", "STUDENTS", "ATTENDANCE", "ADMISSIONS_PLUS", "EXAMS", "LMS", "FEES", "PAYROLL", "HR_BRIDGE", "LIBRARY", "HOSTEL", "TRANSPORT", "SURVEYS", "HOLISTIC_PROGRESS", "BRANDING", "RECOVERY_CENTRE", "CCTV_BRIDGE"], platformDisabledModules: [], allModules: ["ADMIN", "STUDENTS", "ATTENDANCE", "ADMISSIONS_PLUS", "EXAMS", "LMS", "FEES", "PAYROLL", "HR_BRIDGE", "LIBRARY", "HOSTEL", "TRANSPORT", "SURVEYS", "HOLISTIC_PROGRESS", "BRANDING", "RECOVERY_CENTRE", "CCTV_BRIDGE"], moduleOverrides: state.moduleOverrides });
    }
    if (path.endsWith("/modules/overrides") && method === "PUT") {
      state.moduleOverrides = body.overrides ?? {};
      return ok({ institutionId: 1, planCode: "CAMPUS_PRO", planName: "Campus Pro", status: "ACTIVE", strictGating: false, enabledModules: ["ADMIN", "STUDENTS"], allModules: ["ADMIN", "STUDENTS"], moduleOverrides: state.moduleOverrides });
    }
    if (path.endsWith("/branding") && method === "GET") return ok(state.branding);
    if (path.endsWith("/branding") && method === "PUT") { state.branding = { ...state.branding, ...body }; return ok(state.branding); }
    if (path.endsWith("/branches") && method === "GET") return ok(state.branches);
    if (path.endsWith("/branches") && method === "POST") { const b = { id: ++state.nextId, ...body, status: "ACTIVE" }; state.branches.push(b); return ok(b, 201); }
    if (path.endsWith("/verification") && method === "GET") return ok(state.verifications);
    if (path.endsWith("/verification") && method === "POST") { const v = { id: ++state.nextId, ...body, status: "PENDING" }; state.verifications.push(v); return ok(v, 201); }
    if (path.endsWith("/academic-years") && method === "GET") return ok(state.years);
    if (path.endsWith("/academic-years") && method === "POST") { const y = { id: ++state.nextId, ...body, status: "DRAFT" }; state.years.push(y); return ok(y, 201); }
    if (/\/academic-years\/\d+\/activate$/.test(path) && method === "POST") {
      const id = Number(path.split("/")[5]);
      state.years.forEach((y) => { y.status = y.id === id ? "ACTIVE" : "CLOSED"; });
      return ok({ id, status: "ACTIVE" });
    }
    if (path.endsWith("/departments") && method === "GET") return ok(state.departments);
    if (path.endsWith("/departments") && method === "POST") { const d = { id: ++state.nextId, ...body }; state.departments.push(d); return ok(d, 201); }
    if (path.endsWith("/classes") && method === "GET") return ok(state.classes);
    if (path.endsWith("/sections") && method === "GET") return ok(state.sections);
    if (path.endsWith("/sections") && method === "POST") { const s = { id: ++state.nextId, ...body }; state.sections.push(s); return ok(s, 201); }
    if (path.endsWith("/courses") && method === "GET") return ok(state.courses);
    if (path.endsWith("/courses") && method === "POST") { const c = { id: ++state.nextId, ...body }; state.courses.push(c); return ok(c, 201); }
    if (path.endsWith("/teacher-allocations")) return ok([{ id: 1, section_id: 1, branch_id: 1, teacher_user_id: 2010 }]);

    // Admissions
    if (path.endsWith("/admissions/pipeline")) return ok({ totalEnquiries: state.enquiries.length });
    if (path.endsWith("/enquiries") && method === "GET") return ok(state.enquiries);
    if (path.endsWith("/enquiries") && method === "POST") { const e = { id: ++state.nextId, applicant_name: body.applicantName, guardian_name: body.guardianName, target_grade: body.targetGrade, status: "NEW" }; state.enquiries.unshift(e); return ok(e, 201); }
    if (/\/enquiries\/\d+\/status$/.test(path) && method === "PATCH") { const e = state.enquiries.find((x) => x.id === Number(path.split("/")[5])); if (e) e.status = body.status; return ok(e ?? {}); }
    if (/\/enquiries\/\d+\/convert$/.test(path) && method === "POST") { const s = { id: ++state.nextId, fullName: "Converted Student", status: "ACTIVE" }; state.students.push(s); return ok(s, 201); }

    // Students 360
    if (path.endsWith("/students") && method === "GET") return ok(state.students);
    if (path.endsWith("/students") && method === "POST") { const s = { id: ++state.nextId, ...body, fullName: [body.givenName, body.familyName].filter(Boolean).join(" "), status: "ACTIVE" }; state.students.unshift(s); return ok(s, 201); }
    if (path.endsWith("/id-cards") && method === "POST") return ok({ id: ++state.nextId, status: "ISSUED" }, 201);
    if (path.endsWith("/pickup-otp") && method === "POST") return ok({ otp: "482910" }, 201);
    if (path.endsWith("/guardians") && method === "GET") return ok(state.guardians);
    if (path.endsWith("/guardians") && method === "POST") { const g = { id: ++state.nextId, ...body }; state.guardians.push(g); return ok(g, 201); }
    if (path.endsWith("/documents") && method === "GET") return ok(state.documents);
    if (path.endsWith("/documents") && method === "POST") { const d = { id: ++state.nextId, ...body, status: "PENDING" }; state.documents.push(d); return ok(d, 201); }
    if (/\/documents\/\d+\/review$/.test(path) && method === "POST") { const d = state.documents.find((x) => x.id === Number(path.split("/")[5])); if (d) d.status = body.decision ?? "APPROVED"; return ok(d ?? {}); }
    if (path.endsWith("/medical") && method === "GET") return ok(state.medical);
    if (path.endsWith("/medical") && method === "PUT") { state.medical = { ...state.medical, ...body }; return ok(state.medical); }
    if (path.endsWith("/promotions")) return ok(state.promotions);
    if (path.endsWith("/attendance-corrections")) return ok(state.corrections);
    if (/\/attendance-corrections\/\d+\/decision$/.test(path) && method === "POST") { const c = state.corrections.find((x) => x.id === Number(path.split("/")[5])); if (c) c.status = body.decision; return ok(c ?? {}); }
    if (path.endsWith("/staff-attendance") && method === "GET") return ok(state.staffAttendance);
    if (path.endsWith("/staff-attendance") && method === "POST") { const sa = { id: ++state.nextId, ...body }; state.staffAttendance.push(sa); return ok(sa, 201); }

    // Exams, Holistic, Certificates, LMS
    if (path.endsWith("/examinations") && method === "GET") return ok(state.exams);
    if (path.endsWith("/examinations") && method === "POST") { const ex = { id: ++state.nextId, ...body, status: "SCHEDULED" }; state.exams.push(ex); return ok(ex, 201); }
    if (path.endsWith("/marks") && method === "PUT") return ok({ ok: true, ...body });
    if (path.endsWith("/seating/auto-assign")) return ok({ assigned: 1 });
    if (path.endsWith("/omr-evaluate")) return ok({ evaluated: 1 });
    if (path.endsWith("/report-cards") && method === "GET") return ok(state.reportCards);
    if (path.endsWith("/report-cards/generate")) { const rc = { id: ++state.nextId, term: body.term, percentage: 88, gpa: 8.8, status: "DRAFT" }; state.reportCards.push(rc); return ok(rc, 201); }
    if (path.endsWith("/publish")) return ok({ status: "PUBLISHED" });
    if (path.endsWith("/explain")) return ok({ explanation: "Strong quantitative performance." });
    if (path.endsWith("/certificates") && method === "GET") return ok(state.certificates);
    if (path.endsWith("/certificates") && method === "POST") { const c = { id: ++state.nextId, certificate_type: body.certificateType, verification_token: "CERT-123", status: "ISSUED" }; state.certificates.push(c); return ok(c, 201); }
    if (path.endsWith("/holistic/rubrics") && method === "GET") return ok(state.rubrics);
    if (path.endsWith("/holistic/rubrics") && method === "POST") { const r = { id: ++state.nextId, domain: body.domain, competency_code: body.competencyCode, title: body.title, active: true }; state.rubrics.push(r); return ok(r, 201); }
    if (path.endsWith("/holistic-assessments") && method === "GET") return ok(state.holistic);
    if (path.endsWith("/holistic-assessments") && method === "POST") { const h = { id: ++state.nextId, ...body, competency_code: "COG-01", rubric_title: "Critical Thinking", domain: "COGNITIVE", proficiency_level: body.proficiencyLevel }; state.holistic.push(h); return ok(h, 201); }
    if (path.endsWith("/homework")) return ok(state.homework);
    if (path.endsWith("/timetable")) return ok(state.timetable);

    // Finance & HR
    if (path.endsWith("/finance/reports/summary")) return ok({ totalCollected: 50000, paidAmount: 50000 });
    if (path.endsWith("/finance/fee-structures") && method === "GET") return ok(state.feeStructures);
    if (path.endsWith("/finance/dues") && method === "GET") return ok(state.dues);
    if (path.endsWith("/invoices") && method === "POST") { const inv = { id: ++state.nextId, studentName: "Rohan Verma", amount: body.amount, balance_amount: body.amount, dueDate: "2027-01-15", status: "ISSUED" }; state.dues.push(inv); return ok(inv, 201); }
    if (path.endsWith("/payments") && method === "POST") {
      const invId = Number(path.split("/")[6]);
      const due = state.dues.find((d) => d.id === invId);
      if (due) { due.status = "PAID"; due.balance_amount = 0; }
      return ok({ status: "VERIFIED" }, 201);
    }
    if (path.endsWith("/leaves") && method === "GET") return ok(state.leaves);
    if (/\/leaves\/\d+\/review$/.test(path) && method === "POST") { const lv = state.leaves.find((x) => x.id === Number(path.split("/")[5])); if (lv) lv.status = body.decision; return ok(lv ?? {}); }
    if (path.endsWith("/payroll-runs") && method === "GET") return ok(state.payrollRuns);
    if (/\/payroll-runs\/\d+\/(approve|pay)$/.test(path) && method === "POST") {
      const parts = path.split("/");
      const run = state.payrollRuns.find((r) => r.id === Number(parts[6]));
      if (run) run.status = parts[7] === "approve" ? "APPROVED" : "PAID";
      return ok(run ?? {});
    }

    // Campus, Welfare, Communication, RBAC, EduSys, Recovery
    if (path.endsWith("/library/books")) return ok(state.books);
    if (path.endsWith("/transport/routes") || path === "/school-bus/routes") return ok(state.routes);
    if (path === "/school-bus" || path === "/school-bus/buses") return ok(state.buses);
    if (path.endsWith("/canteen/items")) return ok(state.canteenItems);
    if (path.endsWith("/vendors")) return ok(state.vendors);
    if (path.endsWith("/cctv-links")) return ok(state.cctvLinks);
    if (path.endsWith("/houses") || path.endsWith("/houses/leaderboard")) return ok(state.houses);
    if (path.endsWith("/ptm/slots")) return ok(state.ptmSlots);
    if (path.endsWith("/surveys") && method === "GET") return ok(state.surveys);
    if (path.endsWith("/surveys") && method === "POST") { const s = { id: ++state.nextId, ...body, status: "OPEN", response_count: 0 }; state.surveys.push(s); return ok(s, 201); }
    if (path.endsWith("/responses") && method === "POST") return ok({ ok: true }, 201);
    if (path.endsWith("/parent-groups")) return ok(state.parentGroups);
    if (path.endsWith("/diary") && method === "GET") return ok(state.diary);
    if (path.endsWith("/diary") && method === "POST") { const d = { id: ++state.nextId, ...body, entry_type: body.entryType }; state.diary.unshift(d); return ok(d, 201); }
    if (path.endsWith("/access/catalogue")) return ok({ roles: state.roles, permissions: [{ code: "STUDENTS_VIEW", adminOnly: false }, { code: "ATTENDANCE_MARK", adminOnly: false }] });
    if (path.endsWith("/access/members")) return ok(state.members);
    if (path.endsWith("/access/audit")) return ok(state.audit);
    if (path.endsWith("/members") && method === "POST") { state.members.push({ user_id: body.userId, full_name: `Staff #${body.userId}`, roles: [body.role], branch_ids: [] }); return ok({ ok: true }, 201); }
    if (path.endsWith("/edusys/connector")) return ok(state.edusysConnector);
    if (path.endsWith("/edusys/runs")) return ok(state.edusysRuns);
    if (path.endsWith("/edusys/dead-letters")) return ok(state.edusysDeadLetters);
    if (path.endsWith("/recovery-bin") && method === "GET") return ok(state.recoveryItems.filter((i) => i.status === "ARCHIVED"));
    if (/\/recovery-bin\/\d+\/restore$/.test(path) && method === "POST") {
      const id = Number(path.split("/")[5]);
      const it = state.recoveryItems.find((x) => x.id === id);
      if (it) it.status = "RESTORED";
      return ok(it ?? { id, status: "RESTORED" });
    }

    // Parent / Student self-service
    if (path === "/education/parents/me/dashboard") return ok({ unreadCount: 1 });
    if (path === "/education/parents/me/children") return ok(state.students);
    if (path === "/education/parents/me/inbox") return ok(state.parentInbox);
    if (path === "/education/parents/me/messages" && method === "POST") { const m = { id: ++state.nextId, subject: body.subject, body: body.body }; state.parentInbox.unshift(m); return ok(m, 201); }
    if (path === "/education/students/me/dashboard") return ok({ studentName: "Meera Nair", institutionName: "Mana Global School", status: "ACTIVE" });
    if (path === "/education/notifications/me") return ok(state.notifications);
    if (/\/education\/notifications\/\d+\/read$/.test(path) && method === "POST") {
      const id = Number(path.split("/")[3]);
      const n = state.notifications.find((x) => x.id === id);
      if (n) { n.read_at = "2026-12-26T00:00:00Z"; n.status = "READ"; }
      return ok(n ?? { ok: true });
    }

    // Analytics Hub
    if (path === "/analytics/hub" && method === "GET") {
      return ok({
        success: true,
        data: [
          { key: "education-workspace", label: "School ERP analytics", group: "Workspace", description: "Institution-scoped admissions, attendance and fees", scope: "WORKSPACE", pages: [{ key: "overview", label: "Overview", description: "Active enrollments" }] },
          { key: "my-education", label: "My education & children", group: "Personal", description: "Attendance and progress", scope: "PERSONAL", pages: [{ key: "overview", label: "Overview", description: "Linked children" }] },
        ],
      });
    }
    if (path.startsWith("/analytics/hub/") && method === "GET") {
      return ok({
        success: true,
        data: {
          module: "education-workspace", page: "overview", from: "2026-11-26", to: "2026-12-26", generatedAt: "2026-12-26T00:00:00Z",
          kpis: [{ key: "students", label: "Active enrollments", value: state.students.length, unit: "COUNT", previous: 1, better: "UP", link: "/students" }],
          attention: [], charts: [], tables: [], notes: [],
        },
      });
    }

    if (path.startsWith("/education/")) return ok(method === "GET" ? [] : { ok: true });
    return undefined;
  });
}
