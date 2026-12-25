import { afterEach, describe, expect, it } from "vite-plus/test";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import InviteConfirmation from "./index.marko";

afterEach(cleanupMountedTemplates);

const EXPIRES_AT = Date.UTC(2026, 11, 25, 12, 0, 0);

describe("invite-confirmation", () => {
  it("renders the confirmation form with the expiry time for a valid invite", () => {
    const root = mountTemplate(InviteConfirmation, {
      valid: true,
      expiresAt: EXPIRES_AT,
    });

    expect(root.textContent).toContain("Guest invitation");
    expect(root.textContent).toContain("You have been invited to view a private gallery.");
    expect(root.textContent).toContain("This one-time link expires");
    expect(root.querySelector("time")?.getAttribute("datetime")).toBe(
      new Date(EXPIRES_AT).toISOString(),
    );
    expect(root.querySelector("form")?.getAttribute("method")).toBe("post");
    expect(root.querySelector('button[type="submit"]')?.textContent?.trim()).toBe(
      "Continue to gallery",
    );
  });

  it("renders the expired message for expired invite links", () => {
    const root = mountTemplate(InviteConfirmation, {
      valid: false,
      reason: "expired",
    });

    expect(root.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      "This invite link has expired.",
    );
    expect(root.textContent).toContain("Ask the gallery admin for a new link.");
    expect(root.querySelector("form")).toBeNull();
  });

  it("renders the invalid message for invalid invite links", () => {
    const root = mountTemplate(InviteConfirmation, {
      valid: false,
      reason: "invalid",
    });

    expect(root.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      "This invite link is invalid.",
    );
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(InviteConfirmation, {
      valid: true,
      expiresAt: EXPIRES_AT,
    });

    await expectNoAccessibilityViolations(root);
  });
});
