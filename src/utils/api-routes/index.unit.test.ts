import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { apiFetch } from "./index";

describe("apiFetch", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends credentials for same-origin API requests", async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/admin/api/invites", {
      method: "POST",
      json: { lifetimeSeconds: 3600 },
    });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/admin/api/invites");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      body: JSON.stringify({ lifetimeSeconds: 3600 }),
    });
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(new Headers(init?.headers).get("accept")).toBe("application/json");
  });

  it("builds dynamic paths and search params without a global Run object", async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.resolve(new Response(null, { status: 204 })),
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/admin/api/images/$id", {
      method: "DELETE",
      params: { id: "image key.webp" },
      search: { collection: "admin" },
    });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/admin/api/images/image%20key.webp?collection=admin");
    expect(init).toMatchObject({ method: "DELETE", credentials: "same-origin" });
  });
});
