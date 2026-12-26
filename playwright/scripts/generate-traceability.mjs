import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..");
const modulesDir = path.join(repoRoot, "playwright", "modules");
const reportsDir = path.join(repoRoot, "playwright", "reports");

const MODULE_PRIORITY = {
  "live-api-rbac": "P0",
  "critical-negatives": "P0",
  "rbac-tenant": "P0",
  "cross-module": "P0",
  contracts: "P0",
  "operations-gate": "P0",
  "community-admin": "P0",
  "resident-hub": "P0",
  "super-admin": "P1",
  procurement: "P1",
  "cpos-crm": "P1",
  "vendor-commerce": "P1",
  sports: "P1",
  healthcare: "P1",
  education: "P1",
  "service-provider": "P1",
  workforce: "P1",
  "n8n-workflows": "P2",
  "mobile-e2e": "P2",
  performance: "P2",
  accessibility: "P3",
  "cross-browser": "P2",
  visual: "P3",
};

const MODULE_ENV = {
  contracts: "LIVE_API",
  "live-api-rbac": "LIVE_API_AUTHENTICATED",
  "rbac-tenant": "MOCKED_UI + LIVE_API",
  "cross-module": "MULTI_CONTEXT_STATEFUL_MOCK",
  "n8n-workflows": "CONTRACT_VALIDATION",
};

function walkSpecs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkSpecs(full));
    else if (entry.name.endsWith(".spec.ts")) out.push(full);
  }
  return out.sort();
}

function extractTests(filePath) {
  const src = fs.readFileSync(filePath, "utf8");
  const moduleName = path.relative(modulesDir, filePath).split(path.sep)[0];
  const relFile = path.relative(repoRoot, filePath).replaceAll("\\", "/");
  const describeTags = [...src.matchAll(/test\.describe\([^,]+,\s*/g)].length;
  const globalTags = [...new Set((src.match(/@(smoke|critical|regression|api|rbac|tenant|integration|live|concurrency|responsive|accessibility|visual)/g) || []))];

  const rows = [];
  // Match test("title", ...) and test('title', ...) and test(`title`, ...)
  const rx = /^\s*test\(\s*(['"`])((?:\\.|(?!\1).)+)\1/gm;
  let m;
  let idx = 1;
  while ((m = rx.exec(src)) !== null) {
    const title = m[2];
    const inlineTags = [...new Set((title.match(/@[a-z-]+/g) || []))];
    const tags = [...new Set([...inlineTags, ...globalTags])];
    rows.push({
      testCaseId: `TC-${moduleName.toUpperCase().replace(/[^A-Z0-9]+/g, "_")}-${String(idx++).padStart(3, "0")}`,
      module: moduleName,
      priority: MODULE_PRIORITY[moduleName] || "P2",
      scenario: title,
      tags,
      environment: MODULE_ENV[moduleName] || "MOCKED_UI",
      automationFile: relFile,
      describeBlocks: describeTags,
      status: "AUTOMATED",
    });
  }
  return rows;
}

const specs = walkSpecs(modulesDir);
const matrix = specs.flatMap(extractTests);

fs.mkdirSync(reportsDir, { recursive: true });
const jsonPath = path.join(reportsDir, "traceability-matrix.json");
const mdPath = path.join(reportsDir, "traceability-matrix.md");

const summaryByModule = {};
for (const row of matrix) {
  summaryByModule[row.module] = (summaryByModule[row.module] || 0) + 1;
}

fs.writeFileSync(
  jsonPath,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      totalModules: Object.keys(summaryByModule).length,
      totalSpecFiles: specs.length,
      totalTestCases: matrix.length,
      summaryByModule,
      matrix,
    },
    null,
    2,
  ),
  "utf8",
);

const lines = [
  "# Mana Community Automation — Test Traceability Matrix",
  "",
  `- **Modules:** ${Object.keys(summaryByModule).length}`,
  `- **Spec files:** ${specs.length}`,
  `- **Total test definitions (including template/parameterized loops):** ${matrix.length}`,
  "",
  "## Module Summary",
  "",
  "| Module | Priority | Environment | Tests |",
  "| --- | --- | --- | ---: |",
  ...Object.entries(summaryByModule)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([mod, count]) =>
        `| ${mod} | ${MODULE_PRIORITY[mod] || "P2"} | ${MODULE_ENV[mod] || "MOCKED_UI"} | ${count} |`,
    ),
  "",
  "## Detailed Test Cases",
  "",
  "| ID | Module | Priority | Tags | Scenario | File |",
  "| --- | --- | --- | --- | --- | --- |",
  ...matrix.map(
    (r) =>
      `| \`${r.testCaseId}\` | ${r.module} | ${r.priority} | ${r.tags.join(" ") || "-"} | ${r.scenario.replaceAll("|", "\\|")} | \`${r.automationFile}\` |`,
  ),
  "",
];

fs.writeFileSync(mdPath, lines.join("\n"), "utf8");
console.log(
  `Generated traceability matrix: ${Object.keys(summaryByModule).length} modules, ${specs.length} specs, ${matrix.length} tests -> ${path.relative(repoRoot, mdPath)}`,
);
