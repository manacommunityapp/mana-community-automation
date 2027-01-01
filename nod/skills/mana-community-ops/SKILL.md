---
name: mana-community-ops
description: Master Nod guide for Mana Community across all 10 web portals, 10 mobile apps, and 176 self-hosted n8n workflows. Load first before calling any mana_* MCP tool.
---

# Mana Community Operations Skill (Nod)

Use this skill whenever orchestrating tasks across Mana Community's web portals, mobile apps, or n8n automation workflows.

## Always Do First
1. Identify the target surface (`web` or `mobile`) and `appId`.
2. Call `mana_get_app_context` to retrieve the allowed workflow domains, default webhooks, and safety guardrails.
3. Before calling `mana_run_workflow`, run `mana_evaluate_trust_check` (the MCP bridge also enforces this automatically).
4. If the bridge returns `status: "approval_required"`, **stop** and surface the approval ID, risk level, reasons, and checklist to the human user. Never pass `approved: true` without explicit human confirmation.
5. If n8n returns `status: "unavailable"`, state clearly that live automation is offline and **never** claim a tenant was cleared, a post was moderated, or a record was updated.

## Portal & Mobile Skill Routing
- `community-admin`, `super-admin`, mobile `manage`, `platform` -> `mana-community-admin`
- `resident`, mobile `community` -> `mana-resident-lifestyle`
- `vendor`, `service-provider`, mobile `partner`, `field` -> `mana-commerce-vendor`
- `operations`, mobile `gate` -> `mana-gate-operations`
- `sports`, `education`, mobile `sports`, `education` -> `mana-sports-academy`
- `healthcare`, mobile `healthpro` -> `mana-healthcare-safety`
- `workforce`, mobile `workforce` -> `mana-workforce-hrm`
