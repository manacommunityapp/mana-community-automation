# Mana Community Automation

Module-wise Playwright E2E automation suite for the **Mana Community** platform across all 10 React web portals.

## Directory Structure

```text
mana-community-automation/
├── package.json
├── mobile/maestro/                        # Maestro E2E YAML smoke flows for all 9 Expo mobile apps
├── n8n/                                   # 176 n8n workflows (33 domains), 16 runner scripts, client SDK & docker-compose
└── playwright/
    ├── playwright.config.ts               # Unified config running all 16 module projects
    ├── scripts/
    │   └── run-module.mjs                 # Module runner (run one module or "all")
    ├── shared/
    │   ├── portal-urls.ts                 # Fixed Vite port/URL registry (5174–5183)
    │   └── auth-helper.ts                 # Shared session mock + E2E_USE_LIVE=1 passthrough
    └── modules/
        ├── procurement/                   # Admin + Vendor + Resident Procurement Hub (4 tests)
        ├── cpos-crm/                      # CPOS Sales, Rental & Real Estate CRM (7 tests)
        ├── community-admin/               # Notices, Governance, Complaints, Facilities, CPOS Properties, IoT/AdTech/GST
        ├── resident-hub/                  # Overview, Notices, Fresh, Helpdesk, Social, Verticals, Kitty, Wallet, Wellness
        ├── vendor-commerce/               # Marketplace Products, Seller Orders & Merchant Verticals/AdTech
        ├── operations-gate/               # Walk-in Visitors, Gate Checkout, Parcel Desk OTP, Turnstiles/ANPR/SOS
        ├── super-admin/                   # Platform Communities, SaaS Subscriptions, Permissions, Audit Logs, CPN Network
        ├── sports/                        # Sports Portal Overview & Tournaments
        ├── healthcare/                    # Diagnostics SLA Queue & Report Delivery
        ├── education/                     # Schools & Colleges, Students & Academics
        ├── service-provider/              # Verified Provider Catalog & Offerings
        ├── workforce/                     # Community Job Board & Hiring Listings
        ├── contracts/                     # Optional Live API Contract Checks (LIVE_API_URL)
        ├── performance/                   # Web Vitals & JS Heap Budget Smoke Checks
        ├── n8n-workflows/                 # 176 n8n Workflow JSON Schema, Secret Scan & Client SDK Fallback Tests
        └── mobile-e2e/                    # 9-App Maestro Flow Parity, Mobile n8n Service & Optional Expo-Web Smoke
```

## Setup

```bash
pnpm install
pnpm exec playwright install chromium
```

Set `MANA_FRONTEND_ROOT` if the `frontend/` workspace is not located at `../../frontend` relative to this repository.

## Running Tests

Run everything:

```bash
pnpm run test:all
```

Run a single module:

```bash
pnpm run test:procurement
pnpm run test:cpos-crm
pnpm run test:community-admin
pnpm run test:resident-hub
pnpm run test:vendor-commerce
pnpm run test:operations-gate
pnpm run test:super-admin
pnpm run test:sports
pnpm run test:healthcare
pnpm run test:education
pnpm run test:service-provider
pnpm run test:workforce
pnpm run test:contracts
pnpm run test:performance
pnpm run test:n8n
pnpm run test:mobile-e2e
```

Run n8n AI workflow domain audits (direct runner scripts):

```bash
pnpm run n8n:all
pnpm run n8n:health
pnpm run n8n:commerce
pnpm run n8n:safety
```

### Live Backend Mode

Set `E2E_USE_LIVE=1` to bypass mock `/api/**` routes and test directly against the Vite dev proxy target (`http://localhost:8080`).

## Default Local Portal Ports

| Portal | Port | Env Override |
| --- | --- | --- |
| `community-admin` | 5174 | `E2E_ADMIN_PORT` |
| `vendor` | 5175 | `E2E_VENDOR_PORT` |
| `resident` | 5176 | `E2E_RESIDENT_PORT` |
| `operations` | 5177 | `E2E_OPERATIONS_PORT` |
| `super-admin` | 5178 | `E2E_SUPER_ADMIN_PORT` |
| `sports` | 5179 | `E2E_SPORTS_PORT` |
| `healthcare` | 5180 | `E2E_HEALTHCARE_PORT` |
| `education` | 5181 | `E2E_EDUCATION_PORT` |
| `service-provider` | 5182 | `E2E_SERVICE_PROVIDER_PORT` |
| `workforce` | 5183 | `E2E_WORKFORCE_PORT` |
