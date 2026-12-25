---
name: Valibot Parsing
description: Project convention for parsing or validating untrusted data. Use valibot for everything related to parsing inputs such as URL query parameters, request bodies/headers/form data, cookies/JWT claims, storage/R2 metadata, and environment or config values.
---

# Parsing and validation with Valibot

Always use **Valibot** (`valibot`) for anything related to parsing or validating
data in this project. Do not hand-roll ad-hoc parsing, coercion, or validation
with imperative regex checks, `Number(...)` guards, or manual type predicates
when a Valibot schema can express it.

```ts
import * as v from "valibot";
```

## Guidelines

- Define schemas at module scope with `v.object`, `v.pipe`, `v.string`,
  `v.number`, `v.regex`, `v.transform`, `v.check`, `v.picklist`, `v.union`,
  `v.fallback`, and related Valibot combinators.
- Put coercion and normalization in the pipe (`v.trim()`, `v.toLowerCase()`,
  `v.transform(...)`, `v.integer()`, `v.minValue()`, etc.) instead of mixing
  checks and conversions manually in parsing functions.
- Use `v.safeParse` (or `v.parse` when failure is truly exceptional) and handle
  invalid input explicitly. For parser output with per-field defaults, use
  `v.fallback` on the field schemas.
- Prefer `v.safeParse(schema, value)` returning `{ success, output }` over custom
  parsers; keep expected-invalid inputs non-throwing unless the function
  contract is to throw.
- Keep parsing behavior covered by unit tests when adding new schemas.

## Existing examples

- `src/utils/image-transforms/index.ts` — URL search params with defaults and
  normalization (`v.fallback`, `v.pipe`, `v.transform`, `v.safeParse`).
- `src/integrations/gallery/query.ts` — pagination query parsing.
- `src/integrations/gallery/upload.ts` — multipart form and metadata parsing.
- `src/integrations/auth/*.ts` — viewer/token claim parsing.
- `src/integrations/gallery/serve.ts` — HTTP header parsing.
