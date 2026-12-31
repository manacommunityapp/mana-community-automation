# Mana Community Automation — Test Traceability Matrix

- **Modules:** 25
- **Spec files:** 27
- **Total test definitions (including template/parameterized loops):** 119

## Module Summary

| Module | Priority | Environment | Tests |
| --- | --- | --- | ---: |
| accessibility | P3 | MOCKED_UI | 2 |
| community-admin | P0 | MOCKED_UI | 4 |
| contracts | P0 | LIVE_API | 10 |
| cpos-crm | P1 | MOCKED_UI | 8 |
| critical-negatives | P0 | MOCKED_UI | 7 |
| cross-browser | P2 | MOCKED_UI | 1 |
| cross-module | P0 | MULTI_CONTEXT_STATEFUL_MOCK | 8 |
| education | P1 | MOCKED_UI | 9 |
| education-live | P2 | MOCKED_UI | 4 |
| healthcare | P1 | MOCKED_UI | 3 |
| live-api-rbac | P0 | LIVE_API_AUTHENTICATED | 4 |
| mobile-e2e | P2 | MOCKED_UI | 13 |
| n8n-workflows | P2 | CONTRACT_VALIDATION | 3 |
| open-platform | P2 | MOCKED_UI | 3 |
| operations-gate | P0 | MOCKED_UI | 3 |
| performance | P2 | MOCKED_UI | 1 |
| procurement | P1 | MOCKED_UI | 5 |
| rbac-tenant | P0 | MOCKED_UI + LIVE_API | 10 |
| resident-hub | P0 | MOCKED_UI | 3 |
| service-provider | P1 | MOCKED_UI | 3 |
| sports | P1 | MOCKED_UI | 3 |
| super-admin | P1 | MOCKED_UI | 4 |
| vendor-commerce | P1 | MOCKED_UI | 3 |
| visual | P3 | MOCKED_UI | 2 |
| workforce | P1 | MOCKED_UI | 3 |

## Detailed Test Cases

| ID | Module | Priority | Tags | Scenario | File |
| --- | --- | --- | --- | --- | --- |
| `TC-ACCESSIBILITY-001` | accessibility | P3 | @accessibility @responsive | ${portal.name} passes responsive & control checks at ${vp.name} | `playwright/modules/accessibility/accessibility-responsive.spec.ts` |
| `TC-ACCESSIBILITY-002` | accessibility | P3 | @accessibility @responsive | ${portal.name} has zero critical or serious axe-core WCAG 2.1 AA violations | `playwright/modules/accessibility/accessibility-responsive.spec.ts` |
| `TC-COMMUNITY_ADMIN-001` | community-admin | P0 | - | publishes announcements, creates & votes on governance proposals, and inspects helpdesk & facilities | `playwright/modules/community-admin/community-admin.spec.ts` |
| `TC-COMMUNITY_ADMIN-002` | community-admin | P0 | - | reviews pending KYC queue (approve & reject) | `playwright/modules/community-admin/community-admin.spec.ts` |
| `TC-COMMUNITY_ADMIN-003` | community-admin | P0 | - | negative: shows validation/API error banners and blocks unauthorized resident access | `playwright/modules/community-admin/community-admin.spec.ts` |
| `TC-COMMUNITY_ADMIN-004` | community-admin | P0 | - | operates extended admin modules: Approvals/Roles, Elections/Bylaws, Finance ERP/TDS, Maintenance & Event Admin | `playwright/modules/community-admin/community-admin.spec.ts` |
| `TC-CONTRACTS-001` | contracts | P0 | - | GET /actuator/health returns UP | `playwright/modules/contracts/live-api-smoke.spec.ts` |
| `TC-CONTRACTS-002` | contracts | P0 | - | GET /api/auth/public-key returns RSA-OAEP-256 publicKey contract | `playwright/modules/contracts/live-api-smoke.spec.ts` |
| `TC-CONTRACTS-003` | contracts | P0 | - | Protected procurement endpoint enforces 401 when unauthenticated | `playwright/modules/contracts/live-api-smoke.spec.ts` |
| `TC-CONTRACTS-004` | contracts | P0 | - | Protected ported ecosystem endpoints enforce authentication (no 404/5xx) | `playwright/modules/contracts/live-api-smoke.spec.ts` |
| `TC-CONTRACTS-005` | contracts | P0 | - | Public Open User Platform endpoints respond without authentication | `playwright/modules/contracts/live-api-smoke.spec.ts` |
| `TC-CONTRACTS-001` | contracts | P0 | - | passes when fatal=0, errors within budget, and crash-free rate >= 99.5% | `playwright/modules/contracts/sentry-readiness.spec.ts` |
| `TC-CONTRACTS-002` | contracts | P0 | - | blocks release readiness on unresolved fatal issue or crash-free regression | `playwright/modules/contracts/sentry-readiness.spec.ts` |
| `TC-CONTRACTS-003` | contracts | P0 | - | handles missing Sentry credentials safely unless requireConfigured is true | `playwright/modules/contracts/sentry-readiness.spec.ts` |
| `TC-CONTRACTS-004` | contracts | P0 | - | parses mocked Sentry API responses and enforces error volume budget | `playwright/modules/contracts/sentry-readiness.spec.ts` |
| `TC-CONTRACTS-005` | contracts | P0 | - | generate-qa-dashboard --offline emits monitoring.sentry and releaseReadiness summary | `playwright/modules/contracts/sentry-readiness.spec.ts` |
| `TC-CPOS_CRM-001` | cpos-crm | P1 | - | 1. Pipeline Kanban: duplicate check, create lead, enforce approval gate & mark lost | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CPOS_CRM-002` | cpos-crm | P1 | - | 2. Leads Directory: tags management, CSV bulk import with dedup, agent assign & CSV export | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CPOS_CRM-003` | cpos-crm | P1 | - | 3. Lead 360° Detail & Approvals Queue: tags, call log, SMS, email, follow-up, docs & approval | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CPOS_CRM-004` | cpos-crm | P1 | - | 4. Analytics, Heatmap, Weighted Forecast, Leaderboard & Targets, Brokers & Commissions | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CPOS_CRM-005` | cpos-crm | P1 | - | 5. Drip Sequences, Bulk Campaigns, Custom Report Builder & Portal Integrations | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CPOS_CRM-006` | cpos-crm | P1 | - | 6. Real Estate OS: unit soft-hold, site visit conflict check, pre-launch convert, custom pipeline & cost sheet | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CPOS_CRM-007` | cpos-crm | P1 | - | 7. Workflows, Auto-WhatsApp, 99acres Email Parser, Server Report Query, Commission Payout & Broker Portal | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CPOS_CRM-008` | cpos-crm | P1 | - | 8. Negative: CSV import failure and unit double-hold conflict display server error cleanly | `playwright/modules/cpos-crm/cpos-crm.spec.ts` |
| `TC-CRITICAL_NEGATIVES-001` | critical-negatives | P0 | @critical @rbac @concurrency | payment webhook replay is idempotent and creates exactly one ledger entry | `playwright/modules/critical-negatives/critical-negatives.spec.ts` |
| `TC-CRITICAL_NEGATIVES-002` | critical-negatives | P0 | @critical @rbac @concurrency | healthcare patient records deny cross-patient IDOR even with spoofed X-Patient-Id | `playwright/modules/critical-negatives/critical-negatives.spec.ts` |
| `TC-CRITICAL_NEGATIVES-003` | critical-negatives | P0 | @critical @rbac @concurrency | emergency SOS rejects unauth/invalid payloads and never reports silent 200 on dispatch failure | `playwright/modules/critical-negatives/critical-negatives.spec.ts` |
| `TC-CRITICAL_NEGATIVES-004` | critical-negatives | P0 | @critical @rbac @concurrency | visitor QR pass cannot be reused and residents cannot self-approve gate check-in | `playwright/modules/critical-negatives/critical-negatives.spec.ts` |
| `TC-CRITICAL_NEGATIVES-005` | critical-negatives | P0 | @critical @rbac @concurrency | concurrent marketplace checkout never oversells inventory below zero | `playwright/modules/critical-negatives/critical-negatives.spec.ts` |
| `TC-CRITICAL_NEGATIVES-006` | critical-negatives | P0 | @critical @rbac @concurrency | concurrent sports scoring rejects stale version writes with 409 instead of overwriting | `playwright/modules/critical-negatives/critical-negatives.spec.ts` |
| `TC-CRITICAL_NEGATIVES-007` | critical-negatives | P0 | @critical @rbac @concurrency | public explore hides COMMUNITY-only listings, society Open Play blocks outsiders, addresses & Kitty invites enforce ownership | `playwright/modules/critical-negatives/critical-negatives.spec.ts` |
| `TC-CROSS_BROWSER-001` | cross-browser | P2 | @smoke @responsive | ${portal.name} loads and renders primary heading with zero uncaught errors | `playwright/modules/cross-browser/cross-browser-smoke.spec.ts` |
| `TC-CROSS_MODULE-001` | cross-module | P0 | @integration @critical @regression | Journey: Admin publishes statutory notice -> Resident views and acknowledges in separate context | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-CROSS_MODULE-002` | cross-module | P0 | @integration @critical @regression | Journey: Resident submits helpdesk ticket -> Admin sees ticket in Complaints queue | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-CROSS_MODULE-003` | cross-module | P0 | @integration @critical @regression | Journey: Guard emergency SOS escalation preserves safety warning on gateway failure | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-CROSS_MODULE-004` | cross-module | P0 | @integration @critical @regression | Home Services provider deck uses worker API, requires camera photo & PIN, zero stock photos | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-CROSS_MODULE-005` | cross-module | P0 | @integration @critical @regression | Fresh delivery run uses getMyDeliveries and avoids vendorId \|\| 1 fallback | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-CROSS_MODULE-006` | cross-module | P0 | @integration @critical @regression | Push token registration includes app identity in both profileService and pending screen | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-CROSS_MODULE-007` | cross-module | P0 | @integration @critical @regression | Offline queue identity binds appId, workspaceId, and roleVersion | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-CROSS_MODULE-008` | cross-module | P0 | @integration @critical @regression | Healthcare provider workspace implements full appointment lifecycle transitions | `playwright/modules/cross-module/cross-module-journeys.spec.ts` |
| `TC-EDUCATION_LIVE-001` | education-live | P2 | @live @smoke | live Education SPA shell loads with zero script errors and valid version.json | `playwright/modules/education-live/education-live-smoke.spec.ts` |
| `TC-EDUCATION_LIVE-002` | education-live | P2 | @live @smoke | unauthenticated requests to Education APIs return 401/403 | `playwright/modules/education-live/education-live-smoke.spec.ts` |
| `TC-EDUCATION_LIVE-003` | education-live | P2 | @live @smoke | plain resident is denied Education super-admin overview and institution creation (403) | `playwright/modules/education-live/education-live-smoke.spec.ts` |
| `TC-EDUCATION_LIVE-004` | education-live | P2 | @live @smoke | authenticated QA user receives valid status from Education institutions endpoint | `playwright/modules/education-live/education-live-smoke.spec.ts` |
| `TC-EDUCATION-001` | education | P1 | @live | Principal / Admin: Institutions, Admissions, Students 360, Exams/Holistic, Finance/HR, Campus, RBAC, EduSys, Recovery & Analytics | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-002` | education | P1 | @live | Accountant: creates invoice, records payment, approves and pays payroll run | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-003` | education | P1 | @live | Teacher: opens Teacher Portal, views timetable, publishes digital diary note | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-004` | education | P1 | @live | Parent & Student portals inside Education Portal and Resident App + School Bus | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-005` | education | P1 | @live | Super Admin: Education directory, Verification approval, Groups & Attach, Platform Modules & Subscriptions | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-006` | education | P1 | @live | negative: duplicate institution 409 error and unauthorized resident denied | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-007` | education | P1 | @live | scoping: Parent and Student roles only see their scoped Education Portal workspaces | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-008` | education | P1 | @live | Admin/Principal live login, dynamic institution onboarding/409/student+enquiry mutation, and cleanup teardown | `playwright/modules/education/education-portal.spec.ts` |
| `TC-EDUCATION-009` | education | P1 | @live | Live RBAC scoping: Resident denied Education workspace; Teacher/Parent/Student see scoped tabs when configured | `playwright/modules/education/education-portal.spec.ts` |
| `TC-HEALTHCARE-001` | healthcare | P1 | - | reviews diagnostic SLA queue and marks report delivered | `playwright/modules/healthcare/healthcare-portal.spec.ts` |
| `TC-HEALTHCARE-002` | healthcare | P1 | - | negative: shows error alert on SLA update failure and denies non-admin resident | `playwright/modules/healthcare/healthcare-portal.spec.ts` |
| `TC-HEALTHCARE-003` | healthcare | P1 | - | operates Clinical Queue, Doctor Verification and Referrals | `playwright/modules/healthcare/healthcare-portal.spec.ts` |
| `TC-LIVE_API_RBAC-001` | live-api-rbac | P0 | @api @rbac @tenant @live @critical | unauthenticated requests to protected write and read endpoints return 401/403 | `playwright/modules/live-api-rbac/live-api-rbac.spec.ts` |
| `TC-LIVE_API_RBAC-002` | live-api-rbac | P0 | @api @rbac @tenant @live @critical | Community A user cannot access Community B scoped endpoints by spoofing X-Community-Id or path ID | `playwright/modules/live-api-rbac/live-api-rbac.spec.ts` |
| `TC-LIVE_API_RBAC-003` | live-api-rbac | P0 | @api @rbac @tenant @live @critical | Community A and Community B residents see disjoint private community feeds | `playwright/modules/live-api-rbac/live-api-rbac.spec.ts` |
| `TC-LIVE_API_RBAC-004` | live-api-rbac | P0 | @api @rbac @tenant @live @critical | Resident token is denied admin-only API operations (403) | `playwright/modules/live-api-rbac/live-api-rbac.spec.ts` |
| `TC-MOBILE_E2E-001` | mobile-e2e | P2 | - | verifies Maestro E2E flows cover all 10 Expo apps with exact bundle identifiers | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-002` | mobile-e2e | P2 | - | verifies mobile shared n8nWorkflowService exposes domain workflows & Trust Check | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-003` | mobile-e2e | P2 | - | 1. Mana Community: onboarding + account validation + sign-in to Resident Feed & negative 401/429 | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-004` | mobile-e2e | P2 | - | 2. Mana Gate: Guard login -> dashboard + SOS/visitors, plus 401/WrongApp negative checks | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-005` | mobile-e2e | P2 | - | 3. Mana Partner: Hub tiles & Vendor role routing + 500 error resilience | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-006` | mobile-e2e | P2 | - | 4. Mana Field: workforce capability access + negative MEMBER denial | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-007` | mobile-e2e | P2 | - | 5. Mana Sports: player Hub view vs role-gated Organiser tile & pending onboarding gate | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-008` | mobile-e2e | P2 | - | 6. Mana Education: family Hub tiles + self-registration disabled validation | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-009` | mobile-e2e | P2 | - | 7. Mana Health Pro: Doctor hub + negative MEMBER role restriction | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-010` | mobile-e2e | P2 | - | 8. Mana Manage: Community Admin Dashboard + Hub (Property & CRM, Governance, Procurement) + MEMBER denial | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-011` | mobile-e2e | P2 | - | 9. Mana Workforce: HR Admin tiles vs STAFF role gating & MEMBER denial | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-012` | mobile-e2e | P2 | - | 10. Mana Control (platform): SUPER_ADMIN-only hub + non-super-admin denial | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-MOBILE_E2E-013` | mobile-e2e | P2 | - | 11. Responsive screen-size & deep-link smoke across compact phone (360x740) and tablet (768x1024) | `playwright/modules/mobile-e2e/mobile-e2e.spec.ts` |
| `TC-N8N_WORKFLOWS-001` | n8n-workflows | P2 | - | validates all n8n workflow definitions, domain coverage, schemas, and zero hardcoded secrets | `playwright/modules/n8n-workflows/n8n-workflows.spec.ts` |
| `TC-N8N_WORKFLOWS-002` | n8n-workflows | P2 | - | verifies automationService client SDK offline fallback contracts | `playwright/modules/n8n-workflows/n8n-workflows.spec.ts` |
| `TC-N8N_WORKFLOWS-003` | n8n-workflows | P2 | - | negative: HTTP 500 webhook errors and invalid GSTIN fall back safely without throwing | `playwright/modules/n8n-workflows/n8n-workflows.spec.ts` |
| `TC-OPEN_PLATFORM-001` | open-platform | P2 | - | unauthenticated guest browses /explore, listing SEO/JSON-LD, 404 private guard, and /robots.txt | `playwright/modules/open-platform/open-platform.spec.ts` |
| `TC-OPEN_PLATFORM-002` | open-platform | P2 | - | standalone non-resident uses My Mana end-to-end (Explore, Invitations, Activity, Addresses, Money & Services) | `playwright/modules/open-platform/open-platform.spec.ts` |
| `TC-OPEN_PLATFORM-003` | open-platform | P2 | - | linked resident accesses embedded My Mana hub (Explore, Invitations, Addresses, Money & Services) alongside society workspace | `playwright/modules/open-platform/open-platform.spec.ts` |
| `TC-OPERATIONS_GATE-001` | operations-gate | P0 | - | records walk-in visitor, checks out guest, registers parcel and verifies pickup OTP | `playwright/modules/operations-gate/operations-gate.spec.ts` |
| `TC-OPERATIONS_GATE-002` | operations-gate | P0 | - | negative: wrong parcel OTP, SOS 500 safety alert, degraded hardware status, and resident role denial | `playwright/modules/operations-gate/operations-gate.spec.ts` |
| `TC-OPERATIONS_GATE-003` | operations-gate | P0 | - | operates Mana Fresh Dispatch, CCTV/Patrol/Bus RFID & Active SOS, and Intercom/Displays/Bus Crew | `playwright/modules/operations-gate/operations-gate.spec.ts` |
| `TC-PERFORMANCE-001` | performance | P2 | - | ${label} meets load timing, CLS, and zero-pageerror budget | `playwright/modules/performance/web-vitals-budget.spec.ts` |
| `TC-PROCUREMENT-001` | procurement | P1 | - | 1. Admin uses Mana Buddy & RFQ -> Vendor submits quote -> Admin awards PO -> Vendor acknowledges -> Admin records GRN & pays invoice | `playwright/modules/procurement/procurement-hub.spec.ts` |
| `TC-PROCUREMENT-002` | procurement | P1 | - | 2. Reverse Auction: Admin starts auction -> Vendor places & lowers bid -> Admin awards winning bid | `playwright/modules/procurement/procurement-hub.spec.ts` |
| `TC-PROCUREMENT-003` | procurement | P1 | - | 3. Cross-Community BulkBuy: Admin launches pool -> Resident joins pool & searches verified suppliers | `playwright/modules/procurement/procurement-hub.spec.ts` |
| `TC-PROCUREMENT-004` | procurement | P1 | - | 4. Calendar, Smart Reorder, Savings, Supplier Catalogue & Reliability Feedback + MSME Finance Connect | `playwright/modules/procurement/procurement-hub.spec.ts` |
| `TC-PROCUREMENT-005` | procurement | P1 | - | 5. Negative: rejected RFQ creation & invalid reverse auction bid display server error cleanly | `playwright/modules/procurement/procurement-hub.spec.ts` |
| `TC-RBAC_TENANT-001` | rbac-tenant | P0 | @rbac @critical | all 10 portals show Sign-in on 401 and resilient error screen on 500 | `playwright/modules/rbac-tenant/all-portals-roles.spec.ts` |
| `TC-RBAC_TENANT-002` | rbac-tenant | P0 | @rbac @critical | blocked account statuses are denied on every portal even for SUPER_ADMIN | `playwright/modules/rbac-tenant/all-portals-roles.spec.ts` |
| `TC-RBAC_TENANT-003` | rbac-tenant | P0 | @rbac @critical | module-gated portals deny authorized roles when required module is disabled | `playwright/modules/rbac-tenant/all-portals-roles.spec.ts` |
| `TC-RBAC_TENANT-004` | rbac-tenant | P0 | @rbac @critical | standalone non-resident (communityId: null) boundary across portals | `playwright/modules/rbac-tenant/all-portals-roles.spec.ts` |
| `TC-RBAC_TENANT-005` | rbac-tenant | P0 | @rbac @critical | ${entry.portal}: positive & negative role/permission matrix | `playwright/modules/rbac-tenant/all-portals-roles.spec.ts` |
| `TC-RBAC_TENANT-001` | rbac-tenant | P0 | @api @rbac @tenant @live @critical | rejects forged/malformed Bearer JWT across sensitive endpoints without leaking stack traces | `playwright/modules/rbac-tenant/rbac-tenant.spec.ts` |
| `TC-RBAC_TENANT-002` | rbac-tenant | P0 | @api @rbac @tenant @live @critical | rejects cross-tenant header spoofing without authentication | `playwright/modules/rbac-tenant/rbac-tenant.spec.ts` |
| `TC-RBAC_TENANT-003` | rbac-tenant | P0 | @api @rbac @tenant @live @critical | resident with limited permissions is denied access to privileged portals | `playwright/modules/rbac-tenant/rbac-tenant.spec.ts` |
| `TC-RBAC_TENANT-004` | rbac-tenant | P0 | @api @rbac @tenant @live @critical | Community A resident never sees Community B records and spoofed header/ID gets 403 | `playwright/modules/rbac-tenant/rbac-tenant.spec.ts` |
| `TC-RBAC_TENANT-005` | rbac-tenant | P0 | @api @rbac @tenant @live @critical | Community A admin receives 403 when attempting to approve Community B KYC request | `playwright/modules/rbac-tenant/rbac-tenant.spec.ts` |
| `TC-RESIDENT_HUB-001` | resident-hub | P0 | - | explores overview, acknowledges notice, orders Mana Fresh, raises helpdesk ticket & posts socially | `playwright/modules/resident-hub/resident-hub.spec.ts` |
| `TC-RESIDENT_HUB-002` | resident-hub | P0 | - | resident Aadhaar KYC verification with negative validation & invalid OTP + wallet/session negative cases | `playwright/modules/resident-hub/resident-hub.spec.ts` |
| `TC-RESIDENT_HUB-003` | resident-hub | P0 | - | operates extended resident modules: Visitors, Group Buy, Personal Finance, Travel, Doctors, Forums, Insurance, UPI/AI/mKit & Household | `playwright/modules/resident-hub/resident-hub.spec.ts` |
| `TC-SERVICE_PROVIDER-001` | service-provider | P1 | - | publishes a new service offering in the verified provider catalog | `playwright/modules/service-provider/service-provider-portal.spec.ts` |
| `TC-SERVICE_PROVIDER-002` | service-provider | P1 | - | negative: shows server validation error on offering failure and denies resident with catalog view only | `playwright/modules/service-provider/service-provider-portal.spec.ts` |
| `TC-SERVICE_PROVIDER-003` | service-provider | P1 | - | operates Provider GST Invoices and AMC Plans | `playwright/modules/service-provider/service-provider-portal.spec.ts` |
| `TC-SPORTS-001` | sports | P1 | - | displays sports workspace overview and expands tournament events | `playwright/modules/sports/sports-portal.spec.ts` |
| `TC-SPORTS-002` | sports | P1 | - | negative: shows alert when tournaments API fails and denies unauthorized resident | `playwright/modules/sports/sports-portal.spec.ts` |
| `TC-SPORTS-003` | sports | P1 | - | operates Player Auctions, Referees & Sponsors and Live Scoring | `playwright/modules/sports/sports-portal.spec.ts` |
| `TC-SUPER_ADMIN-001` | super-admin | P1 | - | filters platform communities and creates a new SaaS subscription plan | `playwright/modules/super-admin/super-admin.spec.ts` |
| `TC-SUPER_ADMIN-002` | super-admin | P1 | - | negative: forensic hash tamper shows Mismatch (never Verified), 500 shows Unavailable, non-super-admin denied | `playwright/modules/super-admin/super-admin.spec.ts` |
| `TC-SUPER_ADMIN-003` | super-admin | P1 | - | operates Tenant Provisioning, Email/SMS Comms, DPDP Rights, Partner Keys & Fresh Hub | `playwright/modules/super-admin/super-admin.spec.ts` |
| `TC-SUPER_ADMIN-004` | super-admin | P1 | - | operates new Super Admin workflows: Directory, Email Tools, Pilot KPIs, Payment Settings, Verticals, Migration & Dashboard Modes | `playwright/modules/super-admin/super-admin.spec.ts` |
| `TC-VENDOR_COMMERCE-001` | vendor-commerce | P1 | - | creates & pauses marketplace products and confirms customer sales order | `playwright/modules/vendor-commerce/vendor-commerce.spec.ts` |
| `TC-VENDOR_COMMERCE-002` | vendor-commerce | P1 | - | negative: shows error alert on failed listing save and denies resident without vendor role | `playwright/modules/vendor-commerce/vendor-commerce.spec.ts` |
| `TC-VENDOR_COMMERCE-003` | vendor-commerce | P1 | - | operates GST Billing, Khata Ledger and Mana Fresh Seller Ops | `playwright/modules/vendor-commerce/vendor-commerce.spec.ts` |
| `TC-VISUAL-001` | visual | P3 | @visual | ${target.name} matches desktop 1440x900 baseline | `playwright/modules/visual/visual-baseline.spec.ts` |
| `TC-VISUAL-002` | visual | P3 | @visual | ${target.name} matches mobile 390x844 baseline | `playwright/modules/visual/visual-baseline.spec.ts` |
| `TC-WORKFORCE-001` | workforce | P1 | - | opens Community Job Board and posts a new job listing | `playwright/modules/workforce/workforce-portal.spec.ts` |
| `TC-WORKFORCE-002` | workforce | P1 | - | negative: shows job creation API error banner and blocks suspended account access | `playwright/modules/workforce/workforce-portal.spec.ts` |
| `TC-WORKFORCE-003` | workforce | P1 | - | operates HR Payroll Runs, Leave Approvals and Contractor Agencies | `playwright/modules/workforce/workforce-portal.spec.ts` |
