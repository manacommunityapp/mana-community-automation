import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { automationService } from "../../../n8n/client/automationService.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");
const workflowsRoot = path.join(repoRoot, "n8n", "workflows");

const SECRET_PATTERNS = [
  /AIzaSy[0-9A-Za-z\-_]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /ghp_[A-Za-z0-9]{20,}/,
  /xoxb-[0-9A-Za-z-]+/,
  /sk-ant-[0-9A-Za-z-]+/,
  /AQ\.Ab8RN[0-9A-Za-z\-_]+/,
];

function collectWorkflowJson(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectWorkflowJson(full));
    } else if (entry.name.endsWith(".json")) {
      results.push(full);
    }
  }
  return results;
}

test.describe("n8n AI Workflows & Client SDK Integrity", () => {
  test("validates all n8n workflow definitions, domain coverage, schemas, and zero hardcoded secrets", () => {
    const domainDirs = fs
      .readdirSync(workflowsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory());
    expect(domainDirs.length, "Expected at least one n8n domain directory").toBeGreaterThan(0);

    for (const domainDir of domainDirs) {
      const domainFiles = collectWorkflowJson(path.join(workflowsRoot, domainDir.name));
      expect(
        domainFiles.length,
        `Domain directory n8n/workflows/${domainDir.name} should contain at least one workflow JSON`,
      ).toBeGreaterThan(0);
    }

    const files = collectWorkflowJson(workflowsRoot);
    expect(files.length, "Expected at least one n8n workflow JSON definition").toBeGreaterThan(0);

    const seenNames = new Map<string, string>();
    for (const file of files) {
      const rel = path.relative(repoRoot, file);
      const raw = fs.readFileSync(file, "utf8");
      for (const pattern of SECRET_PATTERNS) {
        expect(raw, `Secret pattern found in ${rel}`).not.toMatch(pattern);
      }
      const parsed = JSON.parse(raw) as {
        name?: unknown;
        nodes?: unknown;
        connections?: unknown;
      };
      expect(typeof parsed.name === "string" && parsed.name.trim().length > 0, `Missing or empty workflow name in ${rel}`).toBe(true);
      expect(Array.isArray(parsed.nodes) && parsed.nodes.length > 0, `Missing nodes in ${rel}`).toBe(true);

      const name = (parsed.name as string).trim();
      expect(
        seenNames.has(name),
        `Duplicate workflow name "${name}" in ${rel} (already defined in ${seenNames.get(name)})`,
      ).toBe(false);
      seenNames.set(name, rel);

      for (const [idx, node] of (parsed.nodes as Array<Record<string, unknown>>).entries()) {
        expect(
          typeof node?.type === "string" && node.type.trim().length > 0,
          `Node #${idx} missing type in ${rel}`,
        ).toBe(true);
        expect(
          typeof node?.name === "string" && node.name.trim().length > 0,
          `Node #${idx} missing name in ${rel}`,
        ).toBe(true);
      }

      if (parsed.connections !== undefined) {
        expect(
          typeof parsed.connections === "object" && parsed.connections !== null && !Array.isArray(parsed.connections),
          `Invalid connections object in ${rel}`,
        ).toBe(true);
      }
    }
  });

  test("verifies automationService client SDK offline fallback contracts", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error("Simulated offline n8n");
    };
    try {
      expect(await automationService.isAvailable()).toBe(false);

      const triage = await automationService.triageTicket({
        ticketId: 101,
        title: "Elevator power failure Block B",
        description: "Elevator stopped between 3rd and 4th floor",
        category: "ELEVATOR",
        location: "Block B Lift 2",
      });
      expect(triage.status).toBe("success");
      expect(triage.analysis.assignedDepartment).toBe("ELEVATOR");

      const kyc = await automationService.screenCommercialTenantKyc({
        tenantName: "Blue Dart Retail Express",
        gstin: "29AABCS1429B1Z1",
        tradeCategory: "LOGISTICS",
      });
      expect(kyc.status).toBe("fallback");
      expect(kyc.kycVerdict).toBe("CLEARED");

      const lease = await automationService.calculateLeaseRentEscalation({
        currentMonthlyRent: 100000,
        escalationPercentage: 10,
      });
      expect(lease.status).toBe("fallback");
      expect(lease.escalatedMonthlyRent).toBe(110000);
      expect(lease.taxBreakdown.netPayableByTenant).toBe(118800);

      const catering = await automationService.cateringPlatform({
        communityId: "1",
        residentId: "RES-CATER-404",
        partySize: 50,
        cuisine: "North Indian Buffet",
      });
      expect(catering.status).toBe("fallback");
      expect(catering.workflowId).toBe("catering-platform");
      expect(catering.data.partySize).toBe(50);

      const symptom = await automationService.healthAiSymptomGuide({
        residentId: "RES-MED-99",
        symptoms: ["Mild fever", "Headache"],
        durationDays: 2,
      });
      expect(symptom.status).toBe("fallback");
      expect(symptom.workflowId).toBe("health-ai-symptom-guide");
      expect(symptom.data.symptoms).toEqual(["Mild fever", "Headache"]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("negative: HTTP 500 webhook errors and invalid GSTIN fall back safely without throwing", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: "Upstream n8n error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    try {
      expect(await automationService.isAvailable()).toBe(false);

      const lease = await automationService.calculateLeaseRentEscalation({
        currentMonthlyRent: 50000,
        escalationPercentage: 10,
      });
      expect(lease.status).toBe("fallback");
      expect(lease.escalatedMonthlyRent).toBe(55000);

      const kyc = await automationService.screenCommercialTenantKyc({
        tenantName: "Invalid GSTIN Entity",
        gstin: "NOT-A-VALID-GSTIN",
        tradeCategory: "RETAIL",
      });
      expect(kyc.status).toBe("fallback");
      expect(kyc.tenantName).toBe("Invalid GSTIN Entity");
      expect(kyc.gstin).toBe("NOT-A-VALID-GSTIN");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
