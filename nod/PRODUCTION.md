# Production Hardening Checklist — Mana Nod Integration

## 1. Authenticated Backend Proxy (Do Not Expose Bridge Tokens to Browsers/Mobile)
Never put `MANA_NOD_API_TOKEN`, `NOD_AUTH_TOKEN`, or `N8N_API_KEY` inside Vite (`VITE_*`) or Expo (`EXPO_PUBLIC_*`) env vars.

Recommended request path in production:
```text
Web Portal / Mobile App (JWT session)
  -> Spring Boot API Gateway (/api/nod/* — validates JWT, role, communityId, rate limits)
  -> Mana Nod MCP Bridge (internal network only, Bearer MANA_NOD_API_TOKEN)
  -> n8n Engine (internal network only, authenticated webhooks / MCP)
```

## 2. Database-Backed Trust Check Approvals
The standalone Node bridge persists approvals to `MANA_NOD_APPROVALS_FILE` (JSON) for local/single-container setups. For multi-instance production deployments, persist records using [db/approvals.sql](db/approvals.sql) behind the Spring Boot proxy so every approval/rejection is immutable, tenant-scoped (`community_id`), and auditable.

## 3. Reverse Proxy, TLS & CORS
- Set `NOD_PUBLIC_URL=https://nod.manacommunityhub.com` (exact origin, no trailing slash).
- Set `MANA_NOD_ALLOWED_ORIGINS` strictly to your deployed portal origins (no `*`).
- Generate strong random tokens (`openssl rand -hex 32`) for `NOD_AUTH_TOKEN`, `MANA_NOD_API_TOKEN`, and `MANA_WEBHOOK_SECRET`.
- Terminate TLS at Caddy/Nginx and keep ports `4320` and `5678` closed on public interfaces.

## 4. Portal & Mobile Environment Variables
- Web portals (point to your authenticated backend proxy in prod):
  - `VITE_NOD_BRIDGE_URL=https://api.manacommunityhub.com`
  - `VITE_NOD_PUBLIC_URL=https://nod.manacommunityhub.com`
- Mobile apps (point to your authenticated backend proxy in prod):
  - `EXPO_PUBLIC_NOD_BRIDGE_URL=https://api.manacommunityhub.com`
  - `EXPO_PUBLIC_NOD_PUBLIC_URL=https://nod.manacommunityhub.com`

## 5. Safety Non-Negotiables
- Healthcare workflows remain administrative/non-diagnostic and de-identified only.
- Emergency SOS and physical gate/turnstile controls never wait for AI or auto-execute.
- Commercial tenant KYC format checks stay `MANUAL_REVIEW` until verified against source documents.
