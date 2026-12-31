import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachCrmBackend,
  createInitialCrmState,
  ensureLiveCrmSessionAndSeed,
  type CrmMockState,
} from "./fixtures/crm-backend.ts";

const CRM_ADMIN_URL = PORTAL_URLS["community-admin"];

test.describe.serial("CPOS Property CRM End-to-End Suite", () => {
  let state: CrmMockState;

  test.beforeEach(async ({ page }) => {
    if (!state) state = createInitialCrmState();
    await ensureLiveCrmSessionAndSeed(page, CRM_ADMIN_URL);
  });

  test("1. Pipeline Kanban: duplicate check, create lead, enforce approval gate & mark lost", async ({ page }) => {
    await attachCrmBackend(page, state);

    await page.goto(CRM_ADMIN_URL);
    const nav = page.getByLabel("Primary navigation");
    const filter = page.getByLabel("Filter navigation menu");
    await filter.fill("Property CRM");
    await nav.getByRole("link", { name: "Property CRM" }).click();
    await filter.fill("");
    await expect(page.getByRole("heading", { name: "CPOS Sales & Rental CRM" })).toBeVisible();
    await expect(page.getByText("Meera Kapoor")).toBeVisible();

    // Open New Lead modal and verify duplicate detection on Meera's phone
    await page.getByRole("button", { name: "+ New Lead" }).click();
    await page.getByPlaceholder("e.g. Karthik Reddy").fill("Karthik Reddy");
    await page.getByPlaceholder("+91 9876543210").fill("+91 9876543210");
    await page.getByRole("button", { name: "Check Duplicate" }).click();
    await expect(page.getByText(/Duplicate lead found/)).toBeVisible();

    // Enter unique contact and create lead
    await page.getByPlaceholder("+91 9876543210").fill("+91 9911223344");
    await page.getByPlaceholder("buyer@example.com").fill("karthik@example.com");
    await page.getByRole("button", { name: "Check Duplicate" }).click();
    await expect(page.getByText("No duplicate found.")).toBeVisible();
    await page.getByPlaceholder("150").fill("220");
    await page.getByRole("button", { name: "Create Lead" }).click();
    await expect(page.getByText("Lead created and added to pipeline.")).toBeVisible();
    await expect(page.getByText("Karthik Reddy")).toBeVisible();

    // Advance Karthik: NEW -> CONTACTED -> QUALIFIED
    const karthikCard = page.locator('[data-lead-card="Karthik Reddy"]');
    await karthikCard.getByRole("button", { name: /Move → Contacted/ }).click();
    await expect(page.getByText("Karthik Reddy moved to Contacted.")).toBeVisible();

    await karthikCard.getByRole("button", { name: /Move → Qualified/ }).click();
    await expect(page.getByText("Karthik Reddy moved to Qualified.")).toBeVisible();

    // Trying to move past QUALIFIED without approval should display the server approval gate
    await karthikCard.getByRole("button", { name: /Move → Site Visit/ }).click();
    await expect(page.getByText("Approval is required before advancing beyond QUALIFIED")).toBeVisible();

    // Mark Meera Kapoor as Lost with reason
    const meeraCard = page.locator('[data-lead-card="Meera Kapoor"]');
    await meeraCard.getByRole("button", { name: "Mark Lost" }).click();
    await page.getByPlaceholder("e.g. Bought elsewhere or budget mismatch").fill("Postponed purchase");
    await page.getByRole("button", { name: "Confirm Mark Lost" }).click();
    await expect(page.getByText("Meera Kapoor marked as Lost.")).toBeVisible();
  });

  test("2. Leads Directory: tags management, CSV bulk import with dedup, agent assign & CSV export", async ({ page }) => {
    await attachCrmBackend(page, state);
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/leads`);
    await expect(page.getByRole("heading", { name: "Leads Directory" })).toBeVisible();

    // Create a tag
    await page.getByRole("button", { name: "Manage Tags" }).click();
    await page.getByPlaceholder("e.g. NRI, Investor, Hot").fill("Investor");
    await page.getByRole("button", { name: "Add Tag" }).click();
    await expect(page.getByText("Tag created.")).toBeVisible();
    await page.getByRole("button", { name: "Close dialog" }).click();

    // Bulk CSV import (2 new leads + 1 duplicate of Karthik Reddy)
    await page.getByRole("button", { name: "Import CSV" }).click();
    const csvPayload = [
      "lead_name,phone,email,source,stage,budget_l",
      "Karthik Duplicate,+91 9911223344,karthik@example.com,PORTAL,NEW,220",
      "Divya Sharma,+91 9700011122,divya@example.com,WALK_IN,CONTACTED,180",
      "Arjun Verma,+91 9700033344,arjun@example.com,BROKER,NEW,95",
    ].join("\n");
    await page.getByLabel("CSV file").setInputFiles({
      name: "crm-import.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csvPayload, "utf-8"),
    });
    await expect(page.getByText("Created: 2 · Duplicates Skipped: 1 · Errors: 0")).toBeVisible();
    await page.getByRole("button", { name: "Close dialog" }).click();

    await expect(page.getByText("Divya Sharma")).toBeVisible();
    await expect(page.getByText("Arjun Verma")).toBeVisible();

    // Reassign agent for Divya Sharma
    await page.getByLabel("Assign agent for Divya Sharma").selectOption("Ravi Sharma");
    await expect(page.getByText("Assigned lead to Ravi Sharma.")).toBeVisible();

    // Export CSV
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("crm-leads.csv");
  });

  test("3. Lead 360° Detail & Approvals Queue: tags, call log, SMS, email, follow-up, docs & approval", async ({ page }) => {
    await attachCrmBackend(page, state);
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/leads`);
    await page.getByRole("link", { name: "Karthik Reddy" }).click();
    await expect(page.getByRole("heading", { name: "Karthik Reddy" })).toBeVisible();

    // Attach Investor tag
    await page.getByRole("button", { name: "+ Investor" }).click();
    await expect(page.getByRole("button", { name: "✓ Investor" })).toBeVisible();

    // Log a connected call
    await page.getByRole("button", { name: "Log Call" }).click();
    await page.getByPlaceholder("Summary of the call…").fill("Buyer wants East-facing 4BHK");
    await page.getByRole("button", { name: "Save Call Log" }).click();
    await expect(page.getByText("Call logged.")).toBeVisible();
    await expect(page.getByText(/Buyer wants East-facing 4BHK/)).toBeVisible();

    // Send SMS
    await page.getByRole("button", { name: "Send SMS" }).click();
    const smsDialog = page.getByRole("dialog", { name: "Send SMS to Karthik Reddy" });
    await smsDialog.getByRole("button", { name: "Quick Template 1" }).click();
    await smsDialog.getByRole("button", { name: "Send SMS" }).click();
    await expect(page.getByText("SMS delivered and logged.")).toBeVisible();

    // Send Email from Template
    await page.getByRole("button", { name: "Send Email" }).click();
    const emailDialog = page.getByRole("dialog", { name: "Send Email to Karthik Reddy" });
    await emailDialog.getByRole("combobox").selectOption("1");
    await emailDialog.getByRole("button", { name: "Send Email" }).click();
    await expect(page.getByText("Email sent and logged.")).toBeVisible();

    // Upload Document
    await page.getByLabel("Upload lead document").setInputFiles({
      name: "kyc-passport.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 mock", "utf-8"),
    });
    await expect(page.getByText("Document uploaded to vault.")).toBeVisible();
    await expect(page.getByText("kyc-passport.pdf")).toBeVisible();

    // Request Deal Approval
    await page.getByRole("button", { name: "Request Approval" }).click();
    await page.getByPlaceholder(/High-value 4BHK/).fill("Deal value ₹220 L ready for closing");
    await page.getByRole("button", { name: "Submit for Approval" }).click();
    await expect(page.getByText("Approval request submitted to managers.")).toBeVisible();

    // Approve in Approvals Queue
    await page.getByLabel("CPOS CRM sections").getByRole("link", { name: "Approvals", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Deal Approval Queue" })).toBeVisible();
    await expect(page.getByText("Karthik Reddy")).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).first().click();
    await expect(page.getByText("Karthik Reddy approved and moved to Negotiation.")).toBeVisible();
  });

  test("4. Analytics, Heatmap, Weighted Forecast, Leaderboard & Targets, Brokers & Commissions", async ({ page }) => {
    await attachCrmBackend(page, state);
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/analytics`);
    await expect(page.getByRole("heading", { name: "CRM Analytics & Sales Forecast" })).toBeVisible();
    await expect(page.getByText("Pipeline Funnel")).toBeVisible();
    await expect(page.getByText("Probability-Weighted Forecast")).toBeVisible();
    await expect(page.getByText("Call Outcome Breakdown")).toBeVisible();
    await expect(page.getByText("Hourly Activity Heatmap (24h)")).toBeVisible();
    await expect(page.getByText("Deal Rotting Alerts (Stale Leads)")).toBeVisible();

    // Leaderboard & Targets
    await page.getByRole("link", { name: "Leaderboard & Targets" }).click();
    await expect(page.getByRole("heading", { name: "Agent Leaderboard & Sales Targets" })).toBeVisible();
    await expect(page.getByText("Asha Rao").first()).toBeVisible();
    await page.getByRole("button", { name: "Save Target" }).click();
    await expect(page.getByText(/Saved monthly target for/)).toBeVisible();

    // Brokers & Commissions
    await page.getByRole("link", { name: "Brokers" }).click();
    await expect(page.getByRole("heading", { name: "Brokers & Commissions" })).toBeVisible();
    await page.getByPlaceholder("e.g. Suresh Gupta").fill("Neha Properties");
    await page.getByRole("button", { name: "Add Broker" }).click();
    await expect(page.getByText("Broker registered.")).toBeVisible();

    await page.getByRole("button", { name: "Link Broker & Compute Commission" }).click();
    await expect(page.getByText("Broker linked to lead and commission entry generated.")).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).first().click();
    await expect(page.getByText("Commission approved.")).toBeVisible();
  });

  test("5. Drip Sequences, Bulk Campaigns, Custom Report Builder & Portal Integrations", async ({ page }) => {
    await attachCrmBackend(page, state);
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/drip`);
    await expect(page.getByRole("heading", { name: "Drip Sequences, Email Templates & Campaigns" })).toBeVisible();

    // Create Drip Sequence
    await page.getByPlaceholder("e.g. New Buyer Nurture").fill("New Buyer Nurture");
    await page.getByRole("button", { name: "+ Add Step" }).click();
    await page.getByRole("button", { name: "Save Drip Sequence" }).click();
    await expect(page.getByText("Email drip sequence created.")).toBeVisible();
    await expect(page.getByText("New Buyer Nurture")).toBeVisible();

    // Launch Bulk Email Campaign
    await page.getByPlaceholder("e.g. Weekend Tower B Open House Invite").fill("Weekend Tower B Open House");
    await page.getByPlaceholder("<p>Hi {{name}}, join us this Saturday!</p>").fill("<p>Hi {{name}}, visit us!</p>");
    await page.getByRole("button", { name: "Send Bulk Campaign" }).click();
    await expect(page.getByText(/Bulk campaign sent to \d+ lead/)).toBeVisible();
    await expect(page.getByText("Weekend Tower B Open House")).toBeVisible();

    // Custom Report Builder
    await page.getByLabel("CPOS CRM sections").getByRole("link", { name: "Reports" }).click();
    await expect(page.getByRole("heading", { name: "Custom CRM Report Builder" })).toBeVisible();
    await page.getByPlaceholder("0").first().fill("150");
    await expect(page.getByText("Karthik Reddy")).toBeVisible();
    const reportDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: /Export Filtered CSV/ }).click();
    expect((await reportDownload).suggestedFilename()).toBe("crm-custom-report.csv");

    // Portal Integrations & Web Form Builder
    await page.getByLabel("CPOS CRM sections").getByRole("link", { name: "Integrations" }).click();
    await expect(page.getByRole("heading", { name: "Portal Integrations & Web Lead Capture" })).toBeVisible();
    await expect(page.getByText("mana-portal-key-2026", { exact: true })).toBeVisible();
    await page.getByPlaceholder("Asha Rao, Ravi Sharma, Priya Nair").fill("Asha Rao, Priya Nair");
    await page.getByRole("button", { name: "Save Agent Pool" }).click();
    await expect(page.getByText("Round-robin agent pool updated.")).toBeVisible();

    await page.getByRole("button", { name: "Send Test Inbound Lead" }).click();
    await expect(page.getByText(/Inbound test lead "Ananya Rao" created/)).toBeVisible();
  });

  test("6. Real Estate OS: unit soft-hold, site visit conflict check, pre-launch convert, custom pipeline & cost sheet", async ({
    page,
  }) => {
    await attachCrmBackend(page, state);
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/real-estate`);
    await expect(page.getByRole("heading", { name: "Real Estate CRM Modules" })).toBeVisible();

    // Add property unit B-403 & soft-hold for lead
    await page.getByPlaceholder("e.g. B-403").fill("B-403");
    await page.getByRole("button", { name: "Add Unit" }).click();
    await expect(page.getByText("Unit added to inventory.")).toBeVisible();
    await expect(page.getByText("B-403")).toBeVisible();

    await page.getByRole("button", { name: "Soft-Hold for Lead" }).first().click();
    await expect(page.getByText("Unit soft-held and linked to lead.")).toBeVisible();
    await expect(page.getByText("SOFT_HOLD")).toBeVisible();

    // Site Visit Calendar & Conflict Check
    await page.getByRole("button", { name: /Site Visit Calendar/ }).click();
    await page.locator('input[type="datetime-local"]').fill("2026-12-28T11:00");
    await page.getByRole("button", { name: "Schedule Site Visit" }).click();
    await expect(page.getByText("Site visit scheduled.")).toBeVisible();

    // Duplicate overlapping slot should return conflict banner
    await page.locator('input[type="datetime-local"]').fill("2026-12-28T11:00");
    await page.getByRole("button", { name: "Schedule Site Visit" }).click();
    await expect(page.getByText(/already has a site visit scheduled/)).toBeVisible();

    // Pre-Launch registration & conversion
    await page.getByRole("button", { name: /Pre-Launch/ }).click();
    await page.getByPlaceholder("e.g. Sneha Rao").fill("Sneha Rao");
    await page.getByPlaceholder("+91 9822001122").fill("+91 9822001122");
    await page.getByRole("button", { name: "Register Pre-Launch Buyer" }).click();
    await expect(page.getByText("Pre-launch interest registered.")).toBeVisible();
    await page.getByRole("button", { name: "Convert to Lead" }).first().click();
    await expect(page.getByText(/Converted pre-launch registration into CRM lead "Sneha Rao"/)).toBeVisible();

    // Custom Pipeline
    await page.getByRole("button", { name: /Custom Pipelines/ }).click();
    await page.getByPlaceholder("e.g. Phase 2 Under-Construction").fill("Phase 2 Under-Construction");
    await page.getByRole("button", { name: "Create Pipeline" }).click();
    await expect(page.getByText("Custom project pipeline created.")).toBeVisible();

    // Cost Sheet calculation on Lead 360
    await page.getByLabel("CPOS CRM sections").getByRole("link", { name: "Leads" }).click();
    await page.getByRole("link", { name: "Karthik Reddy" }).click();
    await page.getByRole("button", { name: "Cost Sheet" }).click();
    await page.getByRole("button", { name: "Calculate Cost Sheet" }).click();
    await expect(page.getByText("Milestone Payment Plan")).toBeVisible();
    await expect(page.getByText("Booking Token (10%)")).toBeVisible();
  });

  test("7. Workflows, Auto-WhatsApp, 99acres Email Parser, Server Report Query, Commission Payout & Broker Portal", async ({
    page,
  }) => {
    await attachCrmBackend(page, state);
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/workflows`);
    await expect(page.getByRole("heading", { name: "Workflow Automation Rules" })).toBeVisible();

    await page.getByPlaceholder("e.g. High-Budget VIP Alert").fill("High-Budget VIP Alert");
    await page.getByRole("button", { name: "Create Workflow Rule" }).click();
    await expect(page.getByText("Workflow automation rule created.")).toBeVisible();
    await expect(page.getByText("High-Budget VIP Alert")).toBeVisible();
    await page.getByRole("button", { name: "Pause" }).first().click();
    await expect(page.getByText("PAUSED")).toBeVisible();

    // Integrations: Auto-WhatsApp + 99acres Email Parser
    await page.getByLabel("CPOS CRM sections").getByRole("link", { name: "Integrations" }).click();
    await page.getByLabel(/Automatically send WhatsApp welcome message/).check();
    await page.getByRole("button", { name: "Save WhatsApp Automation" }).click();
    await expect(page.getByText("Auto-WhatsApp welcome enabled.")).toBeVisible();

    await page
      .getByPlaceholder(/Name: Rahul Verma/)
      .fill("Name: Rahul Verma\nPhone: +91 9812345678\nBudget: 145 Lakhs");
    await page.getByRole("button", { name: "Parse & Capture Lead" }).click();
    await expect(page.getByText('Parsed 99ACRES email into lead "Rahul Verma".')).toBeVisible();

    // Server Custom Report Query
    await page.getByLabel("CPOS CRM sections").getByRole("link", { name: "Reports" }).click();
    await page.getByRole("button", { name: "Run Server Query" }).click();
    await expect(page.getByText(/Server Query: \d+ matched/)).toBeVisible();

    // Commission Payout + Broker Self-Service Portal
    await page.getByLabel("CPOS CRM sections").getByRole("link", { name: "Brokers" }).click();
    await page.getByRole("button", { name: "Record Payout" }).first().click();
    await page.getByPlaceholder("e.g. UTR99887766").fill("UTR99887766");
    await page.getByRole("button", { name: "Settle Payout" }).click();
    await expect(page.getByText("Commission payout settled.")).toBeVisible();
    await expect(page.getByText("PAID", { exact: true })).toBeVisible();

    await page.getByPlaceholder("Referral Name *").fill("Broker Referral Lead");
    await page.getByRole("button", { name: "Submit Referral Lead" }).click();
    await expect(page.getByText("Broker referral submitted via self-service portal.")).toBeVisible();
  });

  test("8. Negative: CSV import failure and unit double-hold conflict display server error cleanly", async ({ page }) => {
    await attachCrmBackend(page, state);

    await page.route("**/api/v1/cpos/crm/leads/import", (route) =>
      route.fulfill({ status: 400, json: { message: "Malformed CSV header: missing lead_name" } }),
    );
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/leads`);
    await page.getByRole("button", { name: "Import CSV" }).click();
    await page.getByLabel("CSV file").setInputFiles({
      name: "bad.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("wrong,columns\n1,2", "utf-8"),
    });
    await expect(page.getByText("Malformed CSV header: missing lead_name")).toBeVisible();
    await page.getByRole("button", { name: "Close dialog" }).click();

    await page.route("**/api/v1/cpos/crm/leads/*/link-unit/*", (route) =>
      route.fulfill({ status: 409, json: { message: "Unit already soft-held by another lead" } }),
    );
    await page.goto(`${CRM_ADMIN_URL}/cpos/crm/real-estate`);
    await page.getByPlaceholder("e.g. B-403").fill("C-707");
    await page.getByRole("button", { name: "Add Unit" }).click();
    await expect(page.getByText("Unit added to inventory.")).toBeVisible();
    await page.getByRole("button", { name: "Soft-Hold for Lead" }).first().click();
    await expect(page.getByText("Unit already soft-held by another lead")).toBeVisible();
    await expect(page.getByText("Unit soft-held and linked to lead.")).toHaveCount(0);
  });
});
