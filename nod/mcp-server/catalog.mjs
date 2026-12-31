import fs from "node:fs";
import path from "node:path";

/**
 * Canonical registry mapping all 10 Mana web portals and all 10 Mana mobile apps
 * to their Nod skill guide, n8n workflow domains, and Human-in-the-Loop Trust Check defaults.
 */
export const WEB_PORTALS = [
  {
    id: "resident",
    surface: "web",
    name: "Mana Resident App",
    repo: "mana-resident-app",
    skill: "mana-resident-lifestyle",
    domains: [
      "amenities",
      "community",
      "events",
      "experiences",
      "food-kitchen",
      "group-buying",
      "helpdesk",
      "home-services",
      "marketplace",
      "mobility",
      "pet-registry",
      "privacy",
      "professional-network",
      "profile",
      "split-finance",
      "vehicle-care",
      "wellness",
    ],
    defaultWorkflows: ["ticket-triage", "community-feed-moderator", "community-bylaws-info-guide"],
    guardrails: ["Never expose another flat's private data.", "Never trigger payments or bookings without Trust Check approval."],
  },
  {
    id: "community-admin",
    surface: "web",
    name: "Mana Community Admin",
    repo: "mana-community-admin",
    skill: "mana-community-admin",
    domains: [
      "admin",
      "amenities",
      "community",
      "cpos",
      "events",
      "finance",
      "governance",
      "helpdesk",
      "infra",
      "iot",
      "notices",
      "parking",
      "privacy",
      "procurement-inventory",
      "safety",
    ],
    defaultWorkflows: [
      "cpos-tenant-kyc-compliance-screener",
      "cpos-lease-rent-escalation-calculator",
      "receipt-parse",
      "notice-statutory-formatter",
    ],
    guardrails: ["Require Trust Check approval for broadcasts, KYC status changes, or financial impact >= INR 25,000.", "Format-only GSTIN validation must stay MANUAL_REVIEW."],
  },
  {
    id: "super-admin",
    surface: "web",
    name: "Mana Super Admin",
    repo: "mana-super-admin",
    skill: "mana-community-admin",
    domains: ["admin", "auth", "community", "cpos", "finance", "governance", "insurance", "privacy", "professional-network", "safety"],
    defaultWorkflows: ["admin-platform-ops-analyzer", "admin-architecture-change-review", "community-feed-moderator"],
    guardrails: ["Two-person / explicit human approval required for tenant, role, architecture, or production actions.", "Never approve deployments or rotate secrets automatically."],
  },
  {
    id: "vendor",
    surface: "web",
    name: "Mana Vendor Portal",
    repo: "mana-vendor-portal",
    skill: "mana-commerce-vendor",
    domains: ["food-kitchen", "group-buying", "marketplace", "procurement-inventory", "finance"],
    defaultWorkflows: ["marketplace-listing-screener", "group-buying-deal-audit", "receipt-parse"],
    guardrails: ["Never modify payout bank details or settle refunds without human approval."],
  },
  {
    id: "sports",
    surface: "web",
    name: "Mana Sports Portal",
    repo: "mana-sports-portal",
    skill: "mana-sports-academy",
    domains: ["sports", "academy", "amenities", "events", "insurance"],
    defaultWorkflows: ["sports-fixture-scheduler", "sports-registration-screener", "sports-match-recap"],
    guardrails: ["Scoring anomalies and auction integrity flags require human referee review."],
  },
  {
    id: "healthcare",
    surface: "web",
    name: "Mana Healthcare Portal",
    repo: "mana-healthcare-portal",
    skill: "mana-healthcare-safety",
    domains: ["health", "wellness", "insurance", "privacy"],
    defaultWorkflows: ["health-provider-operations", "health-dashboard", "health-appointments-care-journey"],
    guardrails: [
      "Administrative and general educational assistance only — never diagnose, prescribe, or alter clinical plans.",
      "Send de-identified, minimum-necessary data only; never delay emergency services.",
    ],
  },
  {
    id: "service-provider",
    surface: "web",
    name: "Mana Service Provider Portal",
    repo: "mana-service-provider-portal",
    skill: "mana-commerce-vendor",
    domains: ["home-services", "helpdesk", "procurement-inventory", "vehicle-care"],
    defaultWorkflows: ["ticket-triage", "helpdesk-ai-classification", "service-bookings"],
    guardrails: ["Never close high-risk safety tickets or issue invoices without provider sign-off."],
  },
  {
    id: "operations",
    surface: "web",
    name: "Mana Operations App",
    repo: "mana-operations-app",
    skill: "mana-gate-operations",
    domains: ["safety", "parking", "infra", "iot", "helpdesk", "auth"],
    defaultWorkflows: ["safety-visitor-screening-auditor", "safety-anpr-parking-enforcer", "smart-turnstile-access-review"],
    guardrails: ["Advisory only — never unlock gates, override boom barriers, or delay emergency SOS dispatch."],
  },
  {
    id: "workforce",
    surface: "web",
    name: "Mana Workforce Portal",
    repo: "mana-workforce-portal",
    skill: "mana-workforce-hrm",
    domains: ["jobs", "professional-network", "home-services", "admin", "privacy"],
    defaultWorkflows: ["worker-schedule", "worker-leaves", "safety-staff-kyc-attendance-guardian"],
    guardrails: ["Payroll, termination, and background KYC actions require HR human approval."],
  },
  {
    id: "education",
    surface: "web",
    name: "Mana Education Portal",
    repo: "mana-education-portal",
    skill: "mana-sports-academy",
    domains: ["academy", "events", "mobility", "notices", "privacy"],
    defaultWorkflows: ["admin-announcement-optimize", "event-proposal-screener"],
    guardrails: ["Strict child-safety and privacy controls; never expose student personal data to unapproved prompts."],
  },
];

export const MOBILE_APPS = [
  {
    id: "community",
    surface: "mobile",
    name: "Mana Community",
    identifier: "com.manacommunity.mobile",
    skill: "mana-resident-lifestyle",
    domains: ["amenities", "community", "events", "experiences", "food-kitchen", "group-buying", "health", "helpdesk", "home-services", "marketplace", "mobility", "pet-registry", "profile", "split-finance", "vehicle-care", "wellness"],
    defaultWorkflows: ["mobile-ai-assistant", "ticket-triage", "community-bylaws-info-guide"],
    guardrails: ["Never expose other households' private records.", "Emergency SOS bypasses AI and calls local services first."],
  },
  {
    id: "gate",
    surface: "mobile",
    name: "Mana Gate",
    identifier: "com.manacommunity.gate",
    skill: "mana-gate-operations",
    domains: ["safety", "parking", "iot", "auth"],
    defaultWorkflows: ["safety-visitor-screening-auditor", "safety-anpr-parking-enforcer", "smart-turnstile-access-review"],
    guardrails: ["Never auto-unlock physical gates or delay emergency access."],
  },
  {
    id: "partner",
    surface: "mobile",
    name: "Mana Partner",
    identifier: "com.manacommunity.partner",
    skill: "mana-commerce-vendor",
    domains: ["food-kitchen", "group-buying", "marketplace", "procurement-inventory", "vehicle-care", "experiences"],
    defaultWorkflows: ["marketplace-listing-screener", "receipt-parse", "food-kitchen-prep-delay-sentinel"],
    guardrails: ["Require merchant approval before refunds, price changes, or payout actions."],
  },
  {
    id: "field",
    surface: "mobile",
    name: "Mana Field",
    identifier: "com.manacommunity.field",
    skill: "mana-commerce-vendor",
    domains: ["mobility", "home-services", "food-kitchen", "safety"],
    defaultWorkflows: ["mobile-ai-assistant", "ticket-triage", "mobility-carpool-match-assistant"],
    guardrails: ["Never alter active trip/delivery safety confirmations automatically."],
  },
  {
    id: "sports",
    surface: "mobile",
    name: "Mana Sports",
    identifier: "com.manacommunity.sports",
    skill: "mana-sports-academy",
    domains: ["sports", "academy", "amenities", "insurance"],
    defaultWorkflows: ["sports-fixture-scheduler", "sports-scoring-anomaly-detector", "sports-match-recap"],
    guardrails: ["Referee sign-off required for score overrides or dispute rulings."],
  },
  {
    id: "education",
    surface: "mobile",
    name: "Mana Education",
    identifier: "com.manacommunity.education",
    skill: "mana-sports-academy",
    domains: ["academy", "mobility", "events", "notices"],
    defaultWorkflows: ["mobile-ai-assistant", "admin-announcement-optimize"],
    guardrails: ["Child privacy & school-bus safety notifications require verified guardians."],
  },
  {
    id: "healthpro",
    surface: "mobile",
    name: "Mana Health Pro",
    identifier: "com.manacommunity.healthpro",
    skill: "mana-healthcare-safety",
    domains: ["health", "wellness", "safety", "privacy"],
    defaultWorkflows: ["health-provider-operations", "health-community-emergency", "health-appointments-care-journey"],
    guardrails: ["Non-diagnostic, de-identified assistance only; never delay emergency response."],
  },
  {
    id: "manage",
    surface: "mobile",
    name: "Mana Manage",
    identifier: "com.manacommunity.manage",
    skill: "mana-community-admin",
    domains: ["admin", "cpos", "finance", "governance", "helpdesk", "infra", "iot", "notices", "procurement-inventory", "safety"],
    defaultWorkflows: ["cpos-tenant-kyc-compliance-screener", "cpos-lease-rent-escalation-calculator", "helpdesk-sla-backlog-review"],
    guardrails: ["Require Trust Check approval for broadcasts, KYC changes, or financial actions >= INR 25,000."],
  },
  {
    id: "workforce",
    surface: "mobile",
    name: "Mana Workforce",
    identifier: "com.manacommunity.workforce",
    skill: "mana-workforce-hrm",
    domains: ["jobs", "home-services", "professional-network", "privacy"],
    defaultWorkflows: ["worker-schedule", "worker-leaves", "worker-payments"],
    guardrails: ["Payroll adjustments and leave approvals require manager confirmation."],
  },
  {
    id: "platform",
    surface: "mobile",
    name: "Mana Control",
    identifier: "com.manacommunity.platform",
    skill: "mana-community-admin",
    domains: ["admin", "auth", "infra", "iot", "privacy", "safety"],
    defaultWorkflows: ["admin-platform-ops-analyzer", "admin-architecture-change-review", "auth-anomaly-and-lockout"],
    guardrails: ["SUPER_ADMIN two-person / explicit approval required for platform changes and incident mitigations."],
  },
];

export const ALL_APPS = [...WEB_PORTALS, ...MOBILE_APPS];

export function resolveApp(appId, surface) {
  if (!appId) return null;
  const normalized = String(appId).trim().toLowerCase();
  if (surface === "web") return WEB_PORTALS.find((p) => p.id === normalized) || null;
  if (surface === "mobile") return MOBILE_APPS.find((a) => a.id === normalized) || null;
  return ALL_APPS.find((a) => a.id === normalized) || null;
}

/**
 * Shared Nod Human-in-the-Loop Trust Check evaluator.
 * Mirrors @manacommunityapp/api-sdk evaluateTrustCheck() and mobile n8nWorkflowService.
 */
export function evaluateTrustCheck(req = {}) {
  const reasons = [];
  const checklist = [];
  const financialImpactInr = Number(req.financialImpactInr ?? 0);

  if (Number.isFinite(financialImpactInr) && financialImpactInr >= 25_000) {
    reasons.push(`Financial impact INR ${financialImpactInr.toLocaleString("en-IN")} meets or exceeds the INR 25,000 auto-execute limit.`);
    checklist.push("Verify tax/GST calculation and authorized budget approval.");
  }
  if (req.broadcastsToCommunity) {
    reasons.push("Broadcasts official communication or alert to residents.");
    checklist.push("Confirm wording, dates, and target audience before publishing.");
  }
  if (req.mutatesLegalOrKyc) {
    reasons.push("Affects KYC, compliance, permissions, or contractual lease status.");
    checklist.push("Cross-check identity/legal proofs against original uploaded records.");
  }
  if (req.isClinicalOrEmergency) {
    reasons.push("Touches healthcare, emergency dispatch, or physical gate/safety controls.");
    checklist.push("Verify human clinician/security lead review; never delay emergency services.");
  }
  if (req.isDestructive) {
    reasons.push("Deletes, revokes, locks, or irreversibly changes community data.");
    checklist.push("Confirm rollback/audit record and affected tenant/user scope.");
  }

  const riskLevel =
    reasons.length >= 2 || financialImpactInr >= 100_000 || req.isClinicalOrEmergency || req.isDestructive
      ? "HIGH"
      : reasons.length === 1
        ? "MEDIUM"
        : "LOW";

  return {
    actionKey: String(req.actionKey || "mana-action"),
    summary: String(req.summary || "Operational action"),
    requiresHumanApproval: reasons.length > 0,
    riskLevel,
    reasons: reasons.length > 0 ? reasons : ["Read-only or low-impact operational suggestion."],
    checklist: checklist.length > 0 ? checklist : ["Review AI suggestion before applying."],
  };
}

/**
 * Dynamically indexes all n8n workflow JSON files under ../workflows.
 */
export function loadWorkflowsFromDisk(workflowsDir) {
  if (!workflowsDir || !fs.existsSync(workflowsDir)) return [];
  const results = [];
  const domainDirs = fs.readdirSync(workflowsDir, { withFileTypes: true }).filter((d) => d.isDirectory());

  for (const dir of domainDirs) {
    const domainPath = path.join(workflowsDir, dir.name);
    const files = fs.readdirSync(domainPath).filter((f) => f.endsWith(".json")).sort();
    for (const file of files) {
      const fullPath = path.join(domainPath, file);
      let name = file.replace(/\.json$/, "").replace(/-/g, " ");
      let webhookPath = file.replace(/\.json$/, "");
      let triggerType = "webhook";
      try {
        const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
        if (parsed.name) name = parsed.name;
        const nodes = Array.isArray(parsed.nodes) ? parsed.nodes : [];
        const webhookNode = nodes.find((n) => n.type === "n8n-nodes-base.webhook");
        const scheduleNode = nodes.find((n) => n.type === "n8n-nodes-base.scheduleTrigger" || n.type === "n8n-nodes-base.cron");
        if (webhookNode?.parameters?.path) {
          webhookPath = String(webhookNode.parameters.path).replace(/^\/+/, "");
          triggerType = "webhook";
        } else if (scheduleNode) {
          triggerType = "schedule";
          webhookPath = null;
        }
      } catch {
        // Skip unreadable metadata; still list file.
      }
      results.push({
        id: file.replace(/\.json$/, ""),
        domain: dir.name,
        file: `${dir.name}/${file}`,
        name,
        triggerType,
        webhookPath,
      });
    }
  }
  return results;
}
