#!/usr/bin/env node
/**
 * Post-deployment synthetic monitoring checks for Mana Community.
 *
 * Verifies:
 *   1. API health endpoint returns 200 within latency budget
 *   2. Protected API endpoints fail closed (401/403) when unauthenticated
 *   3. Web portal root URL returns 200 with HTML content
 *   4. Optional extra portal/service URLs return 2xx/3xx
 *
 * Env vars:
 *   SYNTHETIC_API_URL          e.g. https://api.manacommunity.com
 *   SYNTHETIC_WEB_URL          e.g. https://app.manacommunity.com
 *   SYNTHETIC_EXTRA_URLS       Optional comma-separated list of URLs to probe
 *   SYNTHETIC_TIMEOUT_MS       Per-request timeout (default 10000)
 *   SYNTHETIC_LATENCY_WARN_MS  Latency warning threshold (default 2500)
 *   SYNTHETIC_REQUIRE_TARGETS  "true" to fail when no target URLs are configured
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..");
const reportsDir = path.join(repoRoot, "playwright", "reports");

const apiUrl = (process.env.SYNTHETIC_API_URL || "").trim().replace(/\/$/, "");
const webUrl = (process.env.SYNTHETIC_WEB_URL || "").trim().replace(/\/$/, "");
const extraUrls = (process.env.SYNTHETIC_EXTRA_URLS || "")
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);
const timeoutMs = Number(process.env.SYNTHETIC_TIMEOUT_MS) || 10_000;
const latencyWarnMs = Number(process.env.SYNTHETIC_LATENCY_WARN_MS) || 2_500;
const requireTargets =
  process.argv.includes("--require-targets") || process.env.SYNTHETIC_REQUIRE_TARGETS === "true";

async function probe(name, url, validator) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "mana-synthetic-monitor/1.0" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Date.now() - start;
    const verdict = await validator(res);
    return {
      name,
      url,
      status: res.status,
      latencyMs,
      slow: latencyMs > latencyWarnMs,
      ok: verdict.ok,
      detail: verdict.detail,
    };
  } catch (err) {
    return {
      name,
      url,
      status: 0,
      latencyMs: Date.now() - start,
      slow: false,
      ok: false,
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main() {
  const checks = [];

  if (apiUrl) {
    checks.push(
      await probe("API health", `${apiUrl}/actuator/health`, async (res) => {
        const text = await res.text();
        if (res.status !== 200) return { ok: false, detail: `Expected 200, got ${res.status}` };
        try {
          const parsed = JSON.parse(text);
          const up = parsed?.status === "UP" || parsed?.status === "ok" || parsed?.ok === true;
          return { ok: up, detail: up ? `status=${parsed.status}` : `Unhealthy status: ${parsed?.status}` };
        } catch {
          return { ok: text.length > 0, detail: "HTTP 200 (non-JSON body)" };
        }
      }),
    );

    const protectedPaths = [
      "/api/users/me",
      "/api/v1/notices",
      "/api/kyc/pending",
      "/api/v1/mana-pay/wallet",
    ];
    for (const ep of protectedPaths) {
      checks.push(
        await probe(`Auth guard ${ep}`, `${apiUrl}${ep}`, async (res) => ({
          ok: res.status === 401 || res.status === 403,
          detail:
            res.status === 401 || res.status === 403
              ? `Closed (${res.status})`
              : `Expected 401/403, got ${res.status}`,
        })),
      );
    }
  }

  if (webUrl) {
    checks.push(
      await probe("Web app root", webUrl, async (res) => {
        const ct = res.headers.get("content-type") || "";
        const body = await res.text();
        const ok = res.status === 200 && ct.includes("text/html") && body.length > 100;
        return {
          ok,
          detail: ok ? `HTML ${body.length}B` : `status=${res.status}, content-type=${ct}, bytes=${body.length}`,
        };
      }),
    );
  }

  for (const url of extraUrls) {
    checks.push(
      await probe(`Extra probe`, url, async (res) => ({
        ok: res.status >= 200 && res.status < 400,
        detail: `HTTP ${res.status}`,
      })),
    );
  }

  const configured = checks.length > 0;
  const passed = checks.filter((c) => c.ok).length;
  const failed = checks.filter((c) => !c.ok).length;
  const slow = checks.filter((c) => c.slow).length;

  const report = {
    generatedAt: new Date().toISOString(),
    configured,
    summary: { total: checks.length, passed, failed, slow },
    checks,
  };

  fs.mkdirSync(reportsDir, { recursive: true });
  const outPath = path.join(reportsDir, "synthetic-check.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n", "utf8");

  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = ["### Synthetic Monitoring Check"];
    if (!configured) {
      lines.push(
        "**SKIPPED** — No target URLs configured. Set `SYNTHETIC_API_URL` and/or `SYNTHETIC_WEB_URL` repository variables.",
      );
    } else {
      lines.push(`- **Total:** ${checks.length} | **Passed:** ${passed} | **Failed:** ${failed} | **Slow (>${latencyWarnMs}ms):** ${slow}`);
      lines.push("");
      lines.push("| Check | URL | HTTP | Latency | Result | Detail |");
      lines.push("| --- | --- | --- | --- | --- | --- |");
      for (const c of checks) {
        lines.push(`| ${c.name} | ${c.url} | ${c.status} | ${c.latencyMs}ms | ${c.ok ? "PASS" : "FAIL"} | ${c.detail} |`);
      }
    }
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n", "utf8");
  }

  if (!configured) {
    const msg = "No synthetic target URLs configured (SYNTHETIC_API_URL / SYNTHETIC_WEB_URL / SYNTHETIC_EXTRA_URLS).";
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Synthetic monitoring skipped::${msg}`);
    else console.warn(msg);
    if (requireTargets) process.exit(1);
    return;
  }

  for (const c of checks) {
    console.log(`${c.ok ? "PASS" : "FAIL"} | ${c.name} | HTTP ${c.status} | ${c.latencyMs}ms | ${c.detail}`);
  }
  console.log(`Synthetic summary: ${passed}/${checks.length} passed, ${failed} failed, ${slow} slow -> ${path.relative(repoRoot, outPath)}`);

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
