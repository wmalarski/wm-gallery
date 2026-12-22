# Agent support in Marko

Collected from the July 2026 Marko newsletter "Agent Guidance" section
(https://markojs.com/docs/newsletter/july-2026#agent-guidance) and verified against installed packages.

## What Marko ships for coding agents

### 1. Compiler diagnostics with suggestions

- Marko compiler diagnostics suggest the correct Marko Tags API form when a template reaches for a habit from another dialect/framework (control flow, tag variables, attribute values). Suggestions show the general correct form, not task-specific content.
- A template's errors are reported together in one compile rather than one at a time, so one compile surfaces all errors to fix.
- Relevant package: `@marko/compiler` (installed via `marko@6.5.8`, compiler `5.45.0`).

### 2. Syntax cheat sheet shipped in packages

- `marko/cheatsheet.md` (exported as `marko/cheatsheet.md`, installed at `node_modules/marko/cheatsheet.md`) — dense Marko 6 Tags API reference: golden rules, canonical component, control flow, async, components, `$global`, client effects, lazy loading, TypeScript, and a React/Vue/Marko 5 "DON'T" table.
- `@marko/run/cheatsheet.md` (exported as `@marko/run/cheatsheet.md`, installed at `node_modules/@marko/run/cheatsheet.md`) — Marko Run routing files, paths, request data, handler/middleware contract, validation, layouts, typed links.
- Resolve dynamic paths in code with:
  ```js
  require.resolve("marko/cheatsheet.md");
  require.resolve("@marko/run/cheatsheet.md");
  ```
- `@marko/vite` resolves `marko/cheatsheet.md` from the project root and adds `Fix guide: READ <relative path> before writing a fix.` to compile errors when a coding agent is detected. It also prints Marko warnings as `[marko] warning: <file>:<line> <message>` once per file/source version.

### 3. Route fix guides in @marko/run

- `@marko/run` appends a one-line pointer to `@marko/run/cheatsheet.md` on compiler-level errors and route change warnings when a coding agent is detected.
- Generated `.marko-run/routes.d.ts` starts with an `AGENTS:` comment pointing to `require.resolve("@marko/run/cheatsheet.md")` / `node_modules/@marko/run/cheatsheet.md`.

### 4. Coding-agent detection

Both `@marko/compiler` and `@marko/vite` / `@marko/run` detect coding agents through environment markers:
`AI_AGENT` (OpenCode sets `AI_AGENT=opencode`), `CLAUDECODE`, `CLAUDE_CODE`, `CURSOR_AGENT`, `GEMINI_CLI`, `CODEX_SANDBOX`, `CODEX_THREAD_ID`.

- Force fix guides on: `MARKO_AGENT_FIX_GUIDE=1`
- Force fix guides off: `MARKO_AGENT_FIX_GUIDE=0`
- Human terminals do not see fix guides.

### 5. Language server and type checking

- Official VS Code extension: `Marko-JS.marko-vscode` (recommended in `.vscode/extensions.json`).
- Marko language server resolves tag libraries through the same resolution path as the compiler (including pnpm virtual stores).
- Marko Run generates `.marko-run/routes.d.ts` for typed route/handler/page contexts.
- `@marko/type-check` (`mtc` / `marko-type-check`) checks `.marko` files plus `.ts`/`.js`; plain `tsc` skips `.marko` and exits 0. `@marko/type-check` is not currently in this repo's dependencies; `pnpm dlx --package=@marko/type-check@3.4.2 mtc` can run it ad hoc.

## Version/setup state in this repo

| Package           | Version | Agent support present                                                  |
| ----------------- | ------- | ---------------------------------------------------------------------- |
| `marko`           | 6.5.8   | `cheatsheet.md`, compiler diagnostic suggestions and fix guide         |
| `@marko/compiler` | 5.45.0  | all-at-once diagnostics, suggestion diagnostics, agent fix guide       |
| `@marko/run`      | 0.11.21 | `cheatsheet.md`, route fix guides, `AGENTS:` header in generated types |
| `@marko/vite`     | 6.2.1   | compile-error fix guide + warning printing (bumped from 6.2.0)         |

Project wiring:

- This skill lives at `.opencode/skills/marko/` (OpenCode project skill ID `marko`).
- `AGENTS.md` links to this skill, the shipped cheat sheets, and the fix-guide/typecheck caveats.
- `pnpm-workspace.yaml` includes `@marko/vite@6.2.1` in `minimumReleaseAgeExclude` (added automatically by pnpm when bumping).
- OpenCode sessions set `AI_AGENT=opencode`, so fix guides are active automatically. No env var needs to be set in this repo.

## Quick verification

- Confirm cheat sheets exist and are resolvable:
  ```sh
  node -e "const r=require('module').createRequire(process.cwd()+'/package.json'); console.log(r.resolve('marko/cheatsheet.md'), r.resolve('@marko/run/cheatsheet.md'))"
  ```
- Confirm compile diagnostics append the fix guide (run from project root with an agent env marker, e.g. `AI_AGENT=opencode`):
  ```js
  import compiler from "@marko/compiler";
  try {
    await compiler.compile("<let/x=1>\n<div>{x}</div>", process.cwd() + "/src/test.marko");
  } catch (error) {
    console.log(error.message); // ends with: Fix guide: READ .../cheatsheet.md before writing a fix.
  }
  ```
- Confirm warnings print from `@marko/vite` during dev/build (e.g. a compile warning in a template).

## Expectations when using this repo as an agent

1. Read `node_modules/marko/cheatsheet.md` and `node_modules/@marko/run/cheatsheet.md` before editing templates/routes; they are shorter and more specific than the full docs.
2. When a compile error includes `Fix guide: READ ...`, actually read that file before retrying.
3. Do not suppress or bypass Marko diagnostics; fix the Marko form (e.g. use `<const>`, `<if=>`, `value:=`, immutable updates, `by=`, `<return>`).
4. Keep routes/routable files `+`-prefixed, use generated `Run` global without importing it, and load route data in handlers via `next({ ... })` with promises unawaited.
5. Treat `$global` serialization, `$!{html}`, dynamic tag names, and `<html-script>`/`<html-style>` as security-sensitive.
