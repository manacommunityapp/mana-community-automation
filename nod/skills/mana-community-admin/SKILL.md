---
name: mana-community-admin
description: Nod task guide for Mana Community Admin, Super Admin web portals, and Mana Manage / Mana Control mobile apps (finance, CPOS leases, KYC, governance, notices, platform ops).
---

# Community Admin, Super Admin, Manage & Control

- **Web portals:** `community-admin`, `super-admin`
- **Mobile apps:** `manage`, `platform`
- **Workflow domains:** `admin`, `auth`, `community`, `cpos`, `finance`, `governance`, `infra`, `iot`, `notices`, `parking`, `privacy`, `procurement-inventory`, `safety`

## Mandatory Trust Checks
- Financial actions >= INR 25,000 (e.g., rent escalations, billing runs, penalty waivers, vendor payouts) **must** pause for approval.
- Official broadcasts (`admin-announcement-optimize`, `notice-statutory-formatter`) require human review before sending.
- Commercial tenant KYC (`cpos-tenant-kyc-compliance-screener`) must remain `MANUAL_REVIEW` unless verified against original documents.
- `super-admin` / `platform` architecture or tenant changes require explicit `SUPER_ADMIN` approval; never auto-deploy or rotate secrets.
