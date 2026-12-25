import { afterEach, describe, expect, it } from "vite-plus/test";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import InviteGenerator from "./index.marko";

afterEach(cleanupMountedTemplates);

const INVITE = {
  id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
  token: "invite-token-value",
  url: "http://localhost:3000/invite/invite-token-value",
  expiresAt: "2026-12-23T12:00:00.000Z",
  expiresInSeconds: 86_400,
};

function submitButton(root: HTMLElement): HTMLButtonElement {
  const button = root.querySelector<HTMLButtonElement>('button[type="submit"]');
  expect(button).not.toBeNull();
  return button!;
}

function wait(ms = 30): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

describe("invite-generator", () => {
  it("renders the lifetime selector and create action", () => {
    const root = mountTemplate(InviteGenerator, {});

    expect(root.querySelector("h1")?.textContent).toBe("Create guest invite");
    const select = root.querySelector('select[name="lifetime"]');
    expect(select).toBeInstanceOf(HTMLSelectElement);
    if (!(select instanceof HTMLSelectElement)) {
      throw new Error("Expected a select element");
    }
    expect(select.value).toBe("86400");
    expect(Array.from(select.options).map((option) => option.text)).toEqual([
      "1 hour",
      "24 hours",
      "7 days",
    ]);
    expect(submitButton(root).textContent?.trim()).toBe("Create invite link");
    expect(root.querySelector('input[name="inviteUrl"]')).toBeNull();
  });

  it("creates an invite and displays the one-time link and expiry", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return Response.json(INVITE, { status: 201 });
    }) as typeof fetch;

    try {
      const root = mountTemplate(InviteGenerator, {});

      const select = root.querySelector('select[name="lifetime"]');
      if (!(select instanceof HTMLSelectElement)) {
        throw new Error("Expected a select element");
      }
      select.value = "604800";
      select.dispatchEvent(new Event("input", { bubbles: true }));
      await wait();

      submitButton(root).click();
      await wait();

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe("/admin/api/invites");
      expect(calls[0]?.init?.method).toBe("POST");
      expect(new Headers(calls[0]?.init?.headers).get("content-type")).toBe("application/json");
      expect(JSON.parse(calls[0]?.init?.body as string)).toEqual({ lifetimeSeconds: 604_800 });

      const urlInput = root.querySelector<HTMLInputElement>('input[name="inviteUrl"]');
      expect(urlInput?.value).toBe(INVITE.url);
      expect(urlInput?.readOnly).toBe(true);
      expect(root.querySelector("time")?.getAttribute("datetime")).toBe(INVITE.expiresAt);
      expect(root.textContent).toContain("Invite link ready");
      expect(root.querySelector('[role="alert"]')).toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("shows an error alert when creating the invite fails", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(null, { status: 500 })) as typeof fetch;

    try {
      const root = mountTemplate(InviteGenerator, {});
      submitButton(root).click();
      await wait();

      expect(root.querySelector('[role="alert"]')?.textContent).toBe(
        "The invite link could not be created. Please try again.",
      );
      expect(root.querySelector('input[name="inviteUrl"]')).toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("copies the created link to the clipboard", async () => {
    const copied: string[] = [];
    const originalFetch = globalThis.fetch;
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    globalThis.fetch = (async () => Response.json(INVITE, { status: 201 })) as typeof fetch;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copied.push(text);
        },
      },
    });

    try {
      const root = mountTemplate(InviteGenerator, {});
      submitButton(root).click();
      await wait();

      const copyButton = Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find(
        (button) => button.textContent?.trim() === "Copy link",
      );
      expect(copyButton).toBeDefined();
      copyButton!.click();
      await wait();

      expect(copied).toEqual([INVITE.url]);
      expect(copyButton!.textContent?.trim()).toBe("Copied");
    } finally {
      globalThis.fetch = originalFetch;
      if (originalClipboard) {
        Object.defineProperty(navigator, "clipboard", originalClipboard);
      } else {
        Reflect.deleteProperty(navigator, "clipboard");
      }
    }
  });

  it("shows a copy error when the clipboard is unavailable", async () => {
    const originalFetch = globalThis.fetch;
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    globalThis.fetch = (async () => Response.json(INVITE, { status: 201 })) as typeof fetch;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error("denied");
        },
      },
    });

    try {
      const root = mountTemplate(InviteGenerator, {});
      submitButton(root).click();
      await wait();

      const copyButton = Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find(
        (button) => button.textContent?.trim() === "Copy link",
      );
      copyButton!.click();
      await wait();

      expect(root.querySelector('[role="alert"]')?.textContent).toBe(
        "Could not copy the link. Copy it manually.",
      );
    } finally {
      globalThis.fetch = originalFetch;
      if (originalClipboard) {
        Object.defineProperty(navigator, "clipboard", originalClipboard);
      } else {
        Reflect.deleteProperty(navigator, "clipboard");
      }
    }
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(InviteGenerator, {});

    await expectNoAccessibilityViolations(root);
  });

  it("has no accessibility violations with a created invite", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => Response.json(INVITE, { status: 201 })) as typeof fetch;

    try {
      const root = mountTemplate(InviteGenerator, {});
      submitButton(root).click();
      await wait();

      await expectNoAccessibilityViolations(root);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
