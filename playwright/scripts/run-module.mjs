import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..");
const frontendRoot =
  process.env.MANA_FRONTEND_ROOT || path.resolve(repoRoot, "..", "..", "frontend");

const candidateNodeModules = [
  path.join(repoRoot, "node_modules"),
  path.join(frontendRoot, "node_modules"),
  path.resolve(frontendRoot, "..", "..", "mana-community-app", "node_modules"),
];

const foundNodeModules = candidateNodeModules.find((dir) =>
  fs.existsSync(path.join(dir, "@playwright", "test", "cli.js")),
);

if (!foundNodeModules) {
  console.error(
    "Playwright CLI not found in mana-community-automation, frontend/node_modules, or sibling mana-community-app/node_modules.",
  );
  process.exit(1);
}

const pwCli = path.join(foundNodeModules, "@playwright", "test", "cli.js");
const moduleArg = process.argv[2] || "all";
const extraArgs = process.argv.slice(3);

const moduleConfigMap = {
  all: "playwright/playwright.config.ts",
  procurement: "playwright/modules/procurement/playwright.config.ts",
  "cpos-crm": "playwright/modules/cpos-crm/playwright.config.ts",
  "community-admin": "playwright/modules/community-admin/playwright.config.ts",
  "resident-hub": "playwright/modules/resident-hub/playwright.config.ts",
  "open-platform": "playwright/modules/open-platform/playwright.config.ts",
  "vendor-commerce": "playwright/modules/vendor-commerce/playwright.config.ts",
  "operations-gate": "playwright/modules/operations-gate/playwright.config.ts",
  "super-admin": "playwright/modules/super-admin/playwright.config.ts",
  sports: "playwright/modules/sports/playwright.config.ts",
  healthcare: "playwright/modules/healthcare/playwright.config.ts",
  education: "playwright/modules/education/playwright.config.ts",
  "education-live": "playwright/modules/education-live/playwright.config.ts",
  "service-provider": "playwright/modules/service-provider/playwright.config.ts",
  workforce: "playwright/modules/workforce/playwright.config.ts",
  contracts: "playwright/modules/contracts/playwright.config.ts",
  performance: "playwright/modules/performance/playwright.config.ts",
  "n8n-workflows": "playwright/modules/n8n-workflows/playwright.config.ts",
  "mobile-e2e": "playwright/modules/mobile-e2e/playwright.config.ts",
  "rbac-tenant": "playwright/modules/rbac-tenant/playwright.config.ts",
  "cross-module": "playwright/modules/cross-module/playwright.config.ts",
  accessibility: "playwright/modules/accessibility/playwright.config.ts",
  "cross-browser": "playwright/modules/cross-browser/playwright.config.ts",
  visual: "playwright/modules/visual/playwright.config.ts",
  "live-api-rbac": "playwright/modules/live-api-rbac/playwright.config.ts",
  "critical-negatives": "playwright/modules/critical-negatives/playwright.config.ts",
};

const configPath = moduleConfigMap[moduleArg];
if (!configPath) {
  console.error(
    `Unknown module '${moduleArg}'. Available: ${Object.keys(moduleConfigMap).join(", ")}`,
  );
  process.exit(1);
}

const env = { ...process.env };
env.NODE_PATH = env.NODE_PATH
  ? `${foundNodeModules}${path.delimiter}${env.NODE_PATH}`
  : foundNodeModules;

const res = spawnSync(
  process.execPath,
  [pwCli, "test", "-c", configPath, ...extraArgs],
  {
    cwd: repoRoot,
    env,
    stdio: "inherit",
  },
);

process.exit(res.status ?? 1);
