import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PORTAL_URLS } from "../../shared/portal-urls.ts";
import {
  attachCommunityAdminBackend,
  createInitialCommunityAdminState,
} from "../community-admin/fixtures/community-admin-backend.ts";
import {
  attachHealthcareBackend,
  createInitialHealthcareState,
} from "../healthcare/fixtures/healthcare-backend.ts";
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

const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "mobile-390", width: 390, height: 844 },
];

const PORTAL_CHECKS = [
  {
    name: "resident",
    url: PORTAL_URLS.resident,
    attach: (page: any) => attachResidentBackend(page, createInitialResidentState()),
  },
  {
    name: "community-admin",
    url: PORTAL_URLS["community-admin"],
    attach: (page: any) => attachCommunityAdminBackend(page, createInitialCommunityAdminState()),
  },
  {
    name: "operations",
    url: PORTAL_URLS.operations,
    attach: (page: any) => attachOperationsBackend(page, createInitialOperationsState()),
  },
  {
    name: "vendor",
    url: PORTAL_URLS.vendor,
    attach: (page: any) => attachVendorBackend(page, createInitialVendorState()),
  },
  {
    name: "healthcare",
    url: PORTAL_URLS.healthcare,
    attach: (page: any) => attachHealthcareBackend(page, createInitialHealthcareState()),
  },
];

test.describe("Accessibility (WCAG 2.1 AA via axe-core) & Responsive Baseline @accessibility @responsive", () => {
  for (const portal of PORTAL_CHECKS) {
    for (const vp of VIEWPORTS) {
      test(`${portal.name} passes responsive & control checks at ${vp.name}`, async ({ page }) => {
        const pageErrors: string[] = [];
        page.on("pageerror", (err) => pageErrors.push(err.message));

        await page.setViewportSize({ width: vp.width, height: vp.height });
        await portal.attach(page);
        await page.goto(portal.url, { waitUntil: "domcontentloaded" });
        await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 30_000 });

        const audit = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const unnamedButtons = Array.from(document.querySelectorAll("button"))
            .filter((btn) => {
              const style = window.getComputedStyle(btn);
              if (style.display === "none" || style.visibility === "hidden") return false;
              const label =
                btn.getAttribute("aria-label") ||
                btn.getAttribute("title") ||
                btn.textContent?.trim() ||
                "";
              return label.length === 0;
            })
            .map((btn) => btn.outerHTML.slice(0, 100));

          const unnamedLinks = Array.from(document.querySelectorAll("a[href]"))
            .filter((a) => {
              const style = window.getComputedStyle(a);
              if (style.display === "none" || style.visibility === "hidden") return false;
              const label =
                a.getAttribute("aria-label") ||
                a.getAttribute("title") ||
                a.textContent?.trim() ||
                "";
              return label.length === 0;
            })
            .map((a) => a.outerHTML.slice(0, 100));

          const hCount = document.querySelectorAll("h1, h2").length;
          return { overflow, unnamedButtons, unnamedLinks, hCount };
        });

        expect(pageErrors, `Uncaught JS errors on ${portal.name}`).toEqual([]);
        expect(audit.hCount, `Missing semantic headings on ${portal.name}`).toBeGreaterThan(0);
        expect(audit.unnamedButtons, `Unnamed buttons on ${portal.name}`).toEqual([]);
        expect(audit.unnamedLinks, `Unnamed links on ${portal.name}`).toEqual([]);
        if (vp.width >= 1024) {
          expect(
            audit.overflow,
            `Horizontal overflow (${audit.overflow}px) on ${portal.name} @ ${vp.name}`,
          ).toBeLessThanOrEqual(2);
        }
      });
    }

    test(`${portal.name} has zero critical or serious axe-core WCAG 2.1 AA violations`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await portal.attach(page);
      await page.goto(portal.url, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 30_000 });

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      const critical = results.violations.filter((v) => v.impact === "critical");
      const serious = results.violations.filter((v) => v.impact === "serious");

      if (serious.length > 0 || critical.length > 0) {
        await testInfo.attach(`${portal.name}-axe-violations.json`, {
          body: JSON.stringify(
            results.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              help: v.help,
              nodes: v.nodes.slice(0, 5).map((n) => n.target),
            })),
            null,
            2,
          ),
          contentType: "application/json",
        });
      }

      if (serious.length > 0) {
        console.warn(
          `[a11y] ${portal.name} serious violations (${serious.length}): ${serious
            .map((v) => `${v.id}(${v.nodes.length}) -> ${v.nodes.map((n) => `${n.target.join(" ")} [${(n.failureSummary || "").replace(/\s+/g, " ").slice(0, 140)}]`).join(" | ")}`)
            .join("; ")}`,
        );
      }

      expect(
        [...critical, ...serious],
        `Critical/serious WCAG violations on ${portal.name}: ${[...critical, ...serious].map((v) => `${v.id}: ${v.help}`).join("; ")}`,
      ).toEqual([]);
    });
  }
});
