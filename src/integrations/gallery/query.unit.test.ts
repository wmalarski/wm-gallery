import { describe, expect, it } from "vite-plus/test";
import { parseListImagesQuery } from "./query";

describe("list images query", () => {
  it("parses page and limit query parameters", () => {
    expect(parseListImagesQuery(new URLSearchParams())).toEqual({ ok: true, value: {} });
    expect(parseListImagesQuery(new URLSearchParams("page=2&limit=32"))).toEqual({
      ok: true,
      value: { page: 2, limit: 32 },
    });
  });

  it("rejects malformed page numbers and limits", () => {
    expect(parseListImagesQuery(new URLSearchParams("page=0")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("page=1.5")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("page=abc")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("page=")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("limit=0")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("limit=101")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("limit=1.5")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("limit=abc")).ok).toBe(false);
  });
});
