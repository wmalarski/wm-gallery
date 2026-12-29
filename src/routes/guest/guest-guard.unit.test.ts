import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { resolveAuthUser } = vi.hoisted(() => ({ resolveAuthUser: vi.fn() }));

vi.mock("@/integrations/auth/resolve", () => ({ resolveAuthUser }));

vi.stubGlobal("Run", { ALL: (handler: unknown) => handler });

const { default: guestMiddleware } = await import("./+middleware");

interface GuardContext {
  url: URL;
  request: Request;
  platform: { env: Record<string, string> };
  render(
    template: unknown,
    input: { status: number; title: string; message: string },
    init?: ResponseInit,
  ): Response;
}

type Guard = (ctx: GuardContext, next: (data?: unknown) => Promise<Response>) => Promise<Response>;

const guard = guestMiddleware as unknown as Guard;

function createContext(pathname: string) {
  let renderInput: { status: number; title: string; message: string } | undefined;
  let renderInit: ResponseInit | undefined;
  const ctx: GuardContext = {
    url: new URL(`https://gallery.example.com${pathname}`),
    request: new Request(`https://gallery.example.com${pathname}`),
    platform: { env: {} },
    render(_template, input, init) {
      renderInput = input;
      renderInit = init;
      const headers = new Headers(init?.headers);
      headers.set("content-type", "text/html; charset=UTF-8");
      return new Response("<html></html>", {
        status: init?.status ?? 200,
        headers,
      });
    },
  };
  return {
    ctx,
    get renderInput() {
      return renderInput;
    },
    get renderInit() {
      return renderInit;
    },
  };
}

describe("guest gallery guard", () => {
  beforeEach(() => {
    resolveAuthUser.mockReset();
  });

  it("renders the guest error page for an anonymous page visit", async () => {
    resolveAuthUser.mockResolvedValue({ role: "anon" });
    const next = vi.fn();
    const page = createContext("/guest");

    const response = await guard(page.ctx, next);

    expect(response.status).toBe(401);
    expect(page.renderInput?.status).toBe(401);
    expect(page.renderInit?.headers).toMatchObject({ "cache-control": "no-store" });
    expect(next).not.toHaveBeenCalled();
  });

  it("returns JSON for an anonymous API request", async () => {
    resolveAuthUser.mockResolvedValue({ role: "anon" });
    const next = vi.fn();
    const { ctx } = createContext("/guest/api/images");

    const response = await guard(ctx, next);

    expect(response.status).toBe(401);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toEqual({ error: "guest_session_expired" });
    expect(next).not.toHaveBeenCalled();
  });

  it("passes guest and admin viewers through", async () => {
    for (const viewer of [
      { role: "guest", jti: "guest-session" },
      { role: "admin", email: "admin@example.com" },
    ]) {
      resolveAuthUser.mockResolvedValue(viewer);
      const next = vi.fn(async () => new Response("ok", { status: 200 }));
      const { ctx } = createContext("/guest");

      const response = await guard(ctx, next);

      expect(response.status).toBe(200);
      expect(next).toHaveBeenCalledWith({ viewer });
    }
  });
});
