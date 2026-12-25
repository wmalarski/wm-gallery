import { describe, expect, it } from "vite-plus/test";
import { getViewer, isAdminViewer, viewerFromEmail } from "./viewer";

describe("viewer helpers", () => {
  it("maps only the admin email to a viewer and extracts viewers from ctx data", () => {
    expect(viewerFromEmail("admin@example.com", "admin@example.com")).toEqual({
      email: "admin@example.com",
      role: "admin",
    });
    expect(viewerFromEmail("member@example.com", "admin@example.com")).toBeNull();

    expect(getViewer({ data: { viewer: { role: "admin", email: "a@b.c" } } })).toEqual({
      role: "admin",
      email: "a@b.c",
    });
    expect(getViewer({ data: { viewer: { role: "guest", jti: "abc" } } })).toEqual({
      role: "guest",
      jti: "abc",
    });
    expect(getViewer({ data: { viewer: { role: "member" } } })).toBeNull();
    expect(getViewer({ data: { viewer: { role: "nope" } } })).toBeNull();
    expect(getViewer({})).toBeNull();
  });

  it("recognizes only admin viewers", () => {
    expect(isAdminViewer({ role: "admin", email: "a@b.c" })).toBe(true);
    expect(isAdminViewer({ role: "guest", jti: "abc" })).toBe(false);
    expect(isAdminViewer(null)).toBe(false);
  });
});
