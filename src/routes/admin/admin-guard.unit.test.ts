import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const { resolveAccessViewer } = vi.hoisted(() => ({ resolveAccessViewer: vi.fn() }));

vi.mock("@/integrations/auth/access", () => ({ resolveAccessViewer }));

vi.stubGlobal("Run", { ALL: (handler: unknown) => handler });

const { default: adminMiddleware } = await import("./+middleware");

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

type AdminMiddleware = (
  ctx: GuardContext,
  next: (data?: unknown) => Promise<Response>,
) => Promise<Response>;

const guard = adminMiddleware as unknown as AdminMiddleware;
const ADMIN_ROOT = fileURLToPath(new URL(".", import.meta.url));

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

function routePathForFile(file: string): string {
  const directory = file.slice(0, file.lastIndexOf(sep));
  const segments = relative(ADMIN_ROOT, directory)
    .split(sep)
    .filter(Boolean)
    .flatMap((segment) => {
      if (segment.startsWith("_")) {
        return [];
      }
      if (segment.startsWith("$$")) {
        return ["sample.jpg"];
      }
      if (segment.startsWith("$")) {
        return ["sample"];
      }
      return [segment];
    });
  return segments.length > 0 ? `/admin/${segments.join("/")}` : "/admin";
}

const adminFiles = listFiles(ADMIN_ROOT);
const routeFiles = adminFiles.filter(
  (file) => file.endsWith(`${sep}+page.marko`) || file.endsWith(`${sep}+handler.ts`),
);
const routePaths = [...new Set(routeFiles.map(routePathForFile))].toSorted();
const handlerFiles = adminFiles.filter((file) => file.endsWith(`${sep}+handler.ts`));
const isApiPath = (pathname: string) =>
  pathname === "/admin/api" || pathname.startsWith("/admin/api/");
const apiPaths = routePaths.filter(isApiPath);
const pagePaths = routePaths.filter((pathname) => !isApiPath(pathname));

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

describe("admin guard", () => {
  beforeEach(() => {
    resolveAccessViewer.mockReset();
  });

  it("enumerates every admin route and centralizes protection in the admin middleware", () => {
    expect(routePaths.length).toBeGreaterThan(0);
    expect(apiPaths.length).toBeGreaterThan(0);
    expect(pagePaths.length).toBeGreaterThan(0);
    expect(adminFiles).toContain(join(ADMIN_ROOT, "+middleware.ts"));

    const nestedMiddleware = adminFiles.filter(
      (file) =>
        file.endsWith(`${sep}+middleware.ts`) && file !== join(ADMIN_ROOT, "+middleware.ts"),
    );
    for (const file of nestedMiddleware) {
      expect(readFileSync(file, "utf8")).not.toContain("resolveAccessViewer");
    }
  });

  it("re-checks the admin role inside every admin handler", () => {
    expect(handlerFiles.length).toBeGreaterThan(0);
    for (const file of handlerFiles) {
      const source = readFileSync(file, "utf8");
      expect(source).toContain("isAdminViewer(viewer)");
    }
  });

  describe.each(apiPaths)("API route %s", (pathname) => {
    it("returns JSON 401 without a viewer", async () => {
      resolveAccessViewer.mockResolvedValue(null);
      const next = vi.fn();
      const { ctx } = createContext(pathname);

      const response = await guard(ctx, next);

      expect(response.status).toBe(401);
      expect(response.headers.get("content-type")).toContain("application/json");
      await expect(response.json()).resolves.toEqual({ error: "unauthorized" });
      expect(next).not.toHaveBeenCalled();
    });

    it("returns JSON 403 for a non-admin viewer", async () => {
      resolveAccessViewer.mockResolvedValue({ role: "guest", jti: "guest-session" });
      const next = vi.fn();
      const { ctx } = createContext(pathname);

      const response = await guard(ctx, next);

      expect(response.status).toBe(403);
      expect(response.headers.get("content-type")).toContain("application/json");
      await expect(response.json()).resolves.toEqual({ error: "forbidden" });
      expect(next).not.toHaveBeenCalled();
    });

    it("passes the admin viewer to the next handler", async () => {
      const viewer = { role: "admin", email: "admin@example.com" };
      resolveAccessViewer.mockResolvedValue(viewer);
      const next = vi.fn(async () => new Response("ok", { status: 200 }));
      const { ctx } = createContext(pathname);

      const response = await guard(ctx, next);

      expect(response.status).toBe(200);
      expect(next).toHaveBeenCalledWith({ viewer });
    });
  });

  describe.each(pagePaths)("page route %s", (pathname) => {
    it("renders the HTML 401 page without a viewer", async () => {
      resolveAccessViewer.mockResolvedValue(null);
      const next = vi.fn();
      const page = createContext(pathname);

      const response = await guard(page.ctx, next);

      expect(response.status).toBe(401);
      expect(response.headers.get("content-type")).toContain("text/html");
      expect(page.renderInput?.status).toBe(401);
      expect(page.renderInput?.title).toBe("Unauthorized");
      expect(page.renderInit?.headers).toMatchObject({ "cache-control": "no-store" });
      expect(next).not.toHaveBeenCalled();
    });

    it("renders the HTML 403 page for a non-admin viewer", async () => {
      resolveAccessViewer.mockResolvedValue({ role: "guest", jti: "guest-session" });
      const next = vi.fn();
      const page = createContext(pathname);

      const response = await guard(page.ctx, next);

      expect(response.status).toBe(403);
      expect(response.headers.get("content-type")).toContain("text/html");
      expect(page.renderInput?.status).toBe(403);
      expect(page.renderInput?.title).toBe("Forbidden");
      expect(page.renderInit?.headers).toMatchObject({ "cache-control": "no-store" });
      expect(next).not.toHaveBeenCalled();
    });

    it("passes the admin viewer to the next handler", async () => {
      const viewer = { role: "admin", email: "admin@example.com" };
      resolveAccessViewer.mockResolvedValue(viewer);
      const next = vi.fn(async () => new Response("ok", { status: 200 }));
      const { ctx } = createContext(pathname);

      const response = await guard(ctx, next);

      expect(response.status).toBe(200);
      expect(next).toHaveBeenCalledWith({ viewer });
    });
  });
});
