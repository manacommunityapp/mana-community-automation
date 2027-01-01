# Nod by n8n — Mana Community Integration

This folder connects [**Nod by n8n**](https://nod.n8n.io) ([github.com/n8n-io/nod](https://github.com/n8n-io/nod)) to:
- **All 10 Mana Web Portals** (`new code base/frontend/mana-*` via `@manacommunityapp/api-sdk` + `@manacommunityapp/ui-kit`)
- **All 10 Mana Mobile Apps** (`new code base/mobile/apps/*` via `packages/shared/services/nodService.ts`)
- **All 176 self-hosted n8n workflows** (`../workflows/`) across 33 operational domains

## Folder Layout

```text
nod/
├── .env.nod.example          # Env template for Nod, MCP bridge, portals & mobile
├── docker-compose.nod.yml    # Compose overlay adding mana-nod-mcp (:4320) to n8n (:5678)
├── app-plugin/               # n8n-io/nod Agent Plugin manifest (plugin.json, app.json, mcp.json, contract.json)
├── mcp-server/
│   ├── catalog.mjs           # Canonical 10-portal + 10-mobile-app registry & Trust Check evaluator
│   ├── server.mjs            # Zero-dependency Streamable HTTP MCP server + REST bridge + approval queue
│   └── server.test.mjs       # Node built-in test suite
├── skills/                   # Progressive-disclosure SKILL.md guides for Nod
│   ├── mana-community-ops/
│   ├── mana-community-admin/
│   ├── mana-resident-lifestyle/
│   ├── mana-commerce-vendor/
│   ├── mana-gate-operations/
│   ├── mana-sports-academy/
│   ├── mana-healthcare-safety/
│   └── mana-workforce-hrm/
└── scripts/
    └── setup-nod.cjs         # Validates manifests, skills, workflows & bootstraps .env.nod
```

## Quick Start

### 1. Validate & bootstrap config
```bash
npm run nod:setup
npm run nod:test
```

### 2. Run the Mana Nod MCP Bridge
Local Node.js (zero extra dependencies, Node 22+):
```bash
npm run nod:mcp
# Listening on http://127.0.0.1:4320
#   MCP Streamable HTTP: POST http://127.0.0.1:4320/mcp
#   REST Bridge:         http://127.0.0.1:4320/api/nod/*
#   Health check:        GET  http://127.0.0.1:4320/healthz
```

Or with Docker alongside n8n:
```bash
docker compose -f docker-compose.yml -f nod/docker-compose.nod.yml up -d
```

### 3. Connect self-hosted Nod (`n8n-io/nod`)
1. Run Nod (desktop app from https://nod.n8n.io or self-host via `git clone https://github.com/n8n-io/nod && cd nod/deployment/self-host && sh setup.sh && docker compose up -d --build --wait`).
2. Add the custom app plugin from `nod/app-plugin/` (`mcp.json` exposes both `mana-community` on `:4320/mcp` and `mana-n8n-engine` on `:5678/mcp-server/http`).
3. Load the skills from `nod/skills/` (`SKILL.md`).
4. Set `MANA_NOD_API_TOKEN` (or `NOD_AUTH_TOKEN`) in `nod/.env.nod` before exposing beyond `localhost`.

## Portal & Mobile Environment Variables

### Web Portals (`.env.local` in each portal)
```env
VITE_NOD_BRIDGE_URL=http://localhost:4320
VITE_NOD_PUBLIC_URL=http://localhost:4310
VITE_AUTOMATION_WEBHOOK_URL=http://localhost:5678/webhook
```

### Mobile Apps (`.env` in mobile app or root)
```env
EXPO_PUBLIC_NOD_BRIDGE_URL=http://localhost:4320
EXPO_PUBLIC_NOD_PUBLIC_URL=http://localhost:4310
EXPO_PUBLIC_N8N_AI_WEBHOOK_URL=http://localhost:5678/webhook/mobile-ai-assistant
```

## Trust Check Policy (Human-in-the-Loop)

Every `mana_run_workflow` call and `POST /api/nod/tasks` request passes through `evaluateTrustCheck()`. Execution pauses with HTTP `202` (`status: "approval_required"`) when any condition triggers:
- Financial impact **>= ₹25,000** (`HIGH` at >= ₹100,000)
- Community-wide broadcasts
- Legal, compliance, role, or KYC mutations
- Clinical / healthcare or emergency / gate safety actions
- Destructive actions (delete, lock, revoke)

When n8n is offline, the bridge returns `status: "unavailable"` and **never** reports fake clearance or completed mutations.
