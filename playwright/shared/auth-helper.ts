import type { Page, Route } from "@playwright/test";

export interface MockUserProfile {
  userId: number;
  email: string;
  fullName: string;
  role: string;
  roles: string[];
  communityId?: number | null;
  communityName?: string | null;
  vendorId?: number | null;
  permissions: string[];
  enabledModules: string[];
  status?: string;
}

export type MockRouteHandler = (ctx: {
  route: Route;
  path: string;
  url: URL;
  method: string;
  body: any;
}) => Promise<void | unknown> | void | unknown;

/**
 * Installs stateful `/api/*` interception for isolated Chromium tests while
 * letting requests pass through untouched when `E2E_USE_LIVE=1` is set.
 */
export async function attachPortalApiMock(
  page: Page,
  user: MockUserProfile,
  handleModuleRoute: MockRouteHandler,
): Promise<void> {
  if (process.env.E2E_USE_LIVE === "1") return;

  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api/, "");
    const method = req.method();
    const raw = req.postData();
    let body: any = {};
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        body = {};
      }
    }

    if (path === "/users/me" || path === "/v1/auth/me") {
      return route.fulfill({ status: 200, json: { status: "ACTIVE", ...user } });
    }
    if (path === "/auth/logout") {
      return route.fulfill({ status: 200, json: { ok: true } });
    }

    let handled = false;
    const trackedRoute = {
      request: () => route.request(),
      fulfill: (options: Parameters<Route["fulfill"]>[0]) => {
        handled = true;
        return route.fulfill(options);
      },
      continue: (options?: Parameters<Route["continue"]>[0]) => {
        handled = true;
        return route.continue(options);
      },
      abort: (errorCode?: Parameters<Route["abort"]>[0]) => {
        handled = true;
        return route.abort(errorCode);
      },
      fallback: (options?: Parameters<Route["fallback"]>[0]) => {
        handled = true;
        return route.fallback(options);
      },
    } as Route;

    await handleModuleRoute({ route: trackedRoute, path, url, method, body });
    if (handled) return;

    return route.fulfill({
      status: 200,
      json: method === "GET" ? [] : { ok: true },
    });
  });
}
