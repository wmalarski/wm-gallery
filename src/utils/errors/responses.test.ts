import { describe, expect, it } from "vite-plus/test";
import AuthErrorPage from "./error-page.marko";
import {
  forbiddenResponse,
  guestExpiredResponse,
  unauthorizedResponse,
  type AuthResponseContext,
} from "./responses";

function createContext(pathname: string) {
  let active = false;
  let input: Parameters<AuthResponseContext["render"]>[1] | undefined;
  let init: ResponseInit | undefined;
  const ctx: AuthResponseContext = {
    url: new URL(`https://gallery.example.com${pathname}`),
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
  it("builds JSON error responses for API paths", async () => {
    const unauthorizedApi = createContext("/admin/api/images");
    const unauthorizedApiResponse = unauthorizedResponse(unauthorizedApi.ctx);
    expect(unauthorizedApiResponse.status).toBe(401);
    expect(unauthorizedApiResponse.headers.get("cache-control")).toBe("no-store");
    expect(unauthorizedApi.active).toBe(false);
    await expect(unauthorizedApiResponse.json()).resolves.toEqual({
      error: "unauthorized",
    });

    const guestExpiredApi = createContext("/guest/api/images");
    const guestExpiredApiResponse = guestExpiredResponse(guestExpiredApi.ctx);
    expect(guestExpiredApi.active).toBe(false);
    await expect(guestExpiredApiResponse.json()).resolves.toEqual({
      error: "guest_session_expired",
    });
  });

  it("renders Marko error pages for HTML paths", () => {
    const forbiddenPage = createContext("/admin");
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

    const guestExpired = createContext("/guest");
    const guestExpiredResponseResult = guestExpiredResponse(guestExpired.ctx);
    expect(guestExpiredResponseResult.status).toBe(401);
    expect(guestExpired.input).toEqual({
      status: 401,
      title: "Guest link expired",
      message:
        "This guest link is invalid, expired, or has already been used. Ask the gallery admin for a new link.",
    });
  });

  it("renders the Marko error page template", async () => {
    const rendered = await AuthErrorPage.render({
      status: 401,
      title: "Unauthorized",
      message: "Authentication is required to view this page.",
    });
    const html = String(rendered);
    expect(html).toContain("401 Unauthorized");
    expect(html).toContain("Authentication is required to view this page.");
  });
});
