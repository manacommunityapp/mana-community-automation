import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ALL_APPS,
  MOBILE_APPS,
  WEB_PORTALS,
  evaluateTrustCheck,
  loadWorkflowsFromDisk,
  resolveApp,
} from "./catalog.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_WORKFLOWS_DIR = fs.existsSync(path.resolve(__dirname, "../../n8n/workflows"))
  ? path.resolve(__dirname, "../../n8n/workflows")
  : path.resolve(__dirname, "../../workflows");
const MCP_PROTOCOL_VERSION = "2025-03-26";
const SERVER_INFO = { name: "mana-community-nod-mcp", version: "1.0.0" };

const MCP_TOOLS = [
  {
    name: "mana_list_workflows",
    description: "List and search the 176 Mana Community n8n workflows by domain, web portal ID, mobile app ID, or text query.",
    inputSchema: {
      type: "object",
      properties: {
        domain: { type: "string" },
        appId: { type: "string" },
        surface: { type: "string", enum: ["web", "mobile"] },
        query: { type: "string" },
        limit: { type: "number" },
      },
    },
  },
  {
    name: "mana_get_app_context",
    description: "Return workflow domains, Nod skill guide ID, default webhooks, and safety guardrails for any of the 10 web portals or 10 mobile apps.",
    inputSchema: {
      type: "object",
      properties: {
        appId: { type: "string" },
        surface: { type: "string", enum: ["web", "mobile"] },
      },
      required: ["appId"],
    },
  },
  {
    name: "mana_evaluate_trust_check",
    description: "Evaluate whether a proposed Mana Community action requires Human-in-the-Loop approval before execution.",
    inputSchema: {
      type: "object",
      properties: {
        actionKey: { type: "string" },
        summary: { type: "string" },
        financialImpactInr: { type: "number" },
        broadcastsToCommunity: { type: "boolean" },
        mutatesLegalOrKyc: { type: "boolean" },
        isClinicalOrEmergency: { type: "boolean" },
        isDestructive: { type: "boolean" },
      },
      required: ["actionKey", "summary"],
    },
  },
  {
    name: "mana_run_workflow",
    description: "Dispatch a Mana n8n webhook workflow. Automatically pauses and creates a pending Trust Check approval when risk checks trigger and approved is not true.",
    inputSchema: {
      type: "object",
      properties: {
        workflowSlug: { type: "string" },
        payload: { type: "object" },
        appId: { type: "string" },
        surface: { type: "string", enum: ["web", "mobile"] },
        approved: { type: "boolean" },
        trustCheck: { type: "object" },
      },
      required: ["workflowSlug"],
    },
  },
  {
    name: "mana_list_approvals",
    description: "List pending, approved, or rejected Human-in-the-Loop Trust Check approvals.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["pending", "approved", "rejected"] },
        appId: { type: "string" },
        surface: { type: "string", enum: ["web", "mobile"] },
      },
    },
  },
  {
    name: "mana_request_approval",
    description: "Queue a sensitive action for human review in Mana portals/mobile apps.",
    inputSchema: {
      type: "object",
      properties: {
        actionKey: { type: "string" },
        summary: { type: "string" },
        appId: { type: "string" },
        surface: { type: "string", enum: ["web", "mobile"] },
        workflowSlug: { type: "string" },
        payload: { type: "object" },
        financialImpactInr: { type: "number" },
        broadcastsToCommunity: { type: "boolean" },
        mutatesLegalOrKyc: { type: "boolean" },
        isClinicalOrEmergency: { type: "boolean" },
        isDestructive: { type: "boolean" },
      },
      required: ["actionKey", "summary"],
    },
  },
  {
    name: "mana_resolve_approval",
    description: "Approve or reject a pending Trust Check approval item by ID.",
    inputSchema: {
      type: "object",
      properties: {
        approvalId: { type: "string" },
        approved: { type: "boolean" },
        reviewer: { type: "string" },
        note: { type: "string" },
      },
      required: ["approvalId", "approved"],
    },
  },
];

function createApprovalStore(filePath) {
  const items = new Map();

  function load() {
    if (!filePath || !fs.existsSync(filePath)) return;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && item.id) items.set(item.id, item);
        }
      }
    } catch {
      // Ignore corrupt persistence file and start fresh.
    }
  }

  function save() {
    if (!filePath) return;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify([...items.values()], null, 2), "utf8");
  }

  load();

  return {
    create(input) {
      const id = `nod-apr-${crypto.randomUUID().slice(0, 8)}`;
      const decision = evaluateTrustCheck(input);
      const record = {
        id,
        status: "pending",
        actionKey: decision.actionKey,
        summary: decision.summary,
        riskLevel: decision.riskLevel,
        reasons: decision.reasons,
        checklist: decision.checklist,
        surface: input.surface === "mobile" ? "mobile" : input.surface === "web" ? "web" : null,
        appId: input.appId ? String(input.appId) : null,
        workflowSlug: input.workflowSlug ? String(input.workflowSlug) : null,
        payload: input.payload && typeof input.payload === "object" ? input.payload : {},
        requestedBy: input.requestedBy ? String(input.requestedBy) : "nod-agent",
        createdAt: new Date().toISOString(),
        resolvedAt: null,
        resolvedBy: null,
        resolutionNote: null,
      };
      items.set(id, record);
      save();
      return record;
    },
    list(filter = {}) {
      return [...items.values()]
        .filter((item) => (!filter.status || item.status === filter.status))
        .filter((item) => (!filter.appId || item.appId === filter.appId))
        .filter((item) => (!filter.surface || item.surface === filter.surface))
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    },
    get(id) {
      return items.get(id) || null;
    },
    resolve(id, { approved, reviewer, note }) {
      const existing = items.get(id);
      if (!existing) return null;
      existing.status = approved ? "approved" : "rejected";
      existing.resolvedAt = new Date().toISOString();
      existing.resolvedBy = reviewer ? String(reviewer) : "human-reviewer";
      existing.resolutionNote = note ? String(note) : null;
      save();
      return existing;
    },
  };
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Request body exceeds 1MB limit"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(payload);
}

function buildCorsHeaders(reqOrigin, allowedOrigins) {
  if (!reqOrigin) return {};
  const allowAll = allowedOrigins.includes("*");
  const isAllowed = allowAll || allowedOrigins.includes(reqOrigin);
  if (!isAllowed) return {};
  return {
    "Access-Control-Allow-Origin": allowAll ? "*" : reqOrigin,
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,Mcp-Session-Id,X-Mana-Portal,X-Mana-Mobile-App",
  };
}

function safeTokenMatch(provided, expected) {
  if (!expected) return true;
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createNodMcpServer(options = {}) {
  const workflowsDir = options.workflowsDir ?? DEFAULT_WORKFLOWS_DIR;
  const workflows = options.workflows ?? loadWorkflowsFromDisk(workflowsDir);
  const nodPublicUrl = (options.nodPublicUrl ?? process.env.NOD_PUBLIC_URL ?? "http://localhost:4310").replace(/\/+$/, "");
  const n8nBaseUrl = (options.n8nBaseUrl ?? process.env.N8N_BASE_URL ?? "http://localhost:5678").replace(/\/+$/, "");
  const n8nWebhookBaseUrl = (options.n8nWebhookBaseUrl ?? process.env.N8N_WEBHOOK_BASE_URL ?? `${n8nBaseUrl}/webhook`).replace(/\/+$/, "");
  const n8nMcpUrl = options.n8nMcpUrl ?? process.env.N8N_MCP_URL ?? `${n8nBaseUrl}/mcp-server/http`;
  const authToken = (options.authToken ?? process.env.MANA_NOD_API_TOKEN ?? process.env.NOD_AUTH_TOKEN ?? "").trim();
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const allowedOrigins = options.allowedOrigins ?? (
    process.env.MANA_NOD_ALLOWED_ORIGINS
      ? process.env.MANA_NOD_ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)
      : [
          "http://localhost:4310",
          "http://localhost:5173",
          "http://localhost:5174",
          "http://localhost:5175",
          "http://localhost:5176",
          "http://localhost:5177",
          "http://localhost:5178",
          "http://localhost:5179",
          "http://localhost:5180",
          "http://localhost:5181",
          "http://localhost:5182",
        ]
  );
  const approvals = createApprovalStore(options.approvalsFile ?? process.env.MANA_NOD_APPROVALS_FILE ?? null);

  async function probeHttp(url) {
    try {
      const res = await fetchFn(url, { method: "GET", signal: AbortSignal.timeout(1500) });
      return res.ok;
    } catch {
      return false;
    }
  }

  function listWorkflows(args = {}) {
    const app = args.appId ? resolveApp(args.appId, args.surface) : null;
    const query = args.query ? String(args.query).trim().toLowerCase() : "";
    const limit = Math.min(Math.max(Number(args.limit) || 100, 1), 300);

    const matched = workflows.filter((wf) => {
      if (args.domain && wf.domain !== args.domain) return false;
      if (app && !app.domains.includes(wf.domain)) return false;
      if (query) {
        const hay = `${wf.id} ${wf.domain} ${wf.name} ${wf.webhookPath || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return {
      totalMatched: matched.length,
      returned: Math.min(matched.length, limit),
      workflows: matched.slice(0, limit),
    };
  }

  async function runWorkflow(args = {}) {
    const cleanSlug = String(args.workflowSlug || "").replace(/^\/+/, "");
    if (!cleanSlug) {
      return { status: "error", message: "workflowSlug is required." };
    }

    const trustInput = {
      actionKey: args.trustCheck?.actionKey || cleanSlug,
      summary: args.trustCheck?.summary || `Execute n8n workflow ${cleanSlug}`,
      financialImpactInr: args.trustCheck?.financialImpactInr,
      broadcastsToCommunity: args.trustCheck?.broadcastsToCommunity,
      mutatesLegalOrKyc: args.trustCheck?.mutatesLegalOrKyc,
      isClinicalOrEmergency: args.trustCheck?.isClinicalOrEmergency,
      isDestructive: args.trustCheck?.isDestructive,
    };
    const trustCheck = evaluateTrustCheck(trustInput);

    if (trustCheck.requiresHumanApproval && args.approved !== true) {
      const approval = approvals.create({
        ...trustInput,
        appId: args.appId,
        surface: args.surface,
        workflowSlug: cleanSlug,
        payload: args.payload,
      });
      return {
        status: "approval_required",
        workflowId: cleanSlug,
        message: "Action paused by Nod Trust Check. Human approval is required before executing.",
        trustCheck,
        approval,
      };
    }

    try {
      const res = await fetchFn(`${n8nWebhookBaseUrl}/${cleanSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(args.payload ?? {}),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        throw new Error(`n8n returned HTTP ${res.status}`);
      }
      const data = await res.json().catch(() => ({}));
      return {
        status: "success",
        workflowId: cleanSlug,
        executedAt: new Date().toISOString(),
        trustCheck,
        data: data.data ?? data,
      };
    } catch (err) {
      return {
        status: "unavailable",
        workflowId: cleanSlug,
        executedAt: new Date().toISOString(),
        message: `Live n8n workflow could not be reached (${err instanceof Error ? err.message : "offline"}). No automated mutation or clearance was performed.`,
        trustCheck,
      };
    }
  }

  async function executeTool(name, args = {}) {
    switch (name) {
      case "mana_list_workflows":
        return listWorkflows(args);
      case "mana_get_app_context": {
        const app = resolveApp(args.appId, args.surface);
        if (!app) {
          return { found: false, message: `Unknown appId '${args.appId}'.`, webPortals: WEB_PORTALS.map((p) => p.id), mobileApps: MOBILE_APPS.map((a) => a.id) };
        }
        const appWorkflows = listWorkflows({ appId: app.id, surface: app.surface, limit: 200 });
        return { found: true, app, workflowCount: appWorkflows.totalMatched, workflows: appWorkflows.workflows };
      }
      case "mana_evaluate_trust_check":
        return evaluateTrustCheck(args);
      case "mana_run_workflow":
        return runWorkflow(args);
      case "mana_list_approvals":
        return { approvals: approvals.list(args) };
      case "mana_request_approval":
        return { approval: approvals.create(args) };
      case "mana_resolve_approval": {
        const resolved = approvals.resolve(String(args.approvalId || ""), {
          approved: Boolean(args.approved),
          reviewer: args.reviewer,
          note: args.note,
        });
        if (!resolved) return { resolved: false, message: `Approval '${args.approvalId}' not found.` };
        if (resolved.status === "approved" && resolved.workflowSlug) {
          const execution = await runWorkflow({
            workflowSlug: resolved.workflowSlug,
            payload: resolved.payload,
            appId: resolved.appId,
            surface: resolved.surface,
            approved: true,
          });
          return { resolved: true, approval: resolved, execution };
        }
        return { resolved: true, approval: resolved };
      }
      default:
        throw new Error(`Unknown MCP tool: ${name}`);
    }
  }

  async function handleMcpRpc(body) {
    if (!body || body.jsonrpc !== "2.0" || !body.method) {
      return { jsonrpc: "2.0", id: body?.id ?? null, error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" } };
    }
    const { id, method, params } = body;

    if (method === "notifications/initialized") {
      return null;
    }
    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      };
    }
    if (method === "ping") {
      return { jsonrpc: "2.0", id, result: {} };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};
      try {
        const out = await executeTool(toolName, toolArgs);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
            structuredContent: out,
            isError: false,
          },
        };
      } catch (err) {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: err instanceof Error ? err.message : "Tool execution failed" }],
            isError: true,
          },
        };
      }
    }

    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
  }

  const server = http.createServer(async (req, res) => {
    const reqOrigin = req.headers.origin;
    const corsHeaders = buildCorsHeaders(reqOrigin, allowedOrigins);
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = reqUrl.pathname;

    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    // Public health & OAuth metadata endpoints (no bearer token required).
    if (req.method === "GET" && pathname === "/healthz") {
      sendJson(res, 200, {
        ok: true,
        service: SERVER_INFO.name,
        version: SERVER_INFO.version,
        workflowsCount: workflows.length,
        webPortalsCount: WEB_PORTALS.length,
        mobileAppsCount: MOBILE_APPS.length,
        pendingApprovals: approvals.list({ status: "pending" }).length,
      }, corsHeaders);
      return;
    }

    if (req.method === "GET" && pathname === "/oauth/client-metadata.json") {
      sendJson(res, 200, {
        client_id: `${nodPublicUrl}/oauth/client-metadata.json`,
        client_name: "Mana Community Nod MCP Bridge",
        redirect_uris: [`${nodPublicUrl}/oauth/callback`],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      }, corsHeaders);
      return;
    }

    // Optional Bearer token authentication for MCP & REST routes.
    if (authToken) {
      const header = String(req.headers.authorization || "");
      const provided = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
      if (!safeTokenMatch(provided, authToken)) {
        sendJson(res, 401, { error: "Unauthorized: valid Bearer token required." }, corsHeaders);
        return;
      }
    }

    try {
      // ── Streamable HTTP MCP Endpoint ──────────────────────────────────────
      if (req.method === "POST" && pathname === "/mcp") {
        const body = await readJsonBody(req);
        if (Array.isArray(body)) {
          const responses = (await Promise.all(body.map((item) => handleMcpRpc(item)))).filter(Boolean);
          sendJson(res, 200, responses, corsHeaders);
          return;
        }
        const response = await handleMcpRpc(body);
        if (!response) {
          res.writeHead(202, corsHeaders);
          res.end();
          return;
        }
        sendJson(res, 200, response, corsHeaders);
        return;
      }

      // ── REST Bridge for Web Portals & Mobile Apps ─────────────────────────
      if (req.method === "GET" && pathname === "/api/nod/status") {
        const [nodReachable, n8nReachable] = await Promise.all([
          probeHttp(`${nodPublicUrl}/healthz`),
          probeHttp(`${n8nBaseUrl}/healthz`),
        ]);
        sendJson(res, 200, {
          bridgeOnline: true,
          nodPublicUrl,
          nodReachable,
          n8nBaseUrl,
          n8nMcpUrl,
          n8nReachable,
          workflowsCount: workflows.length,
          webPortalsCount: WEB_PORTALS.length,
          mobileAppsCount: MOBILE_APPS.length,
          pendingApprovalsCount: approvals.list({ status: "pending" }).length,
          checkedAt: new Date().toISOString(),
        }, corsHeaders);
        return;
      }

      if (req.method === "GET" && pathname === "/api/nod/catalog") {
        const surface = reqUrl.searchParams.get("surface");
        const appId = reqUrl.searchParams.get("appId");
        if (appId) {
          const result = await executeTool("mana_get_app_context", { appId, surface });
          sendJson(res, result.found ? 200 : 404, result, corsHeaders);
          return;
        }
        sendJson(res, 200, {
          webPortals: surface === "mobile" ? [] : WEB_PORTALS,
          mobileApps: surface === "web" ? [] : MOBILE_APPS,
          workflowsCount: workflows.length,
          allAppsCount: ALL_APPS.length,
        }, corsHeaders);
        return;
      }

      if (req.method === "POST" && pathname === "/api/nod/trust-check") {
        const body = await readJsonBody(req);
        sendJson(res, 200, evaluateTrustCheck(body), corsHeaders);
        return;
      }

      if (req.method === "GET" && pathname === "/api/nod/approvals") {
        const status = reqUrl.searchParams.get("status") || undefined;
        const appId = reqUrl.searchParams.get("appId") || undefined;
        const surface = reqUrl.searchParams.get("surface") || undefined;
        sendJson(res, 200, { approvals: approvals.list({ status, appId, surface }) }, corsHeaders);
        return;
      }

      if (req.method === "POST" && pathname === "/api/nod/approvals") {
        const body = await readJsonBody(req);
        if (!body.actionKey || !body.summary) {
          sendJson(res, 400, { error: "actionKey and summary are required." }, corsHeaders);
          return;
        }
        const approval = approvals.create(body);
        sendJson(res, 201, { approval }, corsHeaders);
        return;
      }

      const resolveMatch = pathname.match(/^\/api\/nod\/approvals\/([^/]+)\/resolve$/);
      if (req.method === "POST" && resolveMatch) {
        const body = await readJsonBody(req);
        const approvalId = decodeURIComponent(resolveMatch[1]);
        const result = await executeTool("mana_resolve_approval", {
          approvalId,
          approved: Boolean(body.approved),
          reviewer: body.reviewer,
          note: body.note,
        });
        sendJson(res, result.resolved ? 200 : 404, result, corsHeaders);
        return;
      }

      if (req.method === "POST" && pathname === "/api/nod/tasks") {
        const body = await readJsonBody(req);
        const app = resolveApp(body.appId, body.surface);
        if (body.appId && !app) {
          sendJson(res, 400, { error: `Unknown appId '${body.appId}'.` }, corsHeaders);
          return;
        }
        const workflowSlug = body.workflowSlug || app?.defaultWorkflows?.[0] || "mobile-ai-assistant";
        const result = await runWorkflow({
          workflowSlug,
          payload: {
            appId: app?.id || body.appId || "unknown",
            surface: app?.surface || body.surface || "web",
            skill: app?.skill || null,
            prompt: body.prompt || "",
            ...(body.payload && typeof body.payload === "object" ? body.payload : {}),
          },
          appId: app?.id || body.appId,
          surface: app?.surface || body.surface,
          approved: Boolean(body.approved),
          trustCheck: body.trustCheck,
        });
        const statusCode = result.status === "approval_required" ? 202 : result.status === "error" ? 400 : 200;
        sendJson(res, statusCode, result, corsHeaders);
        return;
      }

      sendJson(res, 404, { error: `Not found: ${req.method} ${pathname}` }, corsHeaders);
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : "Bad request" }, corsHeaders);
    }
  });

  return { server, workflows, approvals };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const host = process.env.MANA_NOD_MCP_HOST || "127.0.0.1";
  const port = Number(process.env.MANA_NOD_MCP_PORT || 4320);
  const { server, workflows } = createNodMcpServer();
  server.listen(port, host, () => {
    console.log(
      `[mana-nod-mcp] Listening on http://${host}:${port} (MCP: POST /mcp | REST: /api/nod/* | Workflows: ${workflows.length} | Portals: ${WEB_PORTALS.length} | Mobile: ${MOBILE_APPS.length})`,
    );
  });
}
