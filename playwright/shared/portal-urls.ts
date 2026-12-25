import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Root of the Mana frontend monorepo containing all 10 Vite web portals. */
export const FRONTEND_ROOT =
  process.env.MANA_FRONTEND_ROOT ||
  path.resolve(here, "..", "..", "..", "..", "frontend");

export const PORTAL_PORTS = {
  "community-admin": Number(process.env.E2E_ADMIN_PORT) || 5174,
  vendor: Number(process.env.E2E_VENDOR_PORT) || 5175,
  resident: Number(process.env.E2E_RESIDENT_PORT) || 5176,
  operations: Number(process.env.E2E_OPERATIONS_PORT) || 5177,
  "super-admin": Number(process.env.E2E_SUPER_ADMIN_PORT) || 5178,
  sports: Number(process.env.E2E_SPORTS_PORT) || 5179,
  healthcare: Number(process.env.E2E_HEALTHCARE_PORT) || 5180,
  education: Number(process.env.E2E_EDUCATION_PORT) || 5181,
  "service-provider": Number(process.env.E2E_SERVICE_PROVIDER_PORT) || 5182,
  workforce: Number(process.env.E2E_WORKFORCE_PORT) || 5183,
} as const;

export const PORTAL_URLS: Record<keyof typeof PORTAL_PORTS, string> = {
  "community-admin": `http://localhost:${PORTAL_PORTS["community-admin"]}`,
  vendor: `http://localhost:${PORTAL_PORTS.vendor}`,
  resident: `http://localhost:${PORTAL_PORTS.resident}`,
  operations: `http://localhost:${PORTAL_PORTS.operations}`,
  "super-admin": `http://localhost:${PORTAL_PORTS["super-admin"]}`,
  sports: `http://localhost:${PORTAL_PORTS.sports}`,
  healthcare: `http://localhost:${PORTAL_PORTS.healthcare}`,
  education: `http://localhost:${PORTAL_PORTS.education}`,
  "service-provider": `http://localhost:${PORTAL_PORTS["service-provider"]}`,
  workforce: `http://localhost:${PORTAL_PORTS.workforce}`,
};

export const PORTAL_PACKAGE_FILTER: Record<keyof typeof PORTAL_PORTS, string> = {
  "community-admin": "@manacommunityapp/community-admin",
  vendor: "@manacommunityapp/vendor-portal",
  resident: "@manacommunityapp/resident-app",
  operations: "@manacommunityapp/operations-app",
  "super-admin": "@manacommunityapp/super-admin",
  sports: "@manacommunityapp/sports-portal",
  healthcare: "@manacommunityapp/healthcare-portal",
  education: "@manacommunityapp/education-portal",
  "service-provider": "@manacommunityapp/service-provider-portal",
  workforce: "@manacommunityapp/workforce-portal",
};

export function viteWebServer(portal: keyof typeof PORTAL_PORTS) {
  const port = PORTAL_PORTS[portal];
  const filter = PORTAL_PACKAGE_FILTER[portal];
  return {
    command: `corepack pnpm --dir "${FRONTEND_ROOT}" --filter ${filter} exec vite --port ${port} --strictPort`,
    url: PORTAL_URLS[portal],
    reuseExistingServer: true,
    timeout: 120_000,
  };
}
