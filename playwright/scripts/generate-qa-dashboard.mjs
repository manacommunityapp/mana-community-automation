#!/usr/bin/env node
/**
 * Mana Community Quality Control Center — consolidated QA report generator.
 *
 * Combines:
 *   1. Local Playwright traceability matrix (playwright/reports/traceability-matrix.json)
 *   2. Latest GitHub Actions run status per repository (when --live or GITHUB_TOKEN/GH_TOKEN is provided)
 *
 * Outputs:
 *   - playwright/reports/qa-control-center.json
 *   - playwright/reports/qa-control-center.html
 *   - Appends Markdown summary to $GITHUB_STEP_SUMMARY when running in GitHub Actions
 *
 * Usage:
 *   node playwright/scripts/generate-qa-dashboard.mjs --offline
 *   node playwright/scripts/generate-qa-dashboard.mjs --live
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectSentryMonitoring } from "./sentry-readiness.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..");
const reportsDir = path.join(repoRoot, "playwright", "reports");
const traceabilityPath = path.join(reportsDir, "traceability-matrix.json");

const ORG = process.env.MANA_GH_ORG || "manacommunityapp";
const OFFLINE = process.argv.includes("--offline");
const FORCE_LIVE = process.argv.includes("--live");
const RELEASE_READINESS = process.argv.includes("--release-readiness");
const REQUIRE_SENTRY = process.argv.includes("--require-sentry") || process.argv.includes("--strict-sentry");
const TOKEN = process.env.MANA_REPOS_TOKEN || process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";

const TRACKED_REPOS = [
  { repo: "mana-community-automation", area: "QA Automation", kind: "automation" },
  { repo: "mana-community-app", area: "Main Web App", kind: "web" },
  { repo: "mana-community-service", area: "Core Backend", kind: "backend" },
  { repo: "mana-community-apps", area: "9-App Mobile Monorepo", kind: "mobile" },
  { repo: "mana-community-mobile", area: "Legacy Mobile App", kind: "mobile" },
  { repo: "mana-resident-app", area: "Resident Portal", kind: "portal" },
  { repo: "mana-community-admin", area: "Community Admin Portal", kind: "portal" },
  { repo: "mana-super-admin", area: "Super Admin Portal", kind: "portal" },
  { repo: "mana-vendor-portal", area: "Vendor Portal", kind: "portal" },
  { repo: "mana-service-provider-portal", area: "Service Provider Portal", kind: "portal" },
  { repo: "mana-operations-app", area: "Operations / Gate Portal", kind: "portal" },
  { repo: "mana-sports-portal", area: "Sports Portal", kind: "portal" },
  { repo: "mana-healthcare-portal", area: "Healthcare Portal", kind: "portal" },
  { repo: "mana-education-portal", area: "Education Portal", kind: "portal" },
  { repo: "mana-workforce-portal", area: "Workforce Portal", kind: "portal" },
  { repo: "mana-community-auth", area: "Auth Service", kind: "backend" },
  { repo: "mana-community-apigateway", area: "API Gateway", kind: "backend" },
  { repo: "mana-community-payment", area: "Payment Service", kind: "backend" },
  { repo: "mana-community-finance", area: "Finance Service", kind: "backend" },
  { repo: "mana-community-wallet", area: "Wallet Service", kind: "backend" },
  { repo: "mana-community-health", area: "Health Service", kind: "backend" },
  { repo: "mana-community-emergency", area: "Emergency Service", kind: "backend" },
  { repo: "mana-identity-service", area: "Identity Service", kind: "backend" },
];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function loadTraceability() {
  if (!fs.existsSync(traceabilityPath)) {
    const res = spawnSync(process.execPath, [path.join(here, "generate-traceability.mjs")], {
      cwd: repoRoot,
      stdio: "inherit",
    });
    if (res.status !== 0) {
      throw new Error("Failed to generate traceability-matrix.json");
    }
  }
  return JSON.parse(fs.readFileSync(traceabilityPath, "utf8"));
}

async function fetchLatestRun(repo) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "mana-qa-control-center",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

  try {
    const res = await fetch(`https://api.github.com/repos/${ORG}/${repo}/actions/runs?per_page=1`, {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return { status: "unknown", conclusion: `http_${res.status}`, branch: null, updatedAt: null, url: `https://github.com/${ORG}/${repo}/actions` };
    }
    const body = await res.json();
    const run = body?.workflow_runs?.[0];
    if (!run) {
      return { status: "none", conclusion: "no_runs", branch: null, updatedAt: null, url: `https://github.com/${ORG}/${repo}/actions` };
    }
    return {
      status: run.status || "unknown",
      conclusion: run.conclusion || run.status || "unknown",
      branch: run.head_branch || null,
      workflowName: run.name || null,
      updatedAt: run.updated_at || null,
      url: run.html_url || `https://github.com/${ORG}/${repo}/actions`,
    };
  } catch {
    return { status: "unknown", conclusion: "unreachable", branch: null, updatedAt: null, url: `https://github.com/${ORG}/${repo}/actions` };
  }
}

function statusBadge(conclusion) {
  if (conclusion === "success") return { cls: "ok", label: "PASS" };
  if (conclusion === "failure" || conclusion === "timed_out" || conclusion === "cancelled") return { cls: "fail", label: conclusion.toUpperCase() };
  if (conclusion === "in_progress" || conclusion === "queued") return { cls: "warn", label: conclusion.toUpperCase() };
  return { cls: "muted", label: String(conclusion || "UNKNOWN").toUpperCase() };
}

function sentryBadge(status) {
  if (status === "pass") return { cls: "ok", label: "PASS" };
  if (status === "fail") return { cls: "fail", label: "BLOCKED" };
  if (status === "unreachable") return { cls: "warn", label: "UNREACHABLE" };
  return { cls: "muted", label: String(status || "NOT_CONFIGURED").toUpperCase() };
}

function renderHtml(report) {
  const sentry = report.monitoring?.sentry;
  const sBadge = sentryBadge(sentry?.status);
  const crashFreeLabel =
    sentry?.metrics?.crashFreeSessionRate !== null && sentry?.metrics?.crashFreeSessionRate !== undefined
      ? `${(sentry.metrics.crashFreeSessionRate * 100).toFixed(2)}%`
      : "—";
  const sentryIssuesRows = (sentry?.topIssues || [])
    .map((issue) => `<tr>
      <td>${escapeHtml(issue.shortId)}</td>
      <td>${escapeHtml(issue.level.toUpperCase())}</td>
      <td>${escapeHtml(issue.project || "—")}</td>
      <td>${escapeHtml(issue.count)}</td>
      <td>${escapeHtml(issue.title)}</td>
    </tr>`)
    .join("\n");
  const repoRows = report.repositories
    .map((r) => {
      const b = statusBadge(r.latestRun.conclusion);
      return `<tr>
        <td><a href="${escapeHtml(r.latestRun.url)}" target="_blank" rel="noreferrer">${escapeHtml(r.repo)}</a></td>
        <td>${escapeHtml(r.area)}</td>
        <td>${escapeHtml(r.kind)}</td>
        <td><span class="badge ${b.cls}">${escapeHtml(b.label)}</span></td>
        <td>${escapeHtml(r.latestRun.branch || "—")}</td>
        <td>${escapeHtml(r.latestRun.workflowName || "—")}</td>
        <td>${escapeHtml(r.latestRun.updatedAt ? r.latestRun.updatedAt.slice(0, 19).replace("T", " ") + "Z" : "—")}</td>
      </tr>`;
    })
    .join("\n");

  const moduleRows = Object.entries(report.traceability.summaryByModule)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mod, count]) => `<tr><td>${escapeHtml(mod)}</td><td>${escapeHtml(count)}</td></tr>`)
    .join("\n");

  const prioRows = Object.entries(report.traceability.byPriority)
    .map(([p, count]) => `<tr><td>${escapeHtml(p)}</td><td>${escapeHtml(count)}</td></tr>`)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Mana Community — Quality Control Center</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; background: #f8fafc; color: #0f172a; }
    header { background: #064e3b; color: #fff; padding: 20px 28px; }
    header h1 { margin: 0; font-size: 1.4rem; }
    header p { margin: 4px 0 0; opacity: 0.85; font-size: 0.9rem; }
    main { max-width: 1200px; margin: 24px auto; padding: 0 20px 40px; display: grid; gap: 20px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; }
    .card .label { font-size: 0.78rem; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; }
    .card .value { font-size: 1.7rem; font-weight: 700; margin-top: 4px; }
    section { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px 18px; overflow-x: auto; }
    h2 { margin: 0 0 12px; font-size: 1.05rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
    th { color: #475569; font-weight: 600; background: #f1f5f9; }
    a { color: #047857; text-decoration: none; font-weight: 500; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
    .badge.ok { background: #dcfce7; color: #166534; }
    .badge.fail { background: #fee2e2; color: #991b1b; }
    .badge.warn { background: #fef3c7; color: #92400e; }
    .badge.muted { background: #e2e8f0; color: #334155; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
  </style>
</head>
<body>
  <header>
    <h1>Mana Community — Quality Control Center</h1>
    <p>Generated ${escapeHtml(report.generatedAt)} · Mode: ${escapeHtml(report.mode)} · Org: ${escapeHtml(report.org)}</p>
  </header>
  <main>
    <div class="cards">
      <div class="card"><div class="label">Tracked Repos</div><div class="value">${report.ciSummary.total}</div></div>
      <div class="card"><div class="label">CI Passing</div><div class="value">${report.ciSummary.passing}</div></div>
      <div class="card"><div class="label">CI Failing</div><div class="value">${report.ciSummary.failing}</div></div>
      <div class="card"><div class="label">CI Unknown / Offline</div><div class="value">${report.ciSummary.unknown}</div></div>
      <div class="card"><div class="label">QA Modules</div><div class="value">${report.traceability.totalModules}</div></div>
      <div class="card"><div class="label">Automated Cases</div><div class="value">${report.traceability.totalTestCases}</div></div>
    </div>

    <section>
      <h2>Crash &amp; Error Monitoring (Sentry Release Readiness)</h2>
      <p>
        Status: <span class="badge ${sBadge.cls}">${escapeHtml(sBadge.label)}</span>
        · Environment: <strong>${escapeHtml(sentry?.environment || "production")}</strong>
        · Fatal (unresolved): <strong>${escapeHtml(sentry?.metrics?.unresolvedFatalCount ?? 0)}</strong>
        · Error issues: <strong>${escapeHtml(sentry?.metrics?.unresolvedErrorCount ?? 0)}</strong>
        · 24h events: <strong>${escapeHtml(sentry?.metrics?.totalErrorEvents24h ?? 0)}</strong>
        · Crash-free rate: <strong>${escapeHtml(crashFreeLabel)}</strong>
      </p>
      ${sentry?.reasons?.length ? `<p style="color:#991b1b;font-weight:600;">Blockers: ${escapeHtml(sentry.reasons.join(" | "))}</p>` : ""}
      ${sentryIssuesRows ? `<table><thead><tr><th>Issue</th><th>Level</th><th>Project</th><th>Events</th><th>Title</th></tr></thead><tbody>${sentryIssuesRows}</tbody></table>` : ""}
    </section>

    <section>
      <h2>Repository CI Health</h2>
      <table>
        <thead>
          <tr><th>Repository</th><th>Area</th><th>Type</th><th>Latest Status</th><th>Branch</th><th>Workflow</th><th>Updated (UTC)</th></tr>
        </thead>
        <tbody>${repoRows}</tbody>
      </table>
    </section>

    <div class="grid-2">
      <section>
        <h2>Traceability by Priority</h2>
        <table>
          <thead><tr><th>Priority</th><th>Cases</th></tr></thead>
          <tbody>${prioRows}</tbody>
        </table>
      </section>
      <section>
        <h2>Traceability by Module</h2>
        <table>
          <thead><tr><th>Module</th><th>Cases</th></tr></thead>
          <tbody>${moduleRows}</tbody>
        </table>
      </section>
    </div>
  </main>
</body>
</html>
`;
}

async function main() {
  const traceability = loadTraceability();
  const byPriority = {};
  for (const row of traceability.matrix ?? []) {
    const p = row.priority || "Unassigned";
    byPriority[p] = (byPriority[p] || 0) + 1;
  }

  const useLive = !OFFLINE && (FORCE_LIVE || Boolean(TOKEN));
  const [repositories, sentry] = await Promise.all([
    Promise.all(
      TRACKED_REPOS.map(async (entry) => ({
        ...entry,
        latestRun: useLive
          ? await fetchLatestRun(entry.repo)
          : { status: "offline", conclusion: "offline", branch: null, workflowName: null, updatedAt: null, url: `https://github.com/${ORG}/${entry.repo}/actions` },
      })),
    ),
    collectSentryMonitoring({
      offline: OFFLINE || !useLive,
      requireConfigured: REQUIRE_SENTRY,
    }),
  ]);

  const ciSummary = { total: repositories.length, passing: 0, failing: 0, inProgress: 0, unknown: 0 };
  for (const r of repositories) {
    const c = r.latestRun.conclusion;
    if (c === "success") ciSummary.passing += 1;
    else if (c === "failure" || c === "timed_out" || c === "cancelled") ciSummary.failing += 1;
    else if (c === "in_progress" || c === "queued") ciSummary.inProgress += 1;
    else ciSummary.unknown += 1;
  }

  const releaseGatePassed = ciSummary.failing === 0 && Boolean(sentry.gatePassed);
  const report = {
    generatedAt: new Date().toISOString(),
    org: ORG,
    mode: useLive ? "live" : "offline",
    releaseReadiness: {
      passed: releaseGatePassed,
      requireSentry: REQUIRE_SENTRY,
      ciFailingCount: ciSummary.failing,
      sentryGatePassed: Boolean(sentry.gatePassed),
      blockers: [
        ...(ciSummary.failing > 0 ? [`${ciSummary.failing} repository CI run(s) failing.`] : []),
        ...(sentry.reasons || []),
      ],
    },
    monitoring: {
      sentry,
    },
    ciSummary,
    traceability: {
      totalModules: traceability.totalModules,
      totalSpecFiles: traceability.totalSpecFiles,
      totalTestCases: traceability.totalTestCases,
      byPriority,
      summaryByModule: traceability.summaryByModule,
    },
    repositories,
  };

  fs.mkdirSync(reportsDir, { recursive: true });
  const jsonPath = path.join(reportsDir, "qa-control-center.json");
  const htmlPath = path.join(reportsDir, "qa-control-center.html");
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  fs.writeFileSync(htmlPath, renderHtml(report), "utf8");

  console.log(
    `Generated QA Control Center (${report.mode}): ${ciSummary.total} repos (${ciSummary.passing} passing, ${ciSummary.failing} failing, ${ciSummary.unknown} unknown) | ${report.traceability.totalTestCases} automated cases -> ${path.relative(repoRoot, htmlPath)}`,
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      "### Mana Community Quality Control Center",
      `- **Mode:** \`${report.mode}\` | **Repos:** ${ciSummary.total} (${ciSummary.passing} passing, ${ciSummary.failing} failing, ${ciSummary.unknown} unknown)`,
      `- **Sentry Gate (\`${sentry.environment}\`):** \`${sentry.status}\` (fatal: ${sentry.metrics.unresolvedFatalCount}, errors: ${sentry.metrics.unresolvedErrorCount}, 24h events: ${sentry.metrics.totalErrorEvents24h}, gatePassed: ${sentry.gatePassed})`,
      `- **Automated QA cases:** ${report.traceability.totalTestCases} across ${report.traceability.totalModules} modules`,
      "",
      "| Repository | Area | Status | Branch | Workflow |",
      "| --- | --- | --- | --- | --- |",
      ...repositories.map(
        (r) =>
          `| [${r.repo}](${r.latestRun.url}) | ${r.area} | ${statusBadge(r.latestRun.conclusion).label} | ${r.latestRun.branch || "—"} | ${r.latestRun.workflowName || "—"} |`,
      ),
    ];
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n", "utf8");
  }

  if (RELEASE_READINESS && !releaseGatePassed) {
    console.error("Release readiness check FAILED:", report.releaseReadiness.blockers.join(" | "));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
