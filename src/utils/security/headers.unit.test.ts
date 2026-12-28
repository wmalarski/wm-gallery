import { describe, expect, it } from "vite-plus/test";
import { applySecurityHeaders, buildContentSecurityPolicy, createCspNonce } from "./headers";

const URL_SAFE_PATTERN = /^[A-Za-z0-9_-]+$/;

const BASE_OPTIONS = {
  pathname: "/",
  nonce: "test-nonce",
  environment: "production",
};

describe("security headers", () => {
  it("builds a strict production CSP with a per-response script nonce", () => {
    const policy = buildContentSecurityPolicy(BASE_OPTIONS);
    const directives = new Map(
      policy.split("; ").map((directive) => {
        const [name, ...sources] = directive.split(" ");
        return [name, sources.join(" ")];
      }),
    );

    expect(directives.get("default-src")).toBe("'self'");
    expect(directives.get("script-src")).toBe("'self' 'nonce-test-nonce'");
    expect(directives.get("script-src")).not.toContain("unsafe-inline");
    expect(directives.get("script-src-attr")).toBe("'none'");
    expect(directives.get("frame-ancestors")).toBe("'none'");
    expect(directives.get("object-src")).toBe("'none'");
    expect(directives.get("base-uri")).toBe("'self'");
    expect(directives.get("form-action")).toBe("'self'");
  });

  it("allows Cloudflare Access login redirects after form submissions", () => {
    const policy = buildContentSecurityPolicy({
      ...BASE_OPTIONS,
      accessTeamDomain: "example.cloudflareaccess.com",
    });

    expect(policy).toContain("form-action 'self' https://example.cloudflareaccess.com");
  });

  it("keeps Vite development scripts and HMR working in development", () => {
    const policy = buildContentSecurityPolicy({
      ...BASE_OPTIONS,
      environment: "development",
    });

    expect(policy).toContain("script-src 'self' 'unsafe-inline'");
    expect(policy).toContain("connect-src 'self' ws: wss:");
    expect(policy).toContain("frame-ancestors 'none'");
  });

  it("generates URL-safe, distinct nonces", () => {
    const first = createCspNonce();
    const second = createCspNonce();

    expect(first).toMatch(URL_SAFE_PATTERN);
    expect(first.length).toBeGreaterThanOrEqual(20);
    expect(second).not.toBe(first);
  });

  it("applies baseline headers to every response", () => {
    const response = applySecurityHeaders(
      new Response("<html></html>", {
        headers: { "content-type": "text/html; charset=UTF-8" },
      }),
      BASE_OPTIONS,
    );

    expect(response.headers.get("content-security-policy")).toContain(
      "script-src 'self' 'nonce-test-nonce'",
    );
    expect(response.headers.get("strict-transport-security")).toBe(
      "max-age=31536000; includeSubDomains",
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin");
    expect(response.headers.get("permissions-policy")).toContain("camera=()");
    expect(response.headers.get("permissions-policy")).toContain("geolocation=()");
    expect(response.headers.get("permissions-policy")).toContain("microphone=()");
    expect(response.headers.get("permissions-policy")).toContain("fullscreen=(self)");
  });

  it("sets private no-store caching on authenticated HTML and admin pages", () => {
    for (const pathname of ["/", "/admin", "/admin/images/key", "/admin/invites"]) {
      const response = applySecurityHeaders(
        new Response("<html></html>", {
          headers: { "content-type": "text/html; charset=UTF-8" },
        }),
        { ...BASE_OPTIONS, pathname },
      );
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
  });

  it("forces no-store caching on the invite success and error paths", () => {
    for (const pathname of ["/invite/some-token", "/invite"]) {
      const response = applySecurityHeaders(
        new Response("<html></html>", {
          headers: {
            "content-type": "text/html; charset=UTF-8",
            "cache-control": "public, max-age=3600",
          },
        }),
        { ...BASE_OPTIONS, pathname },
      );
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("referrer-policy")).toBe("strict-origin");
    }
  });

  it("preserves explicit media cache policies while still adding security headers", () => {
    const response = applySecurityHeaders(
      new Response("image-bytes", {
        headers: {
          "content-type": "image/jpeg",
          "cache-control": "private, max-age=3600, immutable",
        },
      }),
      { ...BASE_OPTIONS, pathname: "/admin/api/media/public/key.jpg" },
    );

    expect(response.headers.get("cache-control")).toBe("private, max-age=3600, immutable");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  it("applies security headers to middleware error responses", () => {
    const response = applySecurityHeaders(
      new Response("<html>Unauthorized</html>", {
        status: 401,
        headers: {
          "content-type": "text/html; charset=UTF-8",
          "cache-control": "no-store",
        },
      }),
      { ...BASE_OPTIONS, pathname: "/admin" },
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("copies headers when the original response has immutable headers", () => {
    const original = Response.redirect("https://gallery.example.com/", 303);
    const response = applySecurityHeaders(original, BASE_OPTIONS);

    expect(response).not.toBe(original);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://gallery.example.com/");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
