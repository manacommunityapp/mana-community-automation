import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachCommunityAdminBackend,
  createInitialCommunityAdminState,
} from "../community-admin/fixtures/community-admin-backend.ts";
import {
  attachOperationsBackend,
  createInitialOperationsState,
} from "../operations-gate/fixtures/operations-backend.ts";
import {
  attachResidentBackend,
  createInitialResidentState,
} from "../resident-hub/fixtures/resident-backend.ts";
import {
  attachVendorBackend,
  createInitialVendorState,
} from "../vendor-commerce/fixtures/vendor-backend.ts";

const PORTALS = [
  {
    name: "resident",
    url: PORTAL_URLS.resident,
    heading: /Welcome, Aarav Sharma/,
    attach: (page: any) => attachResidentBackend(page, createInitialResidentState()),
  },
  {
    name: "community-admin",
    url: PORTAL_URLS["community-admin"],
    heading: /Admin|Dashboard|Community/i,
    attach: (page: any) => attachCommunityAdminBackend(page, createInitialCommunityAdminState()),
  },
  {
    name: "operations",
    url: PORTAL_URLS.operations,
    heading: /Operations|Gate|Security|Visitor/i,
    attach: (page: any) => attachOperationsBackend(page, createInitialOperationsState()),
  },
  {
    name: "vendor",
    url: PORTAL_URLS.vendor,
    heading: /Mana Vendor Portal/,
    attach: (page: any) => attachVendorBackend(page, createInitialVendorState()),
  },
];

test.describe("Cross-Browser Smoke Matrix (Chromium / Firefox / WebKit) @smoke @responsive", () => {
  for (const portal of PORTALS) {
    test(`${portal.name} loads and renders primary heading with zero uncaught errors`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await portal.attach(page);
      await page.goto(portal.url);
      await expect(page.getByRole("heading", { name: portal.heading }).first()).toBeVisible();
      expect(pageErrors).toEqual([]);
    });
  }
});
