import { describe, expect, it } from "vite-plus/test";
import { getViewer, viewerFromEmail } from "./viewer";

describe("viewer helpers", () => {
  it("maps emails to admin/member roles and extracts the viewer from ctx data", () => {
    expect(viewerFromEmail("admin@example.com", "admin@example.com")).toEqual({
      email: "admin@example.com",
      role: "admin",
    });
    expect(viewerFromEmail("member@example.com", "admin@example.com")).toEqual({
      email: "member@example.com",
      role: "member",
    });

    expect(getViewer({ data: { viewer: { role: "admin", email: "a@b.c" } } })).toEqual({
      role: "admin",
      email: "a@b.c",
    });
    expect(getViewer({ data: { viewer: { role: "nope" } } })).toBeNull();
    expect(getViewer({})).toBeNull();
  });
});
