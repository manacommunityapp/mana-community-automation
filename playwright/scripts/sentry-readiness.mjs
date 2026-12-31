#!/usr/bin/env node
/**
 * Sentry Crash & Error Readiness collector and gate evaluator.
 *
 * Queries Sentry REST API v0 for unresolved fatal/error issues and optional
 * session crash-free health when SENTRY_AUTH_TOKEN + SENTRY_ORG are set.
 * Fails release readiness when fatal issues, error spikes, or crash-free
 * regression thresholds are breached.
 */

export const DEFAULT_SENTRY_POLICY = {
  maxUnresolvedFatal: 0,
  maxUnresolvedErrors: 5,
  maxErrorEvents24h: 100,
  minCrashFreeRate: 0.995,
  statsPeriod: "24h",
};

function parsePositiveNumber(raw, fallback) {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function resolveSentryPolicyFromEnv(env = process.env) {
  return {
    maxUnresolvedFatal: parsePositiveNumber(
      env.SENTRY_MAX_UNRESOLVED_FATAL,
      DEFAULT_SENTRY_POLICY.maxUnresolvedFatal,
    ),
    maxUnresolvedErrors: parsePositiveNumber(
      env.SENTRY_MAX_UNRESOLVED_ERRORS,
      DEFAULT_SENTRY_POLICY.maxUnresolvedErrors,
    ),
    maxErrorEvents24h: parsePositiveNumber(
      env.SENTRY_MAX_ERROR_EVENTS_24H,
      DEFAULT_SENTRY_POLICY.maxErrorEvents24h,
    ),
    minCrashFreeRate: parsePositiveNumber(
      env.SENTRY_MIN_CRASH_FREE_RATE,
      DEFAULT_SENTRY_POLICY.minCrashFreeRate,
    ),
    statsPeriod: String(env.SENTRY_STATS_PERIOD || DEFAULT_SENTRY_POLICY.statsPeriod),
  };
}

function summarizeIssue(issue) {
  const countNum = Number(issue?.count ?? 0);
  return {
    id: String(issue?.id ?? ""),
    shortId: String(issue?.shortId ?? issue?.id ?? ""),
    title: String(issue?.title ?? issue?.metadata?.title ?? "Untitled Sentry issue"),
    level: String(issue?.level ?? "error"),
    count: Number.isFinite(countNum) ? countNum : 0,
    userCount: Number(issue?.userCount ?? 0) || 0,
    project: String(issue?.project?.slug ?? issue?.project?.name ?? ""),
    lastSeen: issue?.lastSeen ? String(issue.lastSeen) : null,
    permalink: issue?.permalink ? String(issue.permalink) : null,
    isUnhandled: Boolean(issue?.isUnhandled),
  };
}

export function evaluateSentryReadiness(snapshot, policy = DEFAULT_SENTRY_POLICY, options = {}) {
  const requireConfigured = Boolean(options.requireConfigured);
  const environment = snapshot?.environment || options.environment || "production";

  if (!snapshot || snapshot.status === "offline") {
    return {
      configured: false,
      status: "offline",
      gatePassed: !requireConfigured,
      environment,
      checkedAt: snapshot?.checkedAt || new Date().toISOString(),
      policy,
      metrics: {
        unresolvedFatalCount: 0,
        unresolvedErrorCount: 0,
        totalErrorEvents24h: 0,
        crashFreeSessionRate: null,
      },
      topIssues: [],
      reasons: requireConfigured
        ? ["Sentry check ran offline while --require-sentry is active."]
        : [],
    };
  }

  if (snapshot.status === "not_configured") {
    return {
      configured: false,
      status: "not_configured",
      gatePassed: !requireConfigured,
      environment,
      checkedAt: snapshot.checkedAt || new Date().toISOString(),
      policy,
      metrics: {
        unresolvedFatalCount: 0,
        unresolvedErrorCount: 0,
        totalErrorEvents24h: 0,
        crashFreeSessionRate: null,
      },
      topIssues: [],
      reasons: requireConfigured
        ? ["SENTRY_AUTH_TOKEN / SENTRY_ORG are not configured for strict release readiness."]
        : [],
    };
  }

  if (snapshot.status === "unreachable" || snapshot.error) {
    return {
      configured: true,
      status: "unreachable",
      gatePassed: !requireConfigured,
      environment,
      checkedAt: snapshot.checkedAt || new Date().toISOString(),
      policy,
      metrics: {
        unresolvedFatalCount: 0,
        unresolvedErrorCount: 0,
        totalErrorEvents24h: 0,
        crashFreeSessionRate: null,
      },
      topIssues: [],
      reasons: [
        snapshot.error || "Sentry REST API could not be reached within timeout.",
      ],
    };
  }

  const fatalIssues = (snapshot.fatalIssues || []).map(summarizeIssue);
  const errorIssues = (snapshot.errorIssues || []).map(summarizeIssue);
  const unresolvedFatalCount = fatalIssues.length;
  const unresolvedErrorCount = errorIssues.length;
  const totalErrorEvents24h = [...fatalIssues, ...errorIssues].reduce(
    (sum, item) => sum + item.count,
    0,
  );
  const crashFreeSessionRate =
    typeof snapshot.crashFreeSessionRate === "number" && Number.isFinite(snapshot.crashFreeSessionRate)
      ? snapshot.crashFreeSessionRate
      : null;

  const reasons = [];
  if (unresolvedFatalCount > policy.maxUnresolvedFatal) {
    reasons.push(
      `Unresolved fatal Sentry issues (${unresolvedFatalCount}) exceed allowed maximum (${policy.maxUnresolvedFatal}).`,
    );
  }
  if (unresolvedErrorCount > policy.maxUnresolvedErrors) {
    reasons.push(
      `Unresolved error Sentry issues (${unresolvedErrorCount}) exceed allowed maximum (${policy.maxUnresolvedErrors}).`,
    );
  }
  if (totalErrorEvents24h > policy.maxErrorEvents24h) {
    reasons.push(
      `Error/fatal events in ${policy.statsPeriod} (${totalErrorEvents24h}) exceed allowed maximum (${policy.maxErrorEvents24h}).`,
    );
  }
  if (crashFreeSessionRate !== null && crashFreeSessionRate < policy.minCrashFreeRate) {
    reasons.push(
      `Crash-free session rate (${(crashFreeSessionRate * 100).toFixed(2)}%) is below ${(policy.minCrashFreeRate * 100).toFixed(2)}%.`,
    );
  }

  const gatePassed = reasons.length === 0;
  const topIssues = [...fatalIssues, ...errorIssues]
    .sort((a, b) => (a.level === "fatal" ? -1 : 0) - (b.level === "fatal" ? -1 : 0) || b.count - a.count)
    .slice(0, 10);

  return {
    configured: true,
    status: gatePassed ? "pass" : "fail",
    gatePassed,
    environment,
    org: snapshot.org || null,
    projects: snapshot.projects || [],
    checkedAt: snapshot.checkedAt || new Date().toISOString(),
    policy,
    metrics: {
      unresolvedFatalCount,
      unresolvedErrorCount,
      totalErrorEvents24h,
      crashFreeSessionRate,
    },
    topIssues,
    reasons,
  };
}

export async function fetchSentrySnapshot(config, fetchImpl = fetch) {
  const checkedAt = new Date().toISOString();
  const baseUrl = String(config?.baseUrl || "https://sentry.io").replace(/\/+$/, "");
  const org = String(config?.org || "").trim();
  const token = String(config?.authToken || "").trim();
  const environment = String(config?.environment || "production").trim();
  const statsPeriod = String(config?.statsPeriod || "24h").trim();
  const projects = Array.isArray(config?.projects)
    ? config.projects.map((p) => p.trim()).filter(Boolean)
    : [];

  if (!token || !org) {
    return { status: "not_configured", environment, org: org || null, projects, checkedAt };
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    "User-Agent": "mana-qa-control-center",
  };

  async function queryIssues(level) {
    const params = new URLSearchParams({
      query: `is:unresolved level:${level}`,
      statsPeriod,
      sort: "freq",
      per_page: "25",
    });
    if (environment) params.append("environment", environment);
    for (const proj of projects) params.append("project", proj);

    const url = `${baseUrl}/api/0/organizations/${encodeURIComponent(org)}/issues/?${params.toString()}`;
    const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      throw new Error(`Sentry issues query failed (HTTP ${res.status})`);
    }
    const body = await res.json();
    return Array.isArray(body) ? body : [];
  }

  async function queryCrashFreeRate() {
    const params = new URLSearchParams({
      field: "sum(session)",
      statsPeriod,
    });
    params.append("field", "crash_free_rate(session)");
    if (environment) params.append("environment", environment);
    for (const proj of projects) params.append("project", proj);

    const url = `${baseUrl}/api/0/organizations/${encodeURIComponent(org)}/sessions/?${params.toString()}`;
    try {
      const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) return null;
      const body = await res.json();
      const groups = Array.isArray(body?.groups) ? body.groups : [];
      const rawRate = groups[0]?.totals?.["crash_free_rate(session)"];
      return typeof rawRate === "number" && Number.isFinite(rawRate) ? rawRate : null;
    } catch {
      return null;
    }
  }

  try {
    const [fatalIssues, errorIssues, crashFreeSessionRate] = await Promise.all([
      queryIssues("fatal"),
      queryIssues("error"),
      queryCrashFreeRate(),
    ]);

    return {
      status: "ok",
      org,
      projects,
      environment,
      checkedAt,
      fatalIssues,
      errorIssues,
      crashFreeSessionRate,
    };
  } catch (err) {
    return {
      status: "unreachable",
      org,
      projects,
      environment,
      checkedAt,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function collectSentryMonitoring(options = {}) {
  const env = options.env || process.env;
  const policy = options.policy || resolveSentryPolicyFromEnv(env);
  const environment = options.environment || env.SENTRY_ENVIRONMENT || "production";
  const requireConfigured = Boolean(options.requireConfigured);

  if (options.offline) {
    return evaluateSentryReadiness(
      { status: "offline", environment, checkedAt: new Date().toISOString() },
      policy,
      { requireConfigured, environment },
    );
  }

  const projectsRaw = String(env.SENTRY_PROJECTS || "");
  const projects = projectsRaw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const snapshot = await fetchSentrySnapshot(
    {
      baseUrl: env.SENTRY_BASE_URL || "https://sentry.io",
      org: env.SENTRY_ORG || "",
      authToken: env.SENTRY_AUTH_TOKEN || "",
      environment,
      projects,
      statsPeriod: policy.statsPeriod,
    },
    options.fetchImpl,
  );

  return evaluateSentryReadiness(snapshot, policy, { requireConfigured, environment });
}
