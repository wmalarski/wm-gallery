import { describe, expect, it } from "vite-plus/test";
import { checkCrossOriginRequest, isUnsafeHttpMethod } from "./index";

const URL_UNDER_TEST = "https://gallery.example.com/admin/api/invites";

function request(method: string, headers: HeadersInit = {}, url = URL_UNDER_TEST): Request {
  return new Request(url, { method, headers });
}

describe("cross-origin request protection", () => {
  it("classifies safe and state-changing HTTP methods", () => {
    for (const method of ["GET", "HEAD", "OPTIONS", "TRACE", "get"]) {
      expect(isUnsafeHttpMethod(method)).toBe(false);
    }
    for (const method of ["POST", "PUT", "PATCH", "DELETE", "post"]) {
      expect(isUnsafeHttpMethod(method)).toBe(true);
    }
  });

  it("allows safe requests regardless of browser metadata", () => {
    expect(
      checkCrossOriginRequest(
        request("GET", {
          origin: "https://evil.example",
          "sec-fetch-site": "cross-site",
        }),
      ),
    ).toEqual({ ok: true });
  });

  it("allows same-origin state-changing requests", () => {
    expect(
      checkCrossOriginRequest(
        request("POST", {
          origin: "https://gallery.example.com",
          "sec-fetch-site": "same-origin",
        }),
      ),
    ).toEqual({ ok: true });
    expect(
      checkCrossOriginRequest(
        request("PATCH", {
          origin: "https://gallery.example.com/",
        }),
      ),
    ).toEqual({ ok: true });
    expect(
      checkCrossOriginRequest(
        request("DELETE", {
          "sec-fetch-site": "same-origin",
        }),
      ),
    ).toEqual({ ok: true });
  });

  it("rejects cross-site and same-site Fetch Metadata on unsafe requests", () => {
    expect(
      checkCrossOriginRequest(
        request("POST", {
          "sec-fetch-site": "cross-site",
          origin: "https://gallery.example.com",
        }),
      ),
    ).toEqual({ ok: false, reason: "sec_fetch_site" });
    expect(
      checkCrossOriginRequest(
        request("POST", {
          "sec-fetch-site": "same-site",
        }),
      ),
    ).toEqual({ ok: false, reason: "sec_fetch_site" });
    expect(
      checkCrossOriginRequest(
        request("POST", {
          "sec-fetch-site": "none",
        }),
      ),
    ).toEqual({ ok: false, reason: "sec_fetch_site" });
  });

  it("rejects missing, null, malformed, or mismatched Origin headers", () => {
    expect(
      checkCrossOriginRequest(
        request("POST", {
          origin: "https://evil.example",
        }),
      ),
    ).toEqual({ ok: false, reason: "origin_mismatch" });
    expect(
      checkCrossOriginRequest(
        request("POST", {
          origin: "https://gallery.example.com.evil.example",
        }),
      ),
    ).toEqual({ ok: false, reason: "origin_mismatch" });
    expect(
      checkCrossOriginRequest(
        request("POST", {
          origin: "null",
        }),
      ),
    ).toEqual({ ok: false, reason: "invalid_origin" });
    expect(
      checkCrossOriginRequest(
        request("POST", {
          origin: "not a url",
        }),
      ),
    ).toEqual({ ok: false, reason: "invalid_origin" });
    expect(
      checkCrossOriginRequest(
        request("POST", {
          origin: "https://gallery.example.com, https://evil.example",
        }),
      ),
    ).toEqual({ ok: false, reason: "invalid_origin" });
  });

  it("falls back to Referer when Origin is absent", () => {
    expect(
      checkCrossOriginRequest(
        request("PATCH", {
          referer: "https://gallery.example.com/admin",
        }),
      ),
    ).toEqual({ ok: true });
    expect(
      checkCrossOriginRequest(
        request("PATCH", {
          referer: "https://evil.example/attack",
        }),
      ),
    ).toEqual({ ok: false, reason: "referer_mismatch" });
    expect(
      checkCrossOriginRequest(
        request("PATCH", {
          referer: "null",
        }),
      ),
    ).toEqual({ ok: false, reason: "invalid_referer" });
  });

  it("prefers Origin over Referer and rejects conflicting values", () => {
    expect(
      checkCrossOriginRequest(
        request("DELETE", {
          origin: "https://gallery.example.com",
          referer: "https://evil.example/attack",
        }),
      ),
    ).toEqual({ ok: true });
    expect(
      checkCrossOriginRequest(
        request("DELETE", {
          origin: "https://evil.example",
          referer: "https://gallery.example.com/admin",
        }),
      ),
    ).toEqual({ ok: false, reason: "origin_mismatch" });
  });

  it("allows non-browser clients without browser metadata", () => {
    expect(checkCrossOriginRequest(request("POST"))).toEqual({ ok: true });
    expect(checkCrossOriginRequest(request("DELETE", { referer: "not a url" }))).toEqual({
      ok: false,
      reason: "invalid_referer",
    });
  });

  it("supports an explicit public request URL", () => {
    expect(
      checkCrossOriginRequest(
        request("POST", { origin: "https://gallery.example.com" }, "http://internal:8787/api"),
        { url: new URL(URL_UNDER_TEST) },
      ),
    ).toEqual({ ok: true });
    expect(checkCrossOriginRequest(request("POST"), { url: "not a url" })).toEqual({
      ok: false,
      reason: "invalid_request_url",
    });
  });
});
