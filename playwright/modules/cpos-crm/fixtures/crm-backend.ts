import type { Page, Route } from "@playwright/test";

export interface CrmMockState {
  nextId: number;
  agents: string[];
  leads: any[];
  activities: Record<number, any[]>;
  documents: Record<number, any[]>;
  tags: any[];
  emailTemplates: any[];
  emailCampaigns: any[];
  dripSequences: any[];
  salesTargets: any[];
  brokers: any[];
  commissions: any[];
  pipelines: any[];
  units: any[];
  siteVisits: any[];
  prelaunch: any[];
  workflows: any[];
  inboundConfig: {
    id: number;
    apiKey: string;
    agentPool: string[];
    rrIndex: number;
    totalInboundLeads: number;
    autoWhatsappEnabled: boolean;
    autoWhatsappTemplate: string;
  };
}

const STAGE_ORDER = ["NEW", "CONTACTED", "QUALIFIED", "SITE_VISIT", "NEGOTIATION", "CLOSED"];
const STAGE_PROB: Record<string, number> = {
  NEW: 5,
  CONTACTED: 15,
  QUALIFIED: 35,
  SITE_VISIT: 55,
  NEGOTIATION: 75,
  CLOSED: 100,
};

function computeScore(l: any): number {
  const budget = l.budgetLakhs >= 200 ? 25 : l.budgetLakhs >= 100 ? 20 : l.budgetLakhs >= 60 ? 14 : 8;
  const idx = STAGE_ORDER.indexOf(l.stage);
  const stagePts = idx >= 0 ? Math.round((idx / (STAGE_ORDER.length - 1)) * 25) : 0;
  const vel = l.daysInStage <= 2 ? 10 : l.daysInStage <= 5 ? 7 : l.daysInStage <= 10 ? 4 : 1;
  const src = l.source === "WALK_IN" || l.source === "REFERRAL" ? 15 : l.source === "BROKER" ? 12 : 8;
  return Math.min(100, budget + stagePts + vel + src);
}

export function createInitialCrmState(): CrmMockState {
  const now = new Date().toISOString();
  return {
    nextId: 200,
    agents: ["Asha Rao", "Ravi Sharma", "Priya Nair"],
    tags: [
      { id: 1, name: "VIP", color: "#4F6AF5" },
      { id: 2, name: "NRI", color: "#059669" },
    ],
    leads: [
      {
        id: 1,
        leadName: "Meera Kapoor",
        email: "meera@example.com",
        phone: "+91 9876543210",
        source: "PORTAL",
        stage: "SITE_VISIT",
        leadType: "APARTMENT",
        budgetLakhs: 145,
        budgetDisplay: "₹145 L",
        assignedTo: "Asha Rao",
        daysInStage: 9,
        daysTotal: 14,
        aiScore: 76,
        followUpAt: null,
        followUpNote: null,
        createdAt: now,
        updatedAt: now,
        tags: [{ id: 1, name: "VIP", color: "#4F6AF5" }],
        approvalStatus: "APPROVED",
        approvalReason: "Pre-vetted buyer",
        approvalComment: "Approved",
      },
      {
        id: 2,
        leadName: "Vikram Joshi",
        email: "vikram@example.com",
        phone: "+91 9800001122",
        source: "REFERRAL",
        stage: "CLOSED",
        leadType: "VILLA",
        budgetLakhs: 260,
        budgetDisplay: "₹260 L",
        assignedTo: "Asha Rao",
        daysInStage: 1,
        daysTotal: 21,
        aiScore: 95,
        followUpAt: null,
        followUpNote: null,
        createdAt: now,
        updatedAt: now,
        tags: [],
        approvalStatus: "APPROVED",
        approvalReason: null,
        approvalComment: null,
      },
    ],
    activities: {
      1: [
        {
          id: 11,
          activityType: "CALL",
          note: "Call connected (6 min): Discussed Tower B 3BHK",
          createdBy: "Asha Rao",
          callOutcome: "CONNECTED",
          callDurationMin: 6,
          createdAt: now,
        },
      ],
      2: [],
    },
    documents: {
      1: [
        {
          id: 21,
          leadId: 1,
          fileName: "floor-plan-3bhk.pdf",
          fileUrl: "/uploads/floor-plan-3bhk.pdf",
          fileSize: 102400,
          mimeType: "application/pdf",
          uploadedBy: "Asha Rao",
          createdAt: now,
        },
      ],
    },
    emailTemplates: [
      {
        id: 1,
        name: "Project Brochure Intro",
        subject: "Welcome to Green Meadows — {{leadName}}",
        body: "<p>Dear {{leadName}}, attached is our brochure.</p>",
        createdBy: "Asha Rao",
        createdAt: now,
        updatedAt: now,
      },
    ],
    emailCampaigns: [],
    dripSequences: [],
    salesTargets: [],
    brokers: [
      {
        id: 1,
        brokerName: "Suresh Gupta",
        firmName: "Apex Realty",
        phone: "+91 9811100022",
        email: "suresh@apex.example",
        commissionRate: 2.0,
        totalLeads: 0,
        closedLeads: 0,
        totalCommissionLakhs: 0,
      },
    ],
    commissions: [],
    pipelines: [],
    units: [],
    siteVisits: [],
    prelaunch: [],
    workflows: [],
    inboundConfig: {
      id: 1,
      apiKey: "mana-portal-key-2026",
      agentPool: ["Asha Rao", "Ravi Sharma"],
      rrIndex: 0,
      totalInboundLeads: 0,
      autoWhatsappEnabled: false,
      autoWhatsappTemplate: "crm_lead_welcome",
    },
  };
}

const ADMIN_USER = {
  id: 1,
  userId: "1",
  fullName: "Asha Rao",
  email: "asha.admin@manacommunity.test",
  phone: "9900000001",
  communityId: 1,
  communityName: "Green Meadows Society",
  role: "COMMUNITY_ADMIN",
  roles: ["COMMUNITY_ADMIN", "ADMIN"],
  enabledModules: ["ADMIN_HUB", "COMMUNITY_MGMT", "FINANCE_MGMT", "EVENTS", "BOOKINGS", "HELPDESK"],
  permissions: [
    "View Admin",
    "View Admin Dashboard",
    "Manage Communities",
    "View Finance",
    "View Events",
    "View Resource Booking",
    "Manage Tickets",
  ],
  status: "ACTIVE",
};

export async function ensureLiveCrmSessionAndSeed(page: Page, baseUrl: string): Promise<void> {
  if (process.env.E2E_USE_LIVE !== "1") return;

  await page.goto(baseUrl);
  const signInHeading = page.getByRole("heading", { name: "Sign in to Mana" });
  if (await signInHeading.isVisible({ timeout: 4000 }).catch(() => false)) {
    const identifier = process.env.E2E_ADMIN_EMAIL || process.env.E2E_ADMIN_IDENTIFIER || "";
    const password = process.env.E2E_ADMIN_PASSWORD || "";
    if (!identifier || !password) {
      throw new Error(
        "E2E_USE_LIVE=1 requires E2E_ADMIN_EMAIL (or E2E_ADMIN_IDENTIFIER) and E2E_ADMIN_PASSWORD environment variables.",
      );
    }
    await page.getByLabel("Email or mobile number").fill(identifier);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByLabel("Community Admin navigation").waitFor({ state: "visible", timeout: 20000 });
  }

  // Ensure baseline fixture records exist in live DB for deterministic assertions
  await page.evaluate(async () => {
    const getJson = async (url: string) => {
      const r = await fetch(url, { credentials: "include" });
      return r.ok ? r.json() : null;
    };
    const postJson = async (url: string, body: unknown) =>
      fetch(url, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

    const leadsPage = await getJson("/api/v1/cpos/crm/leads?size=50");
    const leads = Array.isArray(leadsPage) ? leadsPage : leadsPage?.content || [];
    if (!leads.some((l: any) => l.leadName === "Meera Kapoor")) {
      await postJson("/api/v1/cpos/crm/leads", {
        leadName: "Meera Kapoor",
        phone: "+91 9876543210",
        email: "meera@example.com",
        source: "PORTAL",
        leadType: "APARTMENT",
        budgetLakhs: 145,
      });
    }
    const brokers = await getJson("/api/v1/cpos/crm/brokers");
    if (Array.isArray(brokers) && brokers.length === 0) {
      await postJson("/api/v1/cpos/crm/brokers", {
        brokerName: "Seed Channel Partner",
        firmName: "Mana Realty Desk",
        phone: "+91 9898989898",
        commissionRate: 2.0,
      });
    }
    const tpls = await getJson("/api/v1/cpos/crm/email-templates");
    if (Array.isArray(tpls) && tpls.length === 0) {
      await postJson("/api/v1/cpos/crm/email-templates", {
        name: "Project Brochure Intro",
        subject: "Welcome to Green Meadows",
        body: "Hi {{leadName}}, attached is your brochure.",
      });
    }
  });
}

export async function attachCrmBackend(page: Page, state: CrmMockState): Promise<void> {
  if (process.env.E2E_USE_LIVE === "1") return;

  await page.route("**/api/**", async (route: Route) => {
    const req = route.request();
    const method = req.method();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, "");
    const next = () => ++state.nextId;
    const now = () => new Date().toISOString();

    let body: any = {};
    const postData = req.postData();
    if (postData && !(req.headers()["content-type"] || "").includes("multipart/form-data")) {
      try {
        body = JSON.parse(postData);
      } catch {
        body = {};
      }
    }

    if (path === "/users/me") return route.fulfill({ status: 200, json: ADMIN_USER });
    if (path === "/auth/communities") {
      return route.fulfill({
        status: 200,
        json: { communities: [{ communityId: 1, communityName: "Green Meadows Society", roles: ADMIN_USER.roles }] },
      });
    }

    if (path === "/v1/cpos/crm/me") {
      return route.fulfill({ status: 200, json: { role: "ADMIN", agentName: ADMIN_USER.fullName } });
    }
    if (path === "/v1/cpos/crm/agents") {
      return route.fulfill({ status: 200, json: state.agents });
    }

    if (path === "/v1/cpos/crm/leads/check-duplicate") {
      const phone = url.searchParams.get("phone")?.trim();
      const email = url.searchParams.get("email")?.trim();
      const duplicate = state.leads.some(
        (l) => (phone && l.phone === phone) || (email && l.email === email),
      );
      return route.fulfill({ status: 200, json: { duplicate } });
    }

    if (path === "/v1/cpos/crm/leads/due-followups") {
      const due = state.leads.filter((l) => Boolean(l.followUpAt));
      return route.fulfill({
        status: 200,
        json: { content: due, totalElements: due.length, totalPages: 1, number: 0, size: 20 },
      });
    }

    if (path === "/v1/cpos/crm/leads/stale") {
      const staleDays = Number(url.searchParams.get("staleDays") || 7);
      const stale = state.leads.filter(
        (l) => l.stage !== "CLOSED" && l.stage !== "LOST" && l.daysInStage >= staleDays,
      );
      return route.fulfill({ status: 200, json: stale });
    }

    if (path === "/v1/cpos/crm/leads/pending-approval") {
      return route.fulfill({
        status: 200,
        json: state.leads.filter((l) => l.approvalStatus === "PENDING_APPROVAL"),
      });
    }

    if (path === "/v1/cpos/crm/leads/import" && method === "POST") {
      const rawBody = req.postDataBuffer()?.toString("utf-8") ?? "";
      const csvLines = rawBody
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.includes(",") && !s.startsWith("Content-") && !s.startsWith("--"));
      let created = 0;
      let duplicates = 0;
      for (let i = 1; i < csvLines.length; i++) {
        const cols = csvLines[i].split(",").map((c) => c.trim());
        const [leadName, phone, email, source, stage, budget] = cols;
        if (!leadName) continue;
        const dup = state.leads.some((l) => (phone && l.phone === phone) || (email && l.email === email));
        if (dup) {
          duplicates++;
          continue;
        }
        const id = next();
        const lead = {
          id,
          leadName,
          phone: phone || null,
          email: email || null,
          source: (source || "PORTAL").toUpperCase(),
          stage: STAGE_ORDER.includes((stage || "").toUpperCase()) ? stage.toUpperCase() : "NEW",
          leadType: "APARTMENT",
          budgetLakhs: Number(budget) || 0,
          budgetDisplay: budget ? `₹${budget} L` : null,
          assignedTo: ADMIN_USER.fullName,
          daysInStage: 0,
          daysTotal: 0,
          aiScore: 60,
          createdAt: now(),
          updatedAt: now(),
          tags: [],
        };
        lead.aiScore = computeScore(lead);
        state.leads.unshift(lead);
        state.activities[id] = [];
        created++;
      }
      return route.fulfill({ status: 200, json: { created, duplicates, errors: 0, errorMessages: [] } });
    }

    if (path === "/v1/cpos/crm/leads/inbound" && method === "POST") {
      const apiKey = req.headers()["x-portal-key"];
      if (!apiKey || apiKey !== state.inboundConfig.apiKey) {
        return route.fulfill({ status: 401, json: { message: "Invalid API key" } });
      }
      const pool = state.inboundConfig.agentPool;
      const assignedTo = pool.length ? pool[state.inboundConfig.rrIndex % pool.length] : null;
      if (pool.length) state.inboundConfig.rrIndex = (state.inboundConfig.rrIndex + 1) % pool.length;
      state.inboundConfig.totalInboundLeads++;

      const id = next();
      const budget = Number(body.budgetLakhs) || 0;
      const lead = {
        id,
        leadName: body.name || "Unknown",
        phone: body.phone || null,
        email: body.email || null,
        source: "PORTAL",
        stage: "NEW",
        leadType: body.propertyType || "APARTMENT",
        budgetLakhs: budget,
        budgetDisplay: budget > 0 ? `₹${budget} L` : null,
        assignedTo,
        daysInStage: 0,
        daysTotal: 0,
        aiScore: 0,
        createdAt: now(),
        updatedAt: now(),
        tags: [],
      };
      lead.aiScore = computeScore(lead);
      state.leads.unshift(lead);
      state.activities[id] = [
        {
          id: next(),
          activityType: "NOTE",
          note: `Inbound lead from ${body.portal || "PORTAL"}`,
          createdBy: "System",
          createdAt: now(),
        },
      ];
      return route.fulfill({ status: 200, json: lead });
    }

    if (path === "/v1/cpos/crm/leads" && method === "GET") {
      const stage = url.searchParams.get("stage");
      const rows = stage ? state.leads.filter((l) => l.stage === stage) : state.leads;
      return route.fulfill({
        status: 200,
        json: { content: rows, totalElements: rows.length, totalPages: 1, number: 0, size: 100 },
      });
    }

    if (path === "/v1/cpos/crm/leads" && method === "POST") {
      const id = next();
      const lead = {
        id,
        leadName: body.leadName,
        email: body.email || null,
        phone: body.phone || null,
        source: body.source || "PORTAL",
        stage: "NEW",
        leadType: body.leadType || "APARTMENT",
        budgetLakhs: Number(body.budgetLakhs) || 0,
        budgetDisplay: body.budgetDisplay || null,
        assignedTo: body.assignedTo || ADMIN_USER.fullName,
        daysInStage: 0,
        daysTotal: 0,
        aiScore: 0,
        createdAt: now(),
        updatedAt: now(),
        tags: [],
      };
      lead.aiScore = computeScore(lead);
      state.leads.unshift(lead);
      state.activities[id] = [];
      return route.fulfill({ status: 200, json: lead });
    }

    const leadMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)$/);
    if (leadMatch) {
      const id = Number(leadMatch[1]);
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return route.fulfill({ status: 404, json: { message: "Lead not found" } });
      if (method === "GET") {
        return route.fulfill({ status: 200, json: { ...lead, activities: state.activities[id] || [] } });
      }
      if (method === "DELETE") {
        state.leads = state.leads.filter((l) => l.id !== id);
        return route.fulfill({ status: 204, body: "" });
      }
    }

    const stageMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/stage$/);
    if (stageMatch && method === "PUT") {
      const id = Number(stageMatch[1]);
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return route.fulfill({ status: 404, json: { message: "Lead not found" } });
      const target = String(body.stage || "").toUpperCase();
      if (target === "LOST") {
        lead.stage = "LOST";
        lead.updatedAt = now();
        state.activities[id] = [
          {
            id: next(),
            activityType: "LOST",
            note: body.reason || "Marked lost",
            createdBy: ADMIN_USER.fullName,
            createdAt: now(),
          },
          ...(state.activities[id] || []),
        ];
        return route.fulfill({ status: 200, json: lead });
      }
      const newIdx = STAGE_ORDER.indexOf(target);
      if (newIdx > STAGE_ORDER.indexOf("QUALIFIED") && lead.approvalStatus !== "APPROVED") {
        return route.fulfill({
          status: 409,
          json: { message: "Approval is required before advancing beyond QUALIFIED" },
        });
      }
      lead.stage = target;
      lead.daysInStage = 0;
      lead.aiScore = computeScore(lead);
      lead.updatedAt = now();
      return route.fulfill({ status: 200, json: lead });
    }

    const assignMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/assign$/);
    if (assignMatch && method === "PUT") {
      const id = Number(assignMatch[1]);
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return route.fulfill({ status: 404, json: { message: "Lead not found" } });
      lead.assignedTo = body.agentName;
      return route.fulfill({ status: 200, json: lead });
    }

    const actMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/activities$/);
    if (actMatch && method === "POST") {
      const id = Number(actMatch[1]);
      const act = {
        id: next(),
        activityType: String(body.type || "NOTE").toUpperCase(),
        note: body.note,
        createdBy: ADMIN_USER.fullName,
        createdAt: now(),
      };
      state.activities[id] = [act, ...(state.activities[id] || [])];
      return route.fulfill({ status: 200, json: act });
    }

    const callMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/calls$/);
    if (callMatch && method === "POST") {
      const id = Number(callMatch[1]);
      const lead = state.leads.find((l) => l.id === id);
      if (lead && body.followUpAt) {
        lead.followUpAt = body.followUpAt;
        lead.followUpNote = "Scheduled callback";
      }
      const act = {
        id: next(),
        activityType: "CALL",
        note: `Call ${String(body.outcome || "").toLowerCase()} (${body.durationMin || 0} min)${body.notes ? `: ${body.notes}` : ""}`,
        createdBy: ADMIN_USER.fullName,
        callOutcome: body.outcome,
        callDurationMin: body.durationMin,
        createdAt: now(),
      };
      state.activities[id] = [act, ...(state.activities[id] || [])];
      return route.fulfill({ status: 200, json: act });
    }

    const smsMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/sms$/);
    if (smsMatch && method === "POST") {
      const id = Number(smsMatch[1]);
      const act = {
        id: next(),
        activityType: "NOTE",
        note: `SMS sent: ${body.message}`,
        createdBy: ADMIN_USER.fullName,
        createdAt: now(),
      };
      state.activities[id] = [act, ...(state.activities[id] || [])];
      return route.fulfill({ status: 200, body: "" });
    }

    const emailMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/send-email$/);
    if (emailMatch && method === "POST") {
      const id = Number(emailMatch[1]);
      const act = {
        id: next(),
        activityType: "EMAIL",
        note: `Email sent: ${body.subject}`,
        createdBy: ADMIN_USER.fullName,
        createdAt: now(),
      };
      state.activities[id] = [act, ...(state.activities[id] || [])];
      return route.fulfill({ status: 200, json: act });
    }

    const followMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/followup$/);
    if (followMatch && method === "PUT") {
      const id = Number(followMatch[1]);
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return route.fulfill({ status: 404, json: { message: "Lead not found" } });
      lead.followUpAt = body.followUpAt;
      lead.followUpNote = body.note || null;
      return route.fulfill({ status: 200, json: lead });
    }

    const reqApprovalMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/request-approval$/);
    if (reqApprovalMatch && method === "POST") {
      const id = Number(reqApprovalMatch[1]);
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return route.fulfill({ status: 404, json: { message: "Lead not found" } });
      lead.approvalStatus = "PENDING_APPROVAL";
      lead.approvalReason = body.reason;
      state.activities[id] = [
        { id: next(), activityType: "NOTE", note: `Approval requested: ${body.reason}`, createdBy: ADMIN_USER.fullName, createdAt: now() },
        ...(state.activities[id] || []),
      ];
      return route.fulfill({ status: 200, json: lead });
    }

    const approveMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/approve$/);
    if (approveMatch && method === "POST") {
      const id = Number(approveMatch[1]);
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return route.fulfill({ status: 404, json: { message: "Lead not found" } });
      lead.approvalStatus = body.approve ? "APPROVED" : "REJECTED";
      lead.approvalComment = body.comment || null;
      if (body.approve) lead.stage = "NEGOTIATION";
      state.activities[id] = [
        {
          id: next(),
          activityType: "NOTE",
          note: `${body.approve ? "✓ Approved" : "✗ Rejected"}${body.comment ? `: ${body.comment}` : ""}`,
          createdBy: ADMIN_USER.fullName,
          createdAt: now(),
        },
        ...(state.activities[id] || []),
      ];
      return route.fulfill({ status: 200, json: lead });
    }

    const docsMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/documents$/);
    if (docsMatch) {
      const id = Number(docsMatch[1]);
      if (method === "GET") return route.fulfill({ status: 200, json: state.documents[id] || [] });
      if (method === "POST") {
        const doc = {
          id: next(),
          leadId: id,
          fileName: "kyc-passport.pdf",
          fileUrl: "/uploads/kyc-passport.pdf",
          fileSize: 4096,
          mimeType: "application/pdf",
          uploadedBy: ADMIN_USER.fullName,
          createdAt: now(),
        };
        state.documents[id] = [doc, ...(state.documents[id] || [])];
        return route.fulfill({ status: 201, json: doc });
      }
    }

    const delDocMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/documents\/(\d+)$/);
    if (delDocMatch && method === "DELETE") {
      const leadId = Number(delDocMatch[1]);
      const docId = Number(delDocMatch[2]);
      state.documents[leadId] = (state.documents[leadId] || []).filter((d) => d.id !== docId);
      return route.fulfill({ status: 204, body: "" });
    }

    if (path === "/v1/cpos/crm/tags" && method === "GET") return route.fulfill({ status: 200, json: state.tags });
    if (path === "/v1/cpos/crm/tags" && method === "POST") {
      const tag = { id: next(), name: body.name, color: body.color || "#4F6AF5" };
      state.tags.push(tag);
      return route.fulfill({ status: 201, json: tag });
    }
    const delTagMatch = path.match(/^\/v1\/cpos\/crm\/tags\/(\d+)$/);
    if (delTagMatch && method === "DELETE") {
      const tagId = Number(delTagMatch[1]);
      state.tags = state.tags.filter((t) => t.id !== tagId);
      return route.fulfill({ status: 204, body: "" });
    }

    const leadTagMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/tags\/(\d+)$/);
    if (leadTagMatch) {
      const leadId = Number(leadTagMatch[1]);
      const tagId = Number(leadTagMatch[2]);
      const lead = state.leads.find((l) => l.id === leadId);
      const tag = state.tags.find((t) => t.id === tagId);
      if (!lead) return route.fulfill({ status: 404, json: { message: "Lead not found" } });
      if (method === "POST" && tag) {
        if (!lead.tags.some((t: any) => t.id === tagId)) lead.tags.push(tag);
      } else if (method === "DELETE") {
        lead.tags = lead.tags.filter((t: any) => t.id !== tagId);
      }
      return route.fulfill({ status: 200, json: lead });
    }

    if (path === "/v1/cpos/crm/export/leads.csv") {
      const header = "ID,Lead Name,Email,Phone,Source,Stage,Budget (L)\n";
      const rows = state.leads.map((l) => `${l.id},${l.leadName},${l.email || ""},${l.phone || ""},${l.source},${l.stage},${l.budgetLakhs}`).join("\n");
      return route.fulfill({
        status: 200,
        headers: { "Content-Type": "text/csv;charset=UTF-8", "Content-Disposition": 'attachment; filename="crm-leads.csv"' },
        body: header + rows,
      });
    }

    if (path === "/v1/cpos/crm/analytics") {
      const total = state.leads.length;
      const closed = state.leads.filter((l) => l.stage === "CLOSED").length;
      const funnel = STAGE_ORDER.map((stage) => {
        const idx = STAGE_ORDER.indexOf(stage);
        const count = state.leads.filter((l) => STAGE_ORDER.indexOf(l.stage) >= idx).length;
        return { stage, count, pct: total ? Math.round((count * 100) / total) : 0 };
      });
      const sourceBreakdown: Record<string, number> = {};
      for (const l of state.leads) sourceBreakdown[l.source] = (sourceBreakdown[l.source] || 0) + 1;

      const allActs = Object.values(state.activities).flat();
      const outcomeCounts: Record<string, number> = {};
      for (const a of allActs) {
        if (a.activityType === "CALL" && a.callOutcome) {
          outcomeCounts[a.callOutcome] = (outcomeCounts[a.callOutcome] || 0) + 1;
        }
      }
      const callOutcomes = Object.entries(outcomeCounts).map(([outcome, count]) => ({ outcome, count }));
      const hourlyActivity = Array.from({ length: 24 }, (_, hour) => ({
        hour,
        count: hour === 10 ? allActs.length : 0,
      }));
      const byStage = STAGE_ORDER.map((stage) => {
        const sl = state.leads.filter((l) => l.stage === stage);
        const prob = STAGE_PROB[stage] ?? 0;
        const weightedRevenueLakhs = sl.reduce((s, l) => s + Math.round((l.budgetLakhs * prob) / 100), 0);
        return { stage, leads: sl.length, probabilityPct: prob, weightedRevenueLakhs };
      });
      const weightedRevenueLakhs = byStage.reduce((s, x) => s + x.weightedRevenueLakhs, 0);
      return route.fulfill({
        status: 200,
        json: {
          totalLeads: total,
          overallConversionPct: total ? Math.round((closed * 100) / total) : 0,
          avgDaysTotal: total ? state.leads.reduce((s, l) => s + l.daysTotal, 0) / total : 0,
          hotLeads: state.leads.filter((l) => l.stage === "CLOSED" || (l.budgetLakhs >= 200 && l.stage === "NEGOTIATION")).length,
          funnel,
          sourceBreakdown,
          stageVelocity: { NEW: 1, SITE_VISIT: 9 },
          agentStats: [],
          callOutcomes,
          hourlyActivity,
          forecast: {
            weightedRevenueLakhs,
            totalPipelineLeads: state.leads.filter((l) => l.stage !== "CLOSED" && l.stage !== "LOST").length,
            byStage,
          },
        },
      });
    }

    if (path === "/v1/cpos/crm/leaderboard") {
      const byAgent: Record<string, { closed: number; rev: number }> = {};
      for (const l of state.leads.filter((x) => x.stage === "CLOSED" && x.assignedTo)) {
        const cur = byAgent[l.assignedTo] || { closed: 0, rev: 0 };
        cur.closed++;
        cur.rev += l.budgetLakhs || 0;
        byAgent[l.assignedTo] = cur;
      }
      const rows = Object.entries(byAgent)
        .sort((a, b) => b[1].closed - a[1].closed)
        .map(([agent, stat], idx) => ({
          rank: idx + 1,
          agent,
          closedLeads: stat.closed,
          revenueLakhs: stat.rev,
          totalLeads: state.leads.length,
          score: Math.min(100, stat.closed * 10 + Math.floor(stat.rev / 10)),
        }));
      return route.fulfill({ status: 200, json: rows });
    }

    if (path === "/v1/cpos/crm/targets" && method === "GET") {
      const hydrated = state.salesTargets.map((t) => {
        const closed = state.leads.filter((l) => l.stage === "CLOSED" && l.assignedTo === t.agentName);
        const actualLeadsClosed = closed.length;
        const actualRevenueLakhs = closed.reduce((s, l) => s + (l.budgetLakhs || 0), 0);
        return {
          ...t,
          actualLeadsClosed,
          actualRevenueLakhs,
          closedPct: t.targetLeadsClosed ? Math.min(100, Math.round((actualLeadsClosed * 100) / t.targetLeadsClosed)) : 0,
          revenuePct: t.targetRevenueLakhs ? Math.min(100, Math.round((actualRevenueLakhs * 100) / t.targetRevenueLakhs)) : 0,
        };
      });
      return route.fulfill({ status: 200, json: hydrated });
    }

    if (path === "/v1/cpos/crm/targets" && method === "PUT") {
      const existing = state.salesTargets.find(
        (t) => t.agentName === body.agentName && t.periodMonth === body.month && t.periodYear === body.year,
      );
      if (existing) {
        existing.targetLeadsClosed = body.targetLeadsClosed;
        existing.targetRevenueLakhs = body.targetRevenueLakhs;
        return route.fulfill({ status: 200, json: existing });
      }
      const created = {
        id: next(),
        agentName: body.agentName,
        periodMonth: body.month,
        periodYear: body.year,
        targetLeadsClosed: body.targetLeadsClosed,
        targetRevenueLakhs: body.targetRevenueLakhs,
        actualLeadsClosed: 1,
        actualRevenueLakhs: 260,
        closedPct: 20,
        revenuePct: 52,
      };
      state.salesTargets.push(created);
      return route.fulfill({ status: 200, json: created });
    }

    if (path === "/v1/cpos/crm/brokers" && method === "GET") return route.fulfill({ status: 200, json: state.brokers });
    if (path === "/v1/cpos/crm/brokers" && method === "POST") {
      const broker = { id: next(), ...body, totalLeads: 0, closedLeads: 0, totalCommissionLakhs: 0 };
      state.brokers.push(broker);
      return route.fulfill({ status: 200, json: broker });
    }
    if (path === "/v1/cpos/crm/commissions") return route.fulfill({ status: 200, json: state.commissions });

    const linkMatch = path.match(/^\/v1\/cpos\/crm\/brokers\/(\d+)\/link\/(\d+)$/);
    if (linkMatch && method === "POST") {
      const broker = state.brokers.find((b) => b.id === Number(linkMatch[1]));
      const lead = state.leads.find((l) => l.id === Number(linkMatch[2]));
      const comm = {
        id: next(),
        brokerId: broker.id,
        brokerName: broker.brokerName,
        firmName: broker.firmName,
        leadId: lead.id,
        leadName: lead.leadName,
        budgetLakhs: lead.budgetLakhs,
        leadStage: lead.stage,
        commissionRate: broker.commissionRate,
        commissionLakhs: Number(((broker.commissionRate * lead.budgetLakhs) / 100).toFixed(2)),
        status: "PENDING",
        createdAt: now(),
      };
      state.commissions.push(comm);
      return route.fulfill({ status: 200, json: comm });
    }

    const appCommMatch = path.match(/^\/v1\/cpos\/crm\/commissions\/(\d+)\/approve$/);
    if (appCommMatch && method === "PUT") {
      const c = state.commissions.find((x) => x.id === Number(appCommMatch[1]));
      c.status = "APPROVED";
      return route.fulfill({ status: 200, json: c });
    }

    if (path === "/v1/cpos/crm/email-templates" && method === "GET") {
      return route.fulfill({ status: 200, json: state.emailTemplates });
    }
    if (path === "/v1/cpos/crm/email-templates" && method === "POST") {
      const tpl = { id: next(), ...body, createdBy: ADMIN_USER.fullName, createdAt: now(), updatedAt: now() };
      state.emailTemplates.push(tpl);
      return route.fulfill({ status: 201, json: tpl });
    }

    if (path === "/v1/cpos/crm/email-campaigns" && method === "GET") {
      return route.fulfill({ status: 200, json: state.emailCampaigns });
    }
    if (path === "/v1/cpos/crm/email-campaigns" && method === "POST") {
      const matched = state.leads.filter(
        (l) =>
          l.email &&
          (!body.filterStage || l.stage === body.filterStage) &&
          (!body.filterSource || l.source === body.filterSource),
      );
      const camp = {
        id: next(),
        ...body,
        sentCount: matched.length,
        createdBy: ADMIN_USER.fullName,
        sentAt: now(),
      };
      state.emailCampaigns.unshift(camp);
      return route.fulfill({ status: 200, json: camp });
    }

    if (path === "/v1/cpos/crm/drip-sequences" && method === "GET") {
      return route.fulfill({ status: 200, json: state.dripSequences });
    }
    if (path === "/v1/cpos/crm/drip-sequences" && method === "POST") {
      const seq = { id: next(), ...body };
      state.dripSequences.push(seq);
      return route.fulfill({ status: 200, json: seq });
    }
    const delSeqMatch = path.match(/^\/v1\/cpos\/crm\/drip-sequences\/(\d+)$/);
    if (delSeqMatch && method === "DELETE") {
      state.dripSequences = state.dripSequences.filter((s) => s.id !== Number(delSeqMatch[1]));
      return route.fulfill({ status: 204, body: "" });
    }

    if (path === "/v1/cpos/crm/integrations") {
      return route.fulfill({ status: 200, json: state.inboundConfig });
    }
    if (path === "/v1/cpos/crm/integrations/agents" && method === "PUT") {
      state.inboundConfig.agentPool = body.agents || [];
      return route.fulfill({ status: 200, json: state.inboundConfig });
    }
    if (path === "/v1/cpos/crm/integrations/whatsapp" && method === "PUT") {
      state.inboundConfig.autoWhatsappEnabled = Boolean(body.enabled);
      if (body.template) state.inboundConfig.autoWhatsappTemplate = body.template;
      return route.fulfill({ status: 200, json: state.inboundConfig });
    }
    if (path === "/v1/cpos/crm/leads/inbound/parse-email" && method === "POST") {
      const text = String(body.rawEmailText || "");
      const nameMatch = text.match(/name\s*[:\-]\s*(.+)/i);
      const phoneMatch = text.match(/(\+?91[\s\-]?[6-9]\d{9}|[6-9]\d{9})/);
      const budgetMatch = text.match(/(\d{2,4})\s*(?:L|Lakhs?|Lac)/i);
      const id = next();
      const lead = {
        id,
        leadName: nameMatch ? nameMatch[1].trim() : "Portal Prospect",
        phone: phoneMatch ? phoneMatch[1].trim() : null,
        email: null,
        source: "PORTAL",
        stage: "NEW",
        leadType: "APARTMENT",
        budgetLakhs: budgetMatch ? Number(budgetMatch[1]) : 0,
        assignedTo: state.inboundConfig.agentPool[0] || ADMIN_USER.fullName,
        daysInStage: 0,
        daysTotal: 0,
        aiScore: 65,
        createdAt: now(),
        updatedAt: now(),
        tags: [],
      };
      state.leads.unshift(lead);
      state.activities[id] = [];
      return route.fulfill({ status: 200, json: lead });
    }

    if (path === "/v1/cpos/crm/pipelines" && method === "GET") return route.fulfill({ status: 200, json: state.pipelines });
    if (path === "/v1/cpos/crm/pipelines" && method === "POST") {
      const p = { id: next(), ...body };
      state.pipelines.push(p);
      return route.fulfill({ status: 201, json: p });
    }
    const delPipe = path.match(/^\/v1\/cpos\/crm\/pipelines\/(\d+)$/);
    if (delPipe && method === "DELETE") {
      state.pipelines = state.pipelines.filter((p) => p.id !== Number(delPipe[1]));
      return route.fulfill({ status: 204, body: "" });
    }

    if (path === "/v1/cpos/crm/units" && method === "GET") return route.fulfill({ status: 200, json: state.units });
    if (path === "/v1/cpos/crm/units" && method === "POST") {
      const u = { id: next(), ...body, status: "AVAILABLE", heldByLeadId: null };
      state.units.push(u);
      return route.fulfill({ status: 201, json: u });
    }
    const linkUnit = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/link-unit\/(\d+)$/);
    if (linkUnit && method === "POST") {
      const lead = state.leads.find((l) => l.id === Number(linkUnit[1]));
      const unit = state.units.find((u) => u.id === Number(linkUnit[2]));
      if (!lead || !unit) return route.fulfill({ status: 404, json: { message: "Not found" } });
      unit.status = "SOFT_HOLD";
      unit.heldByLeadId = lead.id;
      lead.unitId = unit.id;
      lead.unitNumber = unit.unitNumber;
      lead.projectName = lead.projectName || unit.projectName;
      return route.fulfill({ status: 200, json: lead });
    }
    const relUnit = path.match(/^\/v1\/cpos\/crm\/units\/(\d+)\/release$/);
    if (relUnit && method === "POST") {
      const unit = state.units.find((u) => u.id === Number(relUnit[1]));
      if (unit) { unit.status = "AVAILABLE"; unit.heldByLeadId = null; }
      return route.fulfill({ status: 200, json: unit });
    }

    if (path === "/v1/cpos/crm/site-visits" && method === "GET") return route.fulfill({ status: 200, json: state.siteVisits });
    const schedVisit = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/site-visits$/);
    if (schedVisit && method === "POST") {
      const lead = state.leads.find((l) => l.id === Number(schedVisit[1]));
      const conflict = state.siteVisits.find(
        (v) => v.status === "SCHEDULED" && v.agentName === body.agentName && v.scheduledAt === body.scheduledAt,
      );
      if (conflict) {
        return route.fulfill({
          status: 409,
          json: { message: `Agent ${body.agentName} already has a site visit scheduled at ${body.scheduledAt}` },
        });
      }
      const v = { id: next(), leadId: lead.id, leadName: lead.leadName, ...body, status: "SCHEDULED" };
      state.siteVisits.push(v);
      return route.fulfill({ status: 201, json: v });
    }
    const visitStatus = path.match(/^\/v1\/cpos\/crm\/site-visits\/(\d+)\/status$/);
    if (visitStatus && method === "PUT") {
      const v = state.siteVisits.find((x) => x.id === Number(visitStatus[1]));
      if (v) v.status = body.status;
      return route.fulfill({ status: 200, json: v });
    }

    const costMatch = path.match(/^\/v1\/cpos\/crm\/leads\/(\d+)\/cost-sheet$/);
    if (costMatch && method === "POST") {
      const lead = state.leads.find((l) => l.id === Number(costMatch[1]));
      const base = Number(body.basePriceLakhs || lead.budgetLakhs || 100);
      const floorRise = Number(body.floorRiseLakhs ?? 3.5);
      const amenities = 5;
      const taxable = base + floorRise + amenities;
      const gst = Number((taxable * 0.05).toFixed(2));
      const stamp = Number((taxable * 0.06).toFixed(2));
      const reg = 1;
      const total = Number((taxable + gst + stamp + reg).toFixed(2));
      return route.fulfill({
        status: 200,
        json: {
          leadId: lead.id,
          leadName: lead.leadName,
          unitNumber: lead.unitNumber || null,
          projectName: lead.projectName || null,
          basePriceLakhs: base,
          floorRiseLakhs: floorRise,
          amenitiesAndParkingLakhs: amenities,
          taxableValueLakhs: taxable,
          gstPct: 5,
          gstLakhs: gst,
          stampDutyPct: 6,
          stampDutyLakhs: stamp,
          registrationLakhs: reg,
          totalAllInclusiveLakhs: total,
          paymentPlan: [
            { milestone: "Booking Token (10%)", percentage: 10, amountLakhs: Number((total * 0.1).toFixed(2)) },
            { milestone: "Agreement Execution (15%)", percentage: 15, amountLakhs: Number((total * 0.15).toFixed(2)) },
            { milestone: "Plinth & Structural Slabs (45%)", percentage: 45, amountLakhs: Number((total * 0.45).toFixed(2)) },
            { milestone: "Brickwork & Finishing (20%)", percentage: 20, amountLakhs: Number((total * 0.2).toFixed(2)) },
            { milestone: "Possession & Registration (10%)", percentage: 10, amountLakhs: Number((total * 0.1).toFixed(2)) },
          ],
        },
      });
    }

    if (path === "/v1/cpos/crm/prelaunch" && method === "GET") return route.fulfill({ status: 200, json: state.prelaunch });
    if (path === "/v1/cpos/crm/prelaunch" && method === "POST") {
      const r = { id: next(), ...body, status: "REGISTERED", createdAt: now() };
      state.prelaunch.unshift(r);
      return route.fulfill({ status: 201, json: r });
    }
    const convPre = path.match(/^\/v1\/cpos\/crm\/prelaunch\/(\d+)\/convert$/);
    if (convPre && method === "POST") {
      const reg = state.prelaunch.find((r) => r.id === Number(convPre[1]));
      const id = next();
      const lead = {
        id,
        leadName: reg.fullName,
        phone: reg.phone,
        email: reg.email || null,
        source: "PRE_LAUNCH",
        stage: "NEW",
        leadType: reg.preferredConfig || "APARTMENT",
        budgetLakhs: reg.budgetLakhs || 0,
        projectName: reg.projectName,
        assignedTo: ADMIN_USER.fullName,
        daysInStage: 0,
        daysTotal: 0,
        aiScore: 68,
        createdAt: now(),
        updatedAt: now(),
        tags: [],
      };
      reg.status = "CONVERTED";
      reg.convertedLeadId = id;
      state.leads.unshift(lead);
      state.activities[id] = [];
      return route.fulfill({ status: 200, json: lead });
    }

    if (path === "/v1/cpos/crm/workflows" && method === "GET") return route.fulfill({ status: 200, json: state.workflows });
    if (path === "/v1/cpos/crm/workflows" && method === "POST") {
      const w = { id: next(), ...body, executionCount: 0 };
      state.workflows.unshift(w);
      return route.fulfill({ status: 201, json: w });
    }
    const togWf = path.match(/^\/v1\/cpos\/crm\/workflows\/(\d+)\/toggle$/);
    if (togWf && method === "PUT") {
      const w = state.workflows.find((x) => x.id === Number(togWf[1]));
      if (w) w.active = Boolean(body.active);
      return route.fulfill({ status: 200, json: w });
    }
    const delWf = path.match(/^\/v1\/cpos\/crm\/workflows\/(\d+)$/);
    if (delWf && method === "DELETE") {
      state.workflows = state.workflows.filter((x) => x.id !== Number(delWf[1]));
      return route.fulfill({ status: 204, body: "" });
    }

    if (path === "/v1/cpos/crm/reports/query" && method === "POST") {
      const matched = state.leads.filter((l) => {
        if (body.stages?.length && !body.stages.includes(l.stage)) return false;
        if (body.sources?.length && !body.sources.includes(l.source)) return false;
        if (body.minBudgetLakhs && l.budgetLakhs < body.minBudgetLakhs) return false;
        if (body.minScore && l.aiScore < body.minScore) return false;
        return true;
      });
      const totalBudgetLakhs = matched.reduce((s, l) => s + (l.budgetLakhs || 0), 0);
      const avgScore = matched.length ? matched.reduce((s, l) => s + l.aiScore, 0) / matched.length : 0;
      return route.fulfill({
        status: 200,
        json: { totalMatched: matched.length, totalBudgetLakhs, avgScore, rows: matched },
      });
    }

    const payComm = path.match(/^\/v1\/cpos\/crm\/commissions\/(\d+)\/payout$/);
    if (payComm && method === "POST") {
      const c = state.commissions.find((x) => x.id === Number(payComm[1]));
      if (c) {
        c.status = "PAID";
        c.paidAt = now();
        c.paymentReference = body.paymentReference || "UTR123";
        c.paymentMethod = body.paymentMethod || "NEFT";
        c.glVoucherNumber = `GL-CRM-${c.id}`;
      }
      return route.fulfill({ status: 200, json: c });
    }

    if (path === "/v1/cpos/crm/broker-portal/summary" && method === "GET") {
      const bid = Number(url.searchParams.get("brokerId") || state.brokers[0]?.id || 1);
      const broker = state.brokers.find((b) => b.id === bid) || state.brokers[0];
      const comms = state.commissions.filter((c) => c.brokerId === broker.id);
      const sumStatus = (st: string) => comms.filter((c) => c.status === st).reduce((s, c) => s + c.commissionLakhs, 0);
      return route.fulfill({
        status: 200,
        json: {
          broker,
          activeReferrals: comms.length,
          closedReferrals: 0,
          pendingCommissionLakhs: sumStatus("PENDING"),
          approvedCommissionLakhs: sumStatus("APPROVED"),
          paidCommissionLakhs: sumStatus("PAID"),
          leads: [],
          commissions: comms,
        },
      });
    }
    const brokerSub = path.match(/^\/v1\/cpos\/crm\/broker-portal\/(\d+)\/submit-lead$/);
    if (brokerSub && method === "POST") {
      const broker = state.brokers.find((b) => b.id === Number(brokerSub[1]));
      const lid = next();
      const lead = {
        id: lid,
        leadName: body.leadName,
        phone: body.phone || null,
        source: "BROKER",
        stage: "NEW",
        leadType: "APARTMENT",
        budgetLakhs: Number(body.budgetLakhs) || 0,
        assignedTo: ADMIN_USER.fullName,
        daysInStage: 0,
        daysTotal: 0,
        aiScore: 60,
        createdAt: now(),
        updatedAt: now(),
        tags: [],
      };
      state.leads.unshift(lead);
      state.activities[lid] = [];
      const comm = {
        id: next(),
        brokerId: broker.id,
        brokerName: broker.brokerName,
        leadId: lid,
        leadName: lead.leadName,
        budgetLakhs: lead.budgetLakhs,
        leadStage: "NEW",
        commissionRate: broker.commissionRate,
        commissionLakhs: Number(((broker.commissionRate * lead.budgetLakhs) / 100).toFixed(2)),
        status: "PENDING",
        createdAt: now(),
      };
      state.commissions.push(comm);
      return route.fulfill({ status: 201, json: comm });
    }

    return route.fulfill({ status: 404, json: { message: `Unhandled mock route: ${method} ${path}` } });
  });
}
