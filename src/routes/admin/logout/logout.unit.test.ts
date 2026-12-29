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

function createContext(options: {
  viewer?: { role: string; email?: string; jti?: string };
  accessJwt?: boolean;
  teamDomain?: string;
}) {
  let renderInput: { status: number; title: string; message: string } | undefined;
  const headers = new Headers();
  if (options.accessJwt) {
    headers.set("Cf-Access-Jwt-Assertion", "valid-token");
  }
  const ctx: HandlerContext = {
    data: options.viewer ? { viewer: options.viewer } : {},
    url: new URL("https://gallery.example.com/admin/logout"),
    request: new Request("https://gallery.example.com/admin/logout", {
      method: "POST",
      headers,
    }),
    platform: {
      env: {
        ACCESS_TEAM_DOMAIN: options.teamDomain ?? "team.cloudflareaccess.com",
      },
    },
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

const ADMIN = { role: "admin", email: "admin@example.com" };

describe("admin logout handler", () => {
  it("clears the guest cookie and redirects to the Access team logout", async () => {
    const page = createContext({ viewer: ADMIN, accessJwt: true });

    const response = await logout(page.ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "https://team.cloudflareaccess.com/cdn-cgi/access/logout",
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain(`${GUEST_COOKIE_NAME}=;`);
    expect(setCookie).toContain("Max-Age=0");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
  });

  it("falls back to the application Access logout path for an invalid team domain", async () => {
    const page = createContext({
      viewer: ADMIN,
      accessJwt: true,
      teamDomain: "http://insecure.example.com",
    });

    const response = await logout(page.ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(
      "https://gallery.example.com/cdn-cgi/access/logout",
    );
  });

  it("redirects dev preview admins without an Access session back to /", async () => {
    const page = createContext({ viewer: ADMIN });

    const response = await logout(page.ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://gallery.example.com/");
    expect(response.headers.get("set-cookie")).toContain(`${GUEST_COOKIE_NAME}=;`);
  });

  it("rejects requests without a viewer", async () => {
    const page = createContext({});

    const response = await logout(page.ctx);

    expect(response.status).toBe(401);
    expect(page.renderInput?.status).toBe(401);
  });

  it("rejects guest viewers", async () => {
    const page = createContext({ viewer: { role: "guest", jti: "guest-session" } });

    const response = await logout(page.ctx);

    expect(response.status).toBe(403);
    expect(page.renderInput?.status).toBe(403);
  });
});
