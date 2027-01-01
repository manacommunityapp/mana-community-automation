import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createNodMcpServer } from "./server.mjs";
import { MOBILE_APPS, WEB_PORTALS, evaluateTrustCheck } from "./catalog.mjs";

describe("Mana Community Nod MCP Bridge & Catalog", () => {
  let server;
  let baseUrl;
  const n8nCalls = [];

  before(async () => {
    const app = createNodMcpServer({
      nodPublicUrl: "http://127.0.0.1:4310",
      n8nBaseUrl: "http://127.0.0.1:5678",
      n8nWebhookBaseUrl: "http://127.0.0.1:5678/webhook",
      approvalsFile: null,
      fetchImpl: async (url, init) => {
        const u = String(url);
        if (u.endsWith("/healthz")) {
          return new Response("OK", { status: u.includes(":5678") ? 200 : 503 });
        }
        n8nCalls.push({ url: u, body: init?.body ? JSON.parse(init.body) : null });
        return new Response(JSON.stringify({ data: { executed: true, url: u } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    });
    server = app.server;
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("indexes all 10 web portals, all 10 mobile apps, and all n8n workflows", async () => {
    assert.equal(WEB_PORTALS.length, 10);
    assert.equal(MOBILE_APPS.length, 10);

    const res = await fetch(`${baseUrl}/healthz`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.webPortalsCount, 10);
    assert.equal(body.mobileAppsCount, 10);
    assert.ok(body.workflowsCount >= 176, `Expected >= 176 workflows, got ${body.workflowsCount}`);
  });

  it("handles MCP initialize, tools/list, and tools/call over Streamable HTTP", async () => {
    const initRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    });
    const init = await initRes.json();
    assert.equal(init.result.serverInfo.name, "mana-community-nod-mcp");

    const listRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    });
    const list = await listRes.json();
    const names = list.result.tools.map((t) => t.name);
    assert.ok(names.includes("mana_run_workflow"));
    assert.ok(names.includes("mana_evaluate_trust_check"));
    assert.ok(names.includes("mana_get_app_context"));

    const ctxRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "mana_get_app_context", arguments: { appId: "gate", surface: "mobile" } },
      }),
    });
    const ctx = await ctxRes.json();
    assert.equal(ctx.result.structuredContent.found, true);
    assert.equal(ctx.result.structuredContent.app.skill, "mana-gate-operations");
    assert.ok(ctx.result.structuredContent.workflowCount > 0);
  });

  it("enforces Nod Trust Check pause-and-approve before executing high-risk workflows", async () => {
    const taskRes = await fetch(`${baseUrl}/api/nod/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        surface: "web",
        appId: "community-admin",
        workflowSlug: "cpos-lease-rent-escalation-calculator",
        payload: { currentMonthlyRent: 100000, escalationPercentage: 10 },
        trustCheck: {
          actionKey: "cpos-lease-escalation",
          summary: "Apply 10% rent escalation",
          financialImpactInr: 118800,
          mutatesLegalOrKyc: true,
        },
      }),
    });
    assert.equal(taskRes.status, 202);
    const paused = await taskRes.json();
    assert.equal(paused.status, "approval_required");
    assert.equal(paused.trustCheck.riskLevel, "HIGH");
    assert.equal(n8nCalls.length, 0);

    const resolveRes = await fetch(`${baseUrl}/api/nod/approvals/${paused.approval.id}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approved: true, reviewer: "admin@mana", note: "Approved in committee" }),
    });
    assert.equal(resolveRes.status, 200);
    const resolved = await resolveRes.json();
    assert.equal(resolved.resolved, true);
    assert.equal(resolved.approval.status, "approved");
    assert.equal(resolved.execution.status, "success");
    assert.equal(n8nCalls.length, 1);
  });

  it("returns clinical/destructive HIGH risk from evaluateTrustCheck", () => {
    const clinical = evaluateTrustCheck({
      actionKey: "health-ai-symptom-guide",
      summary: "Emergency alert",
      isClinicalOrEmergency: true,
    });
    assert.equal(clinical.requiresHumanApproval, true);
    assert.equal(clinical.riskLevel, "HIGH");
  });

  it("reports Nod/n8n health separately on /api/nod/status", async () => {
    const res = await fetch(`${baseUrl}/api/nod/status`);
    assert.equal(res.status, 200);
    const status = await res.json();
    assert.equal(status.bridgeOnline, true);
    assert.equal(status.n8nReachable, true);
    assert.equal(status.nodReachable, false);
  });
});
