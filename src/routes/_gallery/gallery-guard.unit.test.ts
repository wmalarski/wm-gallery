import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { resolveAuthUser } = vi.hoisted(() => ({ resolveAuthUser: vi.fn() }));

vi.mock("@/integrations/auth/resolve", () => ({ resolveAuthUser }));

vi.stubGlobal("Run", { ALL: (handler: unknown) => handler });

const { default: galleryMiddleware } = await import("./+middleware");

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

const guard = galleryMiddleware as unknown as Guard;

function createContext() {
  let renderInput: { status: number; title: string; message: string } | undefined;
  let renderInit: ResponseInit | undefined;
  const ctx: GuardContext = {
    url: new URL("https://gallery.example.com/"),
    request: new Request("https://gallery.example.com/"),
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

describe("/ gallery guard", () => {
  beforeEach(() => {
    resolveAuthUser.mockReset();
  });

  it("renders the 401 error page for an anonymous visitor", async () => {
    resolveAuthUser.mockResolvedValue({ role: "anon" });
    const next = vi.fn();
    const page = createContext();

    const response = await guard(page.ctx, next);

    expect(response.status).toBe(401);
    expect(page.renderInput?.status).toBe(401);
    expect(page.renderInput?.title).toBe("Unauthorized");
    expect(page.renderInit?.headers).toMatchObject({ "cache-control": "no-store" });
    expect(next).not.toHaveBeenCalled();
  });

  it("renders the 403 error page for a guest", async () => {
    resolveAuthUser.mockResolvedValue({ role: "guest", jti: "guest-session" });
    const next = vi.fn();
    const page = createContext();

    const response = await guard(page.ctx, next);

    expect(response.status).toBe(403);
    expect(page.renderInput?.status).toBe(403);
    expect(page.renderInput?.title).toBe("Forbidden");
    expect(page.renderInit?.headers).toMatchObject({ "cache-control": "no-store" });
    expect(next).not.toHaveBeenCalled();
  });

  it("passes the admin viewer through", async () => {
    const viewer = { role: "admin", email: "admin@example.com" };
    resolveAuthUser.mockResolvedValue(viewer);
    const next = vi.fn(async () => new Response("ok", { status: 200 }));
    const { ctx } = createContext();

    const response = await guard(ctx, next);

    expect(response.status).toBe(200);
    expect(next).toHaveBeenCalledWith({ viewer });
  });
});
