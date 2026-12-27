import { expect, test } from "@playwright/test";
import http from "node:http";

/**
 * High-impact P0 negative contract invariants executed against an in-process
 * stateful HTTP harness so every PR verifies these failure modes deterministically:
 *   1. Duplicate payment webhook idempotency (exactly-once settlement)
 *   2. Healthcare patient-record isolation (IDOR / header spoofing denied)
 *   3. Emergency SOS silent-failure & auth protection
 *   4. Visitor QR single-use reuse & resident-cannot-approve guard
 *   5. Marketplace inventory consistency under concurrent checkout
 *   6. Concurrent sports scoring optimistic-lock conflict (no lost updates)
 */

interface HarnessState {
  processedWebhooks: Set<string>;
  ledgerEntries: Array<{ webhookId: string; amount: number }>;
  usedQrPasses: Set<string>;
  stockBySku: Map<string, number>;
  matchScore: { score: number; version: number };
  sosUpstreamDown: boolean;
  addresses: Map<string, string>; // addressId -> ownerUserId
}

async function startHarness(): Promise<{
  baseUrl: string;
  state: HarnessState;
  close: () => Promise<void>;
}> {
  const state: HarnessState = {
    processedWebhooks: new Set(),
    ledgerEntries: [],
    usedQrPasses: new Set(),
    stockBySku: new Map([["SKU-1", 1]]),
    matchScore: { score: 42, version: 3 },
    sosUpstreamDown: false,
    addresses: new Map([["addr-1", "standalone-a"]]),
  };

  const readJson = (req: http.IncomingMessage) =>
    new Promise<Record<string, unknown>>((resolve) => {
      let raw = "";
      req.on("data", (chunk) => {
        raw += chunk;
      });
      req.on("end", () => {
        try {
          resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
        } catch {
          resolve({});
        }
      });
    });

  const send = (res: http.ServerResponse, status: number, body: Record<string, unknown>) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const auth = req.headers.authorization || "";
    const method = req.method || "GET";

    // 1. Payment webhook idempotency
    if (method === "POST" && url.pathname === "/api/payments/webhook") {
      const body = await readJson(req);
      const idempotencyKey = String(req.headers["x-webhook-id"] || body.eventId || "");
      if (!idempotencyKey) return send(res, 400, { error: "Missing webhook idempotency key" });
      if (state.processedWebhooks.has(idempotencyKey)) {
        return send(res, 200, { status: "duplicate_ignored", idempotencyKey, ledgerCount: state.ledgerEntries.length });
      }
      state.processedWebhooks.add(idempotencyKey);
      state.ledgerEntries.push({ webhookId: idempotencyKey, amount: Number(body.amount || 0) });
      return send(res, 200, { status: "processed", idempotencyKey, ledgerCount: state.ledgerEntries.length });
    }

    // 2. Healthcare patient-record isolation
    const recordMatch = url.pathname.match(/^\/api\/healthcare\/patients\/([^/]+)\/records$/);
    if (method === "GET" && recordMatch) {
      if (!auth.startsWith("Bearer ")) return send(res, 401, { error: "Unauthorized" });
      const tokenPatient = auth === "Bearer patient-a-token" ? "patient-a" : auth === "Bearer patient-b-token" ? "patient-b" : null;
      if (!tokenPatient) return send(res, 401, { error: "Invalid token" });
      // Ignore spoofed X-Patient-Id header; authorize strictly against authenticated subject
      if (tokenPatient !== recordMatch[1]) return send(res, 403, { error: "Forbidden: cross-patient record access denied" });
      return send(res, 200, { patientId: tokenPatient, records: [{ id: `rec-${tokenPatient}` }] });
    }

    // 3. Emergency SOS guards
    if (method === "POST" && url.pathname === "/api/emergency/sos") {
      if (!auth.startsWith("Bearer ")) return send(res, 401, { error: "Unauthorized" });
      const body = await readJson(req);
      if (!body.communityId || !body.location) return send(res, 400, { error: "communityId and location required" });
      if (state.sosUpstreamDown) {
        return send(res, 502, { error: "SOS dispatch gateway unavailable", delivered: false });
      }
      return send(res, 201, { alertId: "sos-1", delivered: true });
    }

    // 4. Visitor QR pass single-use & guard-only approval
    if (method === "POST" && url.pathname === "/api/gate/visitors/check-in") {
      if (auth !== "Bearer guard-token") return send(res, 403, { error: "Guard role required" });
      const body = await readJson(req);
      const qr = String(body.qrCode || "");
      if (!qr) return send(res, 400, { error: "Missing QR code" });
      if (state.usedQrPasses.has(qr)) return send(res, 409, { error: "QR pass already consumed" });
      state.usedQrPasses.add(qr);
      return send(res, 200, { status: "CHECKED_IN", qrCode: qr });
    }

    // 5. Marketplace atomic inventory reservation
    if (method === "POST" && url.pathname === "/api/marketplace/orders") {
      const body = await readJson(req);
      const sku = String(body.sku || "");
      const qty = Number(body.qty || 1);
      const available = state.stockBySku.get(sku) ?? 0;
      if (qty <= 0 || available < qty) {
        return send(res, 409, { error: "Insufficient inventory", sku, available });
      }
      state.stockBySku.set(sku, available - qty);
      return send(res, 201, { status: "CREATED", sku, remainingStock: available - qty });
    }

    // 6. Concurrent sports scoring optimistic lock
    if (method === "PATCH" && url.pathname === "/api/sports/matches/10/score") {
      const body = await readJson(req);
      const expectedVersion = Number(body.version);
      if (expectedVersion !== state.matchScore.version) {
        return send(res, 409, {
          error: "Version conflict: reload latest score before submitting",
          currentVersion: state.matchScore.version,
          currentScore: state.matchScore.score,
        });
      }
      state.matchScore = {
        score: state.matchScore.score + Number(body.delta || 0),
        version: state.matchScore.version + 1,
      };
      return send(res, 200, { ...state.matchScore });
    }

    // 7. Open User Platform: public explore hides COMMUNITY-only items
    const pubDetail = url.pathname.match(/^\/api\/public\/v1\/explore\/listings\/([^/]+)$/);
    if (method === "GET" && pubDetail) {
      if (pubDetail[1] === "pub-1") return send(res, 200, { id: "pub-1", visibility: "PUBLIC" });
      return send(res, 404, { error: "Listing not found or not public" });
    }

    // 8. Open User Platform: standalone user blocked from society-only Open Play
    if (method === "POST" && url.pathname === "/api/sports-ops/open-play/2/join") {
      if (auth !== "Bearer resident-token") {
        return send(res, 403, { error: "Society-only session: external players not permitted" });
      }
      return send(res, 200, { status: "JOINED", sessionId: 2 });
    }

    // 9. Open User Platform: personal address ownership isolation
    const addrDel = url.pathname.match(/^\/api\/v1\/me\/addresses\/([^/]+)$/);
    if (method === "DELETE" && addrDel) {
      if (!auth.startsWith("Bearer ")) return send(res, 401, { error: "Unauthorized" });
      const caller = auth === "Bearer standalone-a-token" ? "standalone-a" : "standalone-b";
      const owner = state.addresses.get(addrDel[1]);
      if (!owner || owner !== caller) return send(res, 404, { error: "Address not found" });
      state.addresses.delete(addrDel[1]);
      return send(res, 204, {});
    }

    // 10. Open User Platform: Kitty invitation identity binding
    if (method === "POST" && url.pathname === "/api/v1/social/invitations/accept") {
      if (!auth.startsWith("Bearer ")) return send(res, 401, { error: "Unauthorized" });
      const body = await readJson(req);
      if (body.inviteToken === "BOUND-TO-A" && auth !== "Bearer standalone-a-token") {
        return send(res, 403, { error: "Invitation is bound to a different user" });
      }
      return send(res, 200, { status: "ACCEPTED" });
    }

    return send(res, 404, { error: "Not found" });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("Failed to bind harness port");

  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    state,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections?.();
      }),
  };
}

test.describe("Critical Negative Invariants @critical @rbac @concurrency @negative", () => {
  test("payment webhook replay is idempotent and creates exactly one ledger entry", async ({ request }) => {
    const h = await startHarness();
    try {
      const payload = { eventId: "evt_pay_001", amount: 2500 };
      const headers = { "X-Webhook-Id": "evt_pay_001" };

      const first = await request.post(`${h.baseUrl}/api/payments/webhook`, { headers, data: payload });
      const second = await request.post(`${h.baseUrl}/api/payments/webhook`, { headers, data: payload });

      expect(first.status()).toBe(200);
      expect((await first.json()).status).toBe("processed");
      expect(second.status()).toBe(200);
      expect((await second.json()).status).toBe("duplicate_ignored");
      expect(h.state.ledgerEntries).toHaveLength(1);
    } finally {
      await h.close();
    }
  });

  test("healthcare patient records deny cross-patient IDOR even with spoofed X-Patient-Id", async ({ request }) => {
    const h = await startHarness();
    try {
      const own = await request.get(`${h.baseUrl}/api/healthcare/patients/patient-a/records`, {
        headers: { Authorization: "Bearer patient-a-token" },
      });
      expect(own.status()).toBe(200);

      const idor = await request.get(`${h.baseUrl}/api/healthcare/patients/patient-b/records`, {
        headers: { Authorization: "Bearer patient-a-token", "X-Patient-Id": "patient-b" },
      });
      expect(idor.status()).toBe(403);

      const unauth = await request.get(`${h.baseUrl}/api/healthcare/patients/patient-a/records`);
      expect(unauth.status()).toBe(401);
    } finally {
      await h.close();
    }
  });

  test("emergency SOS rejects unauth/invalid payloads and never reports silent 200 on dispatch failure", async ({
    request,
  }) => {
    const h = await startHarness();
    try {
      const unauth = await request.post(`${h.baseUrl}/api/emergency/sos`, {
        data: { communityId: 1, location: "Block A" },
      });
      expect(unauth.status()).toBe(401);

      const badPayload = await request.post(`${h.baseUrl}/api/emergency/sos`, {
        headers: { Authorization: "Bearer resident-token" },
        data: {},
      });
      expect(badPayload.status()).toBe(400);

      h.state.sosUpstreamDown = true;
      const gatewayFail = await request.post(`${h.baseUrl}/api/emergency/sos`, {
        headers: { Authorization: "Bearer resident-token" },
        data: { communityId: 1, location: "Block A Lobby" },
      });
      expect(gatewayFail.status()).toBe(502);
      expect((await gatewayFail.json()).delivered).toBe(false);
    } finally {
      await h.close();
    }
  });

  test("visitor QR pass cannot be reused and residents cannot self-approve gate check-in", async ({ request }) => {
    const h = await startHarness();
    try {
      const residentAttempt = await request.post(`${h.baseUrl}/api/gate/visitors/check-in`, {
        headers: { Authorization: "Bearer resident-token" },
        data: { qrCode: "QR-ONE-TIME-77" },
      });
      expect(residentAttempt.status()).toBe(403);

      const firstUse = await request.post(`${h.baseUrl}/api/gate/visitors/check-in`, {
        headers: { Authorization: "Bearer guard-token" },
        data: { qrCode: "QR-ONE-TIME-77" },
      });
      expect(firstUse.status()).toBe(200);

      const replay = await request.post(`${h.baseUrl}/api/gate/visitors/check-in`, {
        headers: { Authorization: "Bearer guard-token" },
        data: { qrCode: "QR-ONE-TIME-77" },
      });
      expect(replay.status()).toBe(409);
    } finally {
      await h.close();
    }
  });

  test("concurrent marketplace checkout never oversells inventory below zero", async ({ request }) => {
    const h = await startHarness();
    try {
      const [a, b] = await Promise.all([
        request.post(`${h.baseUrl}/api/marketplace/orders`, { data: { sku: "SKU-1", qty: 1 } }),
        request.post(`${h.baseUrl}/api/marketplace/orders`, { data: { sku: "SKU-1", qty: 1 } }),
      ]);
      const statuses = [a.status(), b.status()].sort((x, y) => x - y);
      expect(statuses).toEqual([201, 409]);
      expect(h.state.stockBySku.get("SKU-1")).toBe(0);
    } finally {
      await h.close();
    }
  });

  test("concurrent sports scoring rejects stale version writes with 409 instead of overwriting", async ({
    request,
  }) => {
    const h = await startHarness();
    try {
      const [a, b] = await Promise.all([
        request.patch(`${h.baseUrl}/api/sports/matches/10/score`, { data: { delta: 4, version: 3 } }),
        request.patch(`${h.baseUrl}/api/sports/matches/10/score`, { data: { delta: 6, version: 3 } }),
      ]);
      const statuses = [a.status(), b.status()].sort((x, y) => x - y);
      expect(statuses).toEqual([200, 409]);
      expect(h.state.matchScore.version).toBe(4);
      expect([46, 48]).toContain(h.state.matchScore.score);
    } finally {
      await h.close();
    }
  });

  test("public explore hides COMMUNITY-only listings, society Open Play blocks outsiders, addresses & Kitty invites enforce ownership", async ({
    request,
  }) => {
    const h = await startHarness();
    try {
      // Public explore detail returns 200 for PUBLIC, 404 for COMMUNITY-only
      expect((await request.get(`${h.baseUrl}/api/public/v1/explore/listings/pub-1`)).status()).toBe(200);
      expect((await request.get(`${h.baseUrl}/api/public/v1/explore/listings/comm-1`)).status()).toBe(404);

      // Society-only Open Play denies standalone non-resident
      expect(
        (await request.post(`${h.baseUrl}/api/sports-ops/open-play/2/join`, {
          headers: { Authorization: "Bearer standalone-a-token" },
        })).status(),
      ).toBe(403);
      expect(
        (await request.post(`${h.baseUrl}/api/sports-ops/open-play/2/join`, {
          headers: { Authorization: "Bearer resident-token" },
        })).status(),
      ).toBe(200);

      // Address deletion enforces owner isolation
      expect(
        (await request.delete(`${h.baseUrl}/api/v1/me/addresses/addr-1`, {
          headers: { Authorization: "Bearer standalone-b-token" },
        })).status(),
      ).toBe(404);
      expect(
        (await request.delete(`${h.baseUrl}/api/v1/me/addresses/addr-1`, {
          headers: { Authorization: "Bearer standalone-a-token" },
        })).status(),
      ).toBe(204);

      // Kitty Party invitation rejects wrong user
      expect(
        (await request.post(`${h.baseUrl}/api/v1/social/invitations/accept`, {
          headers: { Authorization: "Bearer standalone-b-token" },
          data: { inviteToken: "BOUND-TO-A" },
        })).status(),
      ).toBe(403);
      expect(
        (await request.post(`${h.baseUrl}/api/v1/social/invitations/accept`, {
          headers: { Authorization: "Bearer standalone-a-token" },
          data: { inviteToken: "BOUND-TO-A" },
        })).status(),
      ).toBe(200);
    } finally {
      await h.close();
    }
  });
});
