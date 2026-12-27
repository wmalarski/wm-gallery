---
name: i18n
description: Localize UI copy and maintain the Paraglide/inlang i18n setup in this Marko Run app. Use when adding or changing user-facing strings, error messages, date/number formatting, locale handling, or files under messages/, project.inlang/, or src/utils/i18n/.
---

# Internationalization (i18n)

This app uses Paraglide JS (`@inlang/paraglide-js`) compiled from the inlang
project in `project.inlang/`. English (`en`) is currently the only supported
locale, and there is no locale picker in the UI. Paraglide is used because it
is Vite-native, compiles messages to typed tree-shakable functions, and resolves
the single locale statically without request-scoped middleware or
`AsyncLocalStorage`.

## Files

| Path | Purpose |
| --- | --- |
| `messages/en.json` | Source translations; the only file to edit for copy changes |
| `scripts/check-unused-messages.mjs` | Reports message keys not referenced by app source; `--fix` removes them |
| `project.inlang/settings.json` | Locales (`en`), base locale, and JSON format plugin |
| `project.inlang/paraglide.config.ts` | Output dir, TS declarations, static single-locale configuration |
| `src/integrations/paraglide/` | Generated output; git-ignored, fmt/lint-ignored, never edit |
| `src/utils/i18n/index.ts` | `formatDateTime()` using `Intl.DateTimeFormat` with the `en` locale |
| `src/utils/i18n/index.unit.test.ts` | Key parity, unused-message, formatting, and static-locale tests |
| `src/utils/errors/responses.ts` | Localized browser error pages; API JSON error codes stay stable |

Integration output lives under `src/integrations/<name>/` (for example
`src/integrations/paraglide/`), alongside auth, gallery, invites, and router.

## Rules

- Add or change user-facing copy in `messages/en.json`; do not hardcode it in
  templates or handlers.
- Import messages with `import { m } from "@/integrations/paraglide/messages";`
  and call `m.key()` or `m.key({ param })`. Message files use `{param}`
  placeholders and support inlang plurals/selects/variants.
- Declare `<html lang="en" dir="ltr">` directly in `src/routes/+layout.marko`
  and `src/utils/errors/error-page.marko`; do not add request-scoped locale
  middleware for the single locale.
- Format dates/numbers with `formatDateTime(..., "en")` or `Intl` using `"en"`,
  not `toLocaleString()` without a locale.
- Keep markup in the Marko template and split a message around it (for example
  render two message keys around the markup: `${m.message_lead()} <code>...</code> ${m.message_trail()}`).
  Marko escapes `${...}`; never inject translations with `$!{...}`.
- Only keep messages that app source references via `m.key()` (or `m["key"]`).
  Test-only, story, or doc references do not count as usage, so remove unused
  keys from every locale file.
- Keep message references static (or use an explicit map of message functions)
  so tree-shaking and unused-message analysis work. Dynamic access such as
  `m[key]` or catalog spreads is rejected by the Oxlint
  `paraglide/no-dynamic-message-access` rule and the unused-message checker.
- API JSON error codes (`unauthorized`, `forbidden`, etc.) remain stable English
  identifiers. Localize browser-facing error responses via
  `src/utils/errors/responses.ts` and `m.*()`.
- There is no language switcher while only English is supported. If a picker is
  added later, first read `docs/design-system.md` and build it with the design
  system `<ds-select>` component; do not style a raw `<select>`.

## Workflow

- Change copy: edit `messages/en.json`, use `m.*()` in the template/handler,
  then run `vp run i18n:compile` (dev/build also recompiles), `vp check`,
  `vp test`, `vp run knip`, `vp run check:unused-tags`, and
  `vp run check:unused-messages` (or run
  `node scripts/check-unused-messages.mjs --fix` to delete unused keys; the
  `vp test` suite also runs the check).
- Add a locale: add the tag to `locales` in `project.inlang/settings.json`,
  create `messages/<locale>.json` with the same keys as `messages/en.json`,
  remove the static locale config and `globalThis.__PARAGLIDE_STATIC_LOCALE__`
  define in `vite.config.ts`, and decide how localized HTML/dates should resolve,
  then run `vp run i18n:compile` and `vp test`. `prepare` compiles messages after
  install.
- The Vite plugin in `vite.config.ts` compiles messages during `dev` and
  `build`; `src/integrations/paraglide/` is generated and must not be committed.
- The `en` locale is resolved statically (`strategy: ["baseLocale"]`,
  `experimentalStaticLocale` backed by a Vite define,
  `disableAsyncLocalStorage`), so bundlers drop the Paraglide runtime from the
  client and requests do not clone requests or add `Vary: Cookie,
  Accept-Language` headers (including to media responses). There are no localized URL prefixes, preserving `/invite/*`,
  `/guest/*`, and `/admin/*` paths for Cloudflare Access.
