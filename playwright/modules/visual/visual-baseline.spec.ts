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

const SNAPSHOT_TARGETS = [
  {
    name: "resident-home",
    url: PORTAL_URLS.resident,
    attach: (page: any) => attachResidentBackend(page, createInitialResidentState()),
  },
  {
    name: "community-admin-home",
    url: PORTAL_URLS["community-admin"],
    attach: (page: any) => attachCommunityAdminBackend(page, createInitialCommunityAdminState()),
  },
  {
    name: "operations-home",
    url: PORTAL_URLS.operations,
    attach: (page: any) => attachOperationsBackend(page, createInitialOperationsState()),
  },
  {
    name: "vendor-home",
    url: PORTAL_URLS.vendor,
    attach: (page: any) => attachVendorBackend(page, createInitialVendorState()),
  },
];

test.describe("Visual Regression Baseline @visual", () => {
  for (const target of SNAPSHOT_TARGETS) {
    test(`${target.name} matches desktop 1440x900 baseline`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await target.attach(page);
      await page.goto(target.url, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expect(page).toHaveScreenshot(`${target.name}-desktop.png`, { fullPage: true });
    });

    test(`${target.name} matches mobile 390x844 baseline`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await target.attach(page);
      await page.goto(target.url, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expect(page).toHaveScreenshot(`${target.name}-mobile.png`, { fullPage: true });
    });
  }
});
