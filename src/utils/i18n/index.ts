import { getLocale } from "@/integrations/paraglide/runtime";
import type { Locale } from "@/integrations/paraglide/runtime";

export function formatDateTime(timestampMs: number, locale: Locale = getLocale()): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestampMs);
}

export function formatDateTimeValue(value: string, locale: Locale = getLocale()): string {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? value : formatDateTime(timestamp, locale);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}
