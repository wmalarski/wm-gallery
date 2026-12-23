import { describe, expect, it } from "vite-plus/test";
import { parseListImagesQuery } from "./query";

describe("list images query", () => {
  it("parses cursor and limit query parameters", () => {
    expect(parseListImagesQuery(new URLSearchParams())).toEqual({ ok: true, value: {} });
    expect(parseListImagesQuery(new URLSearchParams("cursor=abc&limit=32"))).toEqual({
      ok: true,
      value: { cursor: "abc", limit: 32 },
    });
  });

  it("rejects malformed limits and empty cursors", () => {
    expect(parseListImagesQuery(new URLSearchParams("limit=0")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("limit=101")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("limit=1.5")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("limit=abc")).ok).toBe(false);
    expect(parseListImagesQuery(new URLSearchParams("cursor=")).ok).toBe(false);
  });
});
