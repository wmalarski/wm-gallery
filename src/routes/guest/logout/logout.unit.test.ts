import { describe, expect, it, vi } from "vite-plus/test";
import { GUEST_COOKIE_NAME } from "@/integrations/auth/guest";

vi.stubGlobal("Run", {
  POST: (optionsOrHandler: unknown, handler?: unknown) => handler ?? optionsOrHandler,
  href: (path: string) => path,
});

const { POST } = await import("./+handler");

interface HandlerContext {
  data?: { viewer?: { role: string; email?: string; jti?: string } };
  url: URL;
  request: Request;
  platform: { env: Record<string, string> };
  render(
    template: unknown,
    input: { status: number; title: string; message: string },
    init?: ResponseInit,
  ): Response;
}

type Handler = (ctx: HandlerContext) => Promise<Response>;

const logout = POST as unknown as Handler;

function createContext(role?: "admin" | "guest") {
  let renderInput: { status: number; title: string; message: string } | undefined;
  const ctx: HandlerContext = {
    data: role ? { viewer: { role } } : {},
    url: new URL("https://gallery.example.com/guest/logout"),
    request: new Request("https://gallery.example.com/guest/logout", { method: "POST" }),
    platform: { env: {} },
    render(_template, input, init) {
      renderInput = input;
      return new Response("<html></html>", {
        status: init?.status ?? 200,
        headers: init?.headers,
      });
    },
  };
  return {
    ctx,
    get renderInput() {
      return renderInput;
    },
  };
}

describe("guest logout handler", () => {
  it("clears the guest cookie and redirects to the guest gallery", async () => {
    const page = createContext("guest");

    const response = await logout(page.ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://gallery.example.com/guest");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain(`${GUEST_COOKIE_NAME}=;`);
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
  });

  it("allows admin preview viewers to log out", async () => {
    const page = createContext("admin");

    const response = await logout(page.ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("set-cookie")).toContain(`${GUEST_COOKIE_NAME}=;`);
  });

  it("rejects anonymous requests with the guest-expired page", async () => {
    const page = createContext();

    const response = await logout(page.ctx);

    expect(response.status).toBe(401);
    expect(page.renderInput?.title).toBe("Guest link expired");
  });
});
