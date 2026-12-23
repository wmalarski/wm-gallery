import { describe, expect, it } from "vite-plus/test";
import { isAdminPath, isApiPath, isGuestPath, isInvitePath } from "./routes";

describe("route checks", () => {
  it("classifies invite, guest, and admin paths", () => {
    expect(isInvitePath("/invite/token")).toBe(true);
    expect(isInvitePath("/invitation")).toBe(false);
    expect(isGuestPath("/guest")).toBe(true);
    expect(isGuestPath("/guest/api/images")).toBe(true);
    expect(isGuestPath("/guest/api/media/file.jpg")).toBe(true);
    expect(isGuestPath("/guests")).toBe(false);
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/api/images")).toBe(true);
    expect(isAdminPath("/admin/api/media/file.jpg")).toBe(true);
    expect(isAdminPath("/guest/api/media/file.jpg")).toBe(false);
    expect(isApiPath("/admin/api/media/file.jpg")).toBe(true);
    expect(isApiPath("/guest/api/media/file.jpg")).toBe(true);
  });
});
