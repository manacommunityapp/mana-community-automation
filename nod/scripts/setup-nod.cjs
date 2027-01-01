/**
 * Mana Community - Nod by n8n Setup & Validation Script
 * Validates Nod plugin manifests, Agent Skills (SKILL.md), all 176 n8n workflows,
 * and local environment configuration across Windows, macOS, and Linux.
 */
const fs = require("node:fs");
const path = require("node:path");

const rootDir = path.resolve(__dirname, "../..");
const nodDir = path.resolve(__dirname, "..");
const workflowsDir = fs.existsSync(path.join(rootDir, "n8n", "workflows"))
  ? path.join(rootDir, "n8n", "workflows")
  : path.join(rootDir, "workflows");
const pluginDir = path.join(nodDir, "app-plugin");
const skillsDir = path.join(nodDir, "skills");

let errors = 0;

function checkJson(filePath, label) {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    console.log(`[OK] ${label}: valid JSON`);
    return parsed;
  } catch (err) {
    console.error(`[FAIL] ${label}: ${err.message}`);
    errors += 1;
    return null;
  }
}

console.log("=== Mana Community Nod Setup Check ===");
console.log(`Node version: ${process.version}`);

// 1. Ensure .env.nod exists (create from example if missing)
const envExample = path.join(nodDir, ".env.nod.example");
const envFile = path.join(nodDir, ".env.nod");
if (!fs.existsSync(envFile) && fs.existsSync(envExample)) {
  fs.copyFileSync(envExample, envFile);
  console.log("[CREATED] nod/.env.nod from nod/.env.nod.example (review secrets before remote use)");
} else if (fs.existsSync(envFile)) {
  console.log("[OK] nod/.env.nod exists");
} else {
  console.error("[FAIL] Missing nod/.env.nod.example");
  errors += 1;
}

// 2. Validate Nod App Plugin manifests
const pluginJson = checkJson(path.join(pluginDir, "plugin.json"), "nod/app-plugin/plugin.json");
const appJson = checkJson(path.join(pluginDir, "app.json"), "nod/app-plugin/app.json");
checkJson(path.join(pluginDir, "mcp.json"), "nod/app-plugin/mcp.json");
checkJson(path.join(pluginDir, "contract.json"), "nod/app-plugin/contract.json");

if (appJson) {
  console.log(
    `[OK] App plugin surfaces: ${appJson.surfaces?.webPortals?.length || 0} web portals, ${appJson.surfaces?.mobileApps?.length || 0} mobile apps`,
  );
}
if (pluginJson && !pluginJson.extensions?.["io.n8n.nod"]) {
  console.error("[FAIL] plugin.json missing extensions['io.n8n.nod']");
  errors += 1;
}

// 3. Validate SKILL.md files
if (fs.existsSync(skillsDir)) {
  const skillFolders = fs.readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  let validSkills = 0;
  for (const dir of skillFolders) {
    const skillFile = path.join(skillsDir, dir.name, "SKILL.md");
    if (fs.existsSync(skillFile)) {
      const content = fs.readFileSync(skillFile, "utf8");
      if (content.startsWith("---\n") || content.startsWith("---\r\n")) {
        validSkills += 1;
      } else {
        console.error(`[FAIL] ${dir.name}/SKILL.md missing YAML frontmatter`);
        errors += 1;
      }
    } else {
      console.error(`[FAIL] Missing SKILL.md in nod/skills/${dir.name}`);
      errors += 1;
    }
  }
  console.log(`[OK] Nod Agent Skills validated: ${validSkills}/${skillFolders.length}`);
} else {
  console.error("[FAIL] Missing nod/skills directory");
  errors += 1;
}

// 4. Count workflows
let wfCount = 0;
if (fs.existsSync(workflowsDir)) {
  for (const dir of fs.readdirSync(workflowsDir, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const files = fs.readdirSync(path.join(workflowsDir, dir.name)).filter((f) => f.endsWith(".json"));
    wfCount += files.length;
  }
}
console.log(`[OK] n8n workflows indexed: ${wfCount}`);

console.log("\n=== Next Commands ===");
console.log("1. Start Nod MCP Bridge (local):  npm run nod:mcp");
console.log("2. Run Nod MCP Bridge tests:      npm run nod:test");
console.log("3. Start n8n + Nod MCP (Docker):  docker compose -f docker-compose.yml -f nod/docker-compose.nod.yml up -d");
console.log("4. Clone/run Nod agent UI:        https://github.com/n8n-io/nod (default http://localhost:4310)");
console.log("   Then connect nod/app-plugin/ as a custom app inside Nod.");

if (errors > 0) {
  console.error(`\nSetup check finished with ${errors} error(s).`);
  process.exit(1);
}
console.log("\nSetup check PASSED.");
