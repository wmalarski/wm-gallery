import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vite-plus/test";
import { m } from "@/integrations/paraglide/messages";
import { paraglideMiddleware } from "@/integrations/paraglide/server";
import { getLocale } from "@/integrations/paraglide/runtime";
import { formatBytes, formatDateTime, formatDateTimeValue } from "@/utils/i18n";

function messageKeys(locale: string): string[] {
  const url = new URL(`../../../messages/${locale}.json`, import.meta.url);
  const messages = JSON.parse(readFileSync(url, "utf8")) as Record<string, unknown>;
  return Object.keys(messages)
    .filter((key) => key !== "$schema")
    .sort();
}

function configuredLocales(): string[] {
  const url = new URL("../../../project.inlang/settings.json", import.meta.url);
  const settings = JSON.parse(readFileSync(url, "utf8")) as { locales: string[] };
  return settings.locales;
}

describe("i18n", () => {
  it("keeps message keys in sync across configured locales", () => {
    const [baseLocale, ...otherLocales] = configuredLocales();
    if (!baseLocale) {
      throw new Error("Expected at least one configured locale");
    }
    const baseKeys = messageKeys(baseLocale);
    expect(baseKeys.length).toBeGreaterThan(0);
    for (const locale of otherLocales) {
      expect(messageKeys(locale)).toEqual(baseKeys);
    }
  });

  it("does not include unused messages in locale files", () => {
    const script = fileURLToPath(
      new URL("../../../scripts/check-unused-messages.mjs", import.meta.url),
    );
    const result = spawnSync(process.execPath, [script], { encoding: "utf8" });
    if (result.status !== 0) {
      throw new Error(`Unused messages check failed:\n${result.stderr || result.stdout}`);
    }
    expect(result.status).toBe(0);
  });

  it("formats messages and dates for the active locale", () => {
    expect(m.gallery_title({}, { locale: "en" })).toBe("Gallery");
    expect(m.gallery_page_link({ page: 2 }, { locale: "en" })).toContain("2");

    const timestamp = Date.UTC(2026, 0, 2, 12, 30);
    expect(formatDateTime(timestamp, "en")).toContain("2026");
    expect(formatDateTimeValue("2026-01-02T12:30:00.000Z", "en")).toContain("2026");
    expect(formatDateTimeValue("not-a-date", "en")).toBe("not-a-date");
  });

  it("formats byte sizes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(15 * 1024)).toBe("15 KB");
    expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
  });

  it("resolves the supported locale and falls back to the base locale", async () => {
    const resolveLocale = (headers: HeadersInit) =>
      paraglideMiddleware(
        new Request("https://gallery.example.com/", { headers }),
        async () => new Response(JSON.stringify({ locale: getLocale(), title: m.gallery_title() })),
      );

    const cookieResponse = await resolveLocale({ cookie: "PARAGLIDE_LOCALE=en" });
    await expect(cookieResponse.json()).resolves.toEqual({
      locale: "en",
      title: "Gallery",
    });

    const unsupportedResponse = await resolveLocale({
      "accept-language": "pl-PL,pl;q=0.9,en;q=0.8",
    });
    await expect(unsupportedResponse.json()).resolves.toEqual({
      locale: "en",
      title: "Gallery",
    });
  });
});
