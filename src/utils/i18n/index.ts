import { getLocale, type Locale } from "@/integrations/paraglide/runtime";

export function formatDateTime(timestampMs: number, locale: Locale = getLocale()): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestampMs);
}
