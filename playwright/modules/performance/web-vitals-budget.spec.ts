import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import { attachCommunityAdminBackend, createInitialCommunityAdminState } from "../community-admin/fixtures/community-admin-backend.ts";
import { attachResidentBackend, createInitialResidentState } from "../resident-hub/fixtures/resident-backend.ts";

test.describe("Browser Performance & Core Vitals Budgets", () => {
  for (const [label, url, setup] of [
    [
      "community-admin",
      PORTAL_URLS["community-admin"],
      async (page: any) => attachCommunityAdminBackend(page, createInitialCommunityAdminState()),
    ],
    [
      "resident-app",
      PORTAL_URLS.resident,
      async (page: any) => attachResidentBackend(page, createInitialResidentState()),
    ],
  ] as const) {
    test(`${label} meets load timing, CLS, and zero-pageerror budget`, async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await setup(page);
      await page.addInitScript(() => {
        (window as unknown as { __cls?: number }).__cls = 0;
        try {
          const obs = new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
              if (!entry.hadRecentInput && typeof entry.value === "number") {
                (window as unknown as { __cls: number }).__cls += entry.value;
              }
            }
          });
          obs.observe({ type: "layout-shift", buffered: true });
        } catch {
          // Layout shift observer unsupported
        }
      });

      await page.goto(url, { waitUntil: "load" });
      await page.waitForTimeout(400);

      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        const fcpEntry = performance.getEntriesByName("first-contentful-paint")[0];
        return {
          domContentLoadedMs: nav ? nav.domContentLoadedEventEnd - nav.startTime : 0,
          loadEventMs: nav ? nav.loadEventEnd - nav.startTime : 0,
          fcpMs: fcpEntry ? fcpEntry.startTime : 0,
          cls: (window as unknown as { __cls?: number }).__cls ?? 0,
        };
      });

      expect(pageErrors).toEqual([]);
      expect(metrics.domContentLoadedMs).toBeLessThan(5000);
      expect(metrics.loadEventMs).toBeLessThan(8000);
      if (metrics.fcpMs > 0) expect(metrics.fcpMs).toBeLessThan(5000);
      expect(metrics.cls).toBeLessThanOrEqual(0.1);
    });
  }
});
