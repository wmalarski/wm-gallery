import { describe, expect, it } from "vite-plus/test";
import ErrorPage from "./error-page.marko";
import {
  badRequest,
  crossOriginRequestResponse,
  errorPageResponse,
  forbiddenResponse,
  guestExpiredResponse,
  jsonCrossOriginRequestResponse,
  jsonErrorResponse,
  jsonForbiddenResponse,
  jsonGuestExpiredResponse,
  jsonUnauthorizedResponse,
  serverNotConfiguredResponse,
  unauthorizedResponse,
} from "./responses";
import type { ErrorPageContext } from "./responses";

function createContext() {
  let active = false;
  let input: Parameters<ErrorPageContext["render"]>[1] | undefined;
  let init: ResponseInit | undefined;
  const ctx: ErrorPageContext = {
    render(_template, nextInput, nextInit) {
      active = true;
      input = nextInput;
      init = nextInit;
      const headers = new Headers(nextInit?.headers);
      headers.set("content-type", "text/html; charset=UTF-8");
      return new Response("<html></html>", {
        status: nextInit?.status ?? 200,
        headers,
      });
    },
  };
  return {
    ctx,
    get active() {
      return active;
    },
    get input() {
      return input;
    },
    get init() {
      return init;
    },
  };
}

describe("auth error responses", () => {
  it("builds JSON bad request responses", async () => {
    const response = badRequest("invalid_lifetime", "Provide a valid lifetime.");
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      error: "invalid_lifetime",
      message: "Provide a valid lifetime.",
    });
  });

  it("builds generic JSON error responses with or without a message", async () => {
    const withoutMessage = jsonErrorResponse(404, "not_found");
    expect(withoutMessage.status).toBe(404);
    expect(withoutMessage.headers.get("cache-control")).toBe("no-store");
    await expect(withoutMessage.json()).resolves.toEqual({ error: "not_found" });

    const withMessage = jsonErrorResponse(422, "invalid_input", "Input was invalid.");
    expect(withMessage.status).toBe(422);
    await expect(withMessage.json()).resolves.toEqual({
      error: "invalid_input",
      message: "Input was invalid.",
    });
  });

  it("builds server-not-configured responses", async () => {
    const response = serverNotConfiguredResponse();
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      error: "server_not_configured",
    });
  });

  it("builds JSON auth error responses", async () => {
    const unauthorized = jsonUnauthorizedResponse();
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.headers.get("cache-control")).toBe("no-store");
    await expect(unauthorized.json()).resolves.toEqual({
      error: "unauthorized",
    });

    const forbidden = jsonForbiddenResponse();
    expect(forbidden.status).toBe(403);
    expect(forbidden.headers.get("cache-control")).toBe("no-store");
    await expect(forbidden.json()).resolves.toEqual({
      error: "forbidden",
    });

    const guestExpired = jsonGuestExpiredResponse();
    expect(guestExpired.status).toBe(401);
    expect(guestExpired.headers.get("cache-control")).toBe("no-store");
    await expect(guestExpired.json()).resolves.toEqual({
      error: "guest_session_expired",
    });
  });

  it("builds cross-origin request rejection responses", async () => {
    const json = jsonCrossOriginRequestResponse();
    expect(json.status).toBe(403);
    expect(json.headers.get("cache-control")).toBe("no-store");
    await expect(json.json()).resolves.toEqual({
      error: "cross_origin_request",
      message: "Cross-origin state-changing requests are not allowed.",
    });

    const page = createContext();
    const pageResponse = crossOriginRequestResponse(page.ctx);
    expect(pageResponse.status).toBe(403);
    expect(pageResponse.headers.get("content-type")).toContain("text/html");
    expect(page.active).toBe(true);
    expect(page.input).toEqual({
      status: 403,
      title: "Request blocked",
      message: "Cross-origin state-changing requests are not allowed.",
    });
  });

  it("renders Marko error pages for browser routes", () => {
    const forbiddenPage = createContext();
    const forbiddenPageResponse = forbiddenResponse(forbiddenPage.ctx);
    expect(forbiddenPageResponse.status).toBe(403);
    expect(forbiddenPageResponse.headers.get("content-type")).toContain("text/html");
    expect(forbiddenPage.active).toBe(true);
    expect(forbiddenPage.input).toEqual({
      status: 403,
      title: "Forbidden",
      message: "You do not have access to this resource.",
    });
    expect(forbiddenPage.init?.headers).toMatchObject({
      "cache-control": "no-store",
    });

    const unauthorized = createContext();
    const unauthorizedResult = unauthorizedResponse(unauthorized.ctx);
    expect(unauthorizedResult.status).toBe(401);
    expect(unauthorized.input).toEqual({
      status: 401,
      title: "Unauthorized",
      message: "Authentication is required to view this page.",
    });

    const guestExpired = createContext();
    const guestExpiredResponseResult = guestExpiredResponse(guestExpired.ctx);
    expect(guestExpiredResponseResult.status).toBe(401);
    expect(guestExpired.input).toEqual({
      status: 401,
      title: "Guest link expired",
      message:
        "This guest link is invalid, expired, or has already been used. Ask the gallery admin for a new link.",
    });
  });

  it("renders arbitrary status error pages through the shared template", () => {
    const gone = createContext();
    const response = errorPageResponse(
      gone.ctx,
      410,
      "Invite link unavailable",
      "This invite link has already been used.",
    );
    expect(response.status).toBe(410);
    expect(gone.active).toBe(true);
    expect(gone.input).toEqual({
      status: 410,
      title: "Invite link unavailable",
      message: "This invite link has already been used.",
    });
    expect(gone.init?.headers).toMatchObject({
      "cache-control": "no-store",
    });
  });

  it("renders the Marko error page template", async () => {
    const rendered = await ErrorPage.render({
      status: 401,
      title: "Unauthorized",
      message: "Authentication is required to view this page.",
    });
    const html = String(rendered);
    expect(html).toContain("401 Unauthorized");
    expect(html).toContain("Authentication is required to view this page.");
  });
});
