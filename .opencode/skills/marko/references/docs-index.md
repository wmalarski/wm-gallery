# Official Marko documentation index

Source of truth: https://markojs.com/docs/introduction/getting-started
Raw Markdown source (used to collect these notes): https://github.com/marko-js/website/tree/main/docs

> The site defaults to Marko 6.x and the Tags API. Marko 5 docs live at https://v5.markojs.com/docs/getting-started/.

## Introduction

| Page              | URL                                                    | Covers                                                                                               |
| ----------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Getting Started   | https://markojs.com/docs/introduction/getting-started  | Entry point; HTML/CSS/JS prerequisites; next steps                                                   |
| Welcome to Marko! | https://markojs.com/docs/introduction/welcome-to-marko | Declarative components/state, targeted compilation, fine-grained reactivity, streaming, resumability |
| Installation      | https://markojs.com/docs/introduction/installation     | `npm init marko`, manual Vite setup, TypeScript setup                                                |
| Why Marko?        | https://markojs.com/docs/introduction/why-marko        | Language and framework rationale                                                                     |
| Integrations      | https://markojs.com/docs/introduction/integrations     | Editor and ecosystem integrations                                                                    |

## Tutorials

| Page                      | URL                                                         | Covers                                                                           |
| ------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Fundamentals              | https://markojs.com/docs/tutorial/fundamentals              | Templates as HTML, attribute expressions, dynamic text, components, core tags    |
| Components and Reactivity | https://markojs.com/docs/tutorial/components-and-reactivity | `<let>`, controlled inputs, `<const>`, conditionals, styles, reusable components |

## Guides

| Page            | URL                                            | Covers                                                                                    |
| --------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Styling         | https://markojs.com/docs/guide/styling         | Inline styles, CSS Modules, dynamic values, per-item styles, auto-discovered/imported CSS |
| Marko 5 Interop | https://markojs.com/docs/guide/marko-5-interop | Class API vs Tags API heuristics and interop limitations                                  |

## Explanation

| Page                    | URL                                                          | Covers                                                                |
| ----------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------- |
| Why is Marko Fast?      | https://markojs.com/docs/explanation/why-is-marko-fast       | Targeted compilation, streaming, fine-grained bundling, resumability  |
| Streaming               | https://markojs.com/docs/explanation/streaming               | `<await>`, `<try>`, `@placeholder`, `@catch`, buffering pitfalls      |
| Targeted Compilation    | https://markojs.com/docs/explanation/targeted-compilation    | Server vs client compilation                                          |
| Fine-Grained Bundling   | https://markojs.com/docs/explanation/fine-grained-bundling   | Per-component client bundles and lazy loading                         |
| Separation of Concerns  | https://markojs.com/docs/explanation/separation-of-concerns  | Organizing components by feature                                      |
| Controllable Components | https://markojs.com/docs/explanation/controllable-components | Controlled/uncontrolled pattern, controllable `<let>` and native tags |
| Nested Reactivity       | https://markojs.com/docs/explanation/nested-reactivity       | Local vs hoisted state patterns                                       |
| Immutable State         | https://markojs.com/docs/explanation/immutable-state         | Reassign state instead of mutating                                    |
| Serializable State      | https://markojs.com/docs/explanation/serializable-state      | What state crosses server→client, shared refs, unserializable values  |
| Patch Protocol          | https://markojs.com/docs/explanation/patch-protocol          | Navigation/streaming patch updates                                    |
| `<let>` vs `<const>`    | https://markojs.com/docs/explanation/let-vs-const            | Choosing mutable state vs derived values                              |
| Class to Tags API       | https://markojs.com/docs/explanation/class-vs-tags-api       | Migrating Marko 5 class components to the Tags API                    |
| Optimizing Performance  | https://markojs.com/docs/explanation/optimizing-performance  | Profiling, bundle size, promise passing, `NODE_ENV`, hydration data   |

## Reference

| Page                 | URL                                                       | Covers                                                                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Language             | https://markojs.com/docs/reference/language               | Full syntax: statements, attributes, content, attribute tags, tag vars/params, dynamic tags                                                                                                                              |
| Custom Tags          | https://markojs.com/docs/reference/custom-tag             | Tag discovery priority, `tags/` folders, grouping, `marko.json`, supporting files                                                                                                                                        |
| Reactivity           | https://markojs.com/docs/reference/reactivity             | Reactive variables, expressions, scheduling, stale derived values                                                                                                                                                        |
| Core Tags            | https://markojs.com/docs/reference/core-tag               | `<if>`, `<else>`, `<show>`, `<for>`, `<let>`, `<const>`, `<return>`, `<script>`, `<style>`, `<define>`, `<lifecycle>`, `<id>`, `<log>`, `<debug>`, `<await>`, `<try>`, `<html-comment>`, `<html-script>`, `<html-style>` |
| Native Tags          | https://markojs.com/docs/reference/native-tag             | Element refs, `class`/`style`/`content`, events/delegation, controlled inputs, spreads                                                                                                                                   |
| Lazy Loading         | https://markojs.com/docs/reference/lazy-loading           | `import ... with { load: ... }` triggers, placeholders/errors                                                                                                                                                            |
| TypeScript           | https://markojs.com/docs/reference/typescript             | `Input`, generic inputs, built-in Marko types, attribute tags, native augmentation, JSDoc, CI checking                                                                                                                   |
| Template API         | https://markojs.com/docs/reference/template               | `render`, `mount`, render results, `$global`, serialization, signal, CSP nonce                                                                                                                                           |
| Compiler API         | https://markojs.com/docs/reference/compiler               | Programmatic compile API and config                                                                                                                                                                                      |
| Compiler Project API | https://markojs.com/docs/reference/compiler-project       | Project-level compiler API                                                                                                                                                                                               |
| Concise Syntax       | https://markojs.com/docs/reference/concise-syntax         | Indentation/`--` concise mode and comma-separated attributes                                                                                                                                                             |
| Runtime Support      | https://markojs.com/docs/reference/supported-environments | Supported browsers (eBay browserslist) and Node versions                                                                                                                                                                 |

## Marko Run

| Page               | URL                                                   | Covers                                                                                     |
| ------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Getting Started    | https://markojs.com/docs/marko-run/getting-started    | Framework setup, zero-config Vite, first page                                              |
| File-based Routing | https://markojs.com/docs/marko-run/file-based-routing | `+page`, `+layout`, `+handler`, `+middleware`, `+meta`, special files, paths, flat routes  |
| TypeScript         | https://markojs.com/docs/marko-run/typescript         | `Run` namespace, `Context`/`Platform` augmentation, `.marko-run/routes.d.ts`               |
| Validation         | https://markojs.com/docs/marko-run/validation         | Verb helpers, `params`/`search`/`json`/`form` validators, Standard Schema, limits, merging |
| Data Loading       | https://markojs.com/docs/marko-run/data-loading       | `next(data)`, promise streaming, responses, forms/PRG                                      |
| Runtime            | https://markojs.com/docs/marko-run/runtime            | Context properties, `fetch`/`render`/`redirect`/`back`, `Run.href`, embedding router       |
| CLI                | https://markojs.com/docs/marko-run/cli                | `marko-run dev`/`build`/`preview` and options                                              |
| Vite Plugin        | https://markojs.com/docs/marko-run/vite-plugin        | Plugin options: `routesDir`, `adapter`, `trailingSlashes`                                  |
| Adapters           | https://markojs.com/docs/marko-run/adapters           | Adapter resolution, Node, Static, Netlify, custom adapters                                 |

## Newsletter archive

- https://markojs.com/docs/newsletter — monthly release and community news.
- Agent guidance: https://markojs.com/docs/newsletter/july-2026#agent-guidance
