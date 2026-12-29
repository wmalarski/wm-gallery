import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { AuthEnv } from "./types";

const { resolveAccessViewer, resolveGuestViewer } = vi.hoisted(() => ({
  resolveAccessViewer: vi.fn(),
  resolveGuestViewer: vi.fn(),
}));

vi.mock("./access", () => ({ resolveAccessViewer }));
vi.mock("./guest", () => ({ resolveGuestViewer }));

const { resolveAuthUser } = await import("./resolve");

const ENV: AuthEnv = {
  ADMIN_EMAIL: "admin@example.com",
  ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
  ACCESS_AUD: "aud-tag",
  INVITE_SECRET: "invite-secret",
  SESSION_SECRET: "session-secret",
};

describe("resolveAuthUser", () => {
  beforeEach(() => {
    resolveAccessViewer.mockReset();
    resolveGuestViewer.mockReset();
  });

  it("returns the admin identity from Access before checking guest cookies", async () => {
    const request = new Request("https://gallery.example.com/");
    const admin = { role: "admin", email: "admin@example.com" };
    resolveAccessViewer.mockResolvedValue(admin);

    await expect(resolveAuthUser(request, ENV, { now: 123, fetchImpl: fetch })).resolves.toBe(
      admin,
    );
    expect(resolveAccessViewer).toHaveBeenCalledWith(request, ENV, {
      now: 123,
      fetchImpl: fetch,
    });
    expect(resolveGuestViewer).not.toHaveBeenCalled();
  });

  it("falls back to a guest identity when no admin identity is present", async () => {
    const request = new Request("https://gallery.example.com/guest");
    const guest = { role: "guest", jti: "guest-session-123" };
    resolveAccessViewer.mockResolvedValue(null);
    resolveGuestViewer.mockResolvedValue(guest);

    await expect(resolveAuthUser(request, ENV, { now: 456 })).resolves.toBe(guest);
    expect(resolveGuestViewer).toHaveBeenCalledWith(request, ENV, { now: 456 });
  });

  it("returns anon when neither admin nor guest identity resolves", async () => {
    const request = new Request("https://gallery.example.com/invite/token");
    resolveAccessViewer.mockResolvedValue(null);
    resolveGuestViewer.mockResolvedValue(null);

    await expect(resolveAuthUser(request, ENV)).resolves.toEqual({ role: "anon" });
  });
});
