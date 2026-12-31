import { expect, test } from "@playwright/test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  collectSentryMonitoring,
  DEFAULT_SENTRY_POLICY,
  evaluateSentryReadiness,
  fetchSentrySnapshot,
} from "../../scripts/sentry-readiness.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");

test.describe("Sentry Crash & Error Release Readiness Gate", () => {
  test("passes when fatal=0, errors within budget, and crash-free rate >= 99.5%", () => {
    const result = evaluateSentryReadiness(
      {
        status: "ok",
        org: "manacommunityapp",
        projects: ["mana-community-apps", "mana-community-service"],
        environment: "production",
        fatalIssues: [],
        errorIssues: [
          { id: "1", shortId: "MC-101", level: "error", title: "Timeout retry", count: 8, project: { slug: "mana-community-apps" } },
        ],
        crashFreeSessionRate: 0.998,
      },
      DEFAULT_SENTRY_POLICY,
      { requireConfigured: true },
    );

    expect(result.gatePassed).toBe(true);
    expect(result.status).toBe("pass");
    expect(result.metrics.unresolvedFatalCount).toBe(0);
    expect(result.metrics.unresolvedErrorCount).toBe(1);
    expect(result.metrics.totalErrorEvents24h).toBe(8);
    expect(result.reasons).toEqual([]);
  });

  test("blocks release readiness on unresolved fatal issue or crash-free regression", () => {
    const result = evaluateSentryReadiness(
      {
        status: "ok",
        org: "manacommunityapp",
        environment: "production",
        fatalIssues: [
          { id: "9", shortId: "MC-999", level: "fatal", title: "Uncaught PaymentActivity crash", count: 4, project: { slug: "mana-community-apps" } },
        ],
        errorIssues: [],
        crashFreeSessionRate: 0.989,
      },
      DEFAULT_SENTRY_POLICY,
      { requireConfigured: true },
    );

    expect(result.gatePassed).toBe(false);
    expect(result.status).toBe("fail");
    expect(result.reasons.length).toBe(2);
    expect(result.reasons[0]).toContain("fatal");
    expect(result.reasons[1]).toContain("Crash-free session rate");
    expect(result.topIssues[0]?.shortId).toBe("MC-999");
  });

  test("handles missing Sentry credentials safely unless requireConfigured is true", async () => {
    const optionalResult = await collectSentryMonitoring({ env: {}, requireConfigured: false });
    expect(optionalResult.status).toBe("not_configured");
    expect(optionalResult.gatePassed).toBe(true);

    const strictResult = await collectSentryMonitoring({ env: {}, requireConfigured: true });
    expect(strictResult.status).toBe("not_configured");
    expect(strictResult.gatePassed).toBe(false);
  });

  test("parses mocked Sentry API responses and enforces error volume budget", async () => {
    const mockFetch = async (url: string) => {
      if (url.includes("/issues/") && url.includes("level%3Afatal")) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.includes("/issues/")) {
        return new Response(
          JSON.stringify([
            { id: "10", shortId: "MC-210", level: "error", title: "502 Bad Gateway", count: "125", project: { slug: "apigateway" } },
          ]),
          { status: 200 },
        );
      }
      if (url.includes("/sessions/")) {
        return new Response(
          JSON.stringify({ groups: [{ totals: { "crash_free_rate(session)": 0.996 } }] }),
          { status: 200 },
        );
      }
      return new Response("Not Found", { status: 404 });
    };

    const snapshot = await fetchSentrySnapshot(
      { org: "manacommunityapp", authToken: "test-token", environment: "staging", projects: ["apigateway"] },
      mockFetch as typeof fetch,
    );
    const verdict = evaluateSentryReadiness(snapshot, DEFAULT_SENTRY_POLICY, { requireConfigured: true });
    expect(verdict.gatePassed).toBe(false);
    expect(verdict.metrics.totalErrorEvents24h).toBe(125);
    expect(verdict.reasons[0]).toContain("exceed allowed maximum (100)");
  });

  test("generate-qa-dashboard --offline emits monitoring.sentry and releaseReadiness summary", () => {
    const res = spawnSync(process.execPath, ["playwright/scripts/generate-qa-dashboard.mjs", "--offline"], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    expect(res.status).toBe(0);

    const jsonPath = path.join(repoRoot, "playwright", "reports", "qa-control-center.json");
    const parsed = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    expect(parsed.monitoring?.sentry?.status).toBe("offline");
    expect(parsed.releaseReadiness).toHaveProperty("passed");
    expect(fs.existsSync(path.join(repoRoot, "playwright", "reports", "qa-control-center.html"))).toBe(true);
  });
});
