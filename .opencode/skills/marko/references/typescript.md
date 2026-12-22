# TypeScript in Marko

Sources: https://markojs.com/docs/reference/typescript, https://markojs.com/docs/marko-run/typescript, https://markojs.com/docs/reference/template, https://markojs.com/docs/reference/compiler

## Enabling TypeScript

- For apps: a `tsconfig.json` at project root is the only requirement (this repo has one with `include: ["src/**/*", ".storybook/**/*", ".marko-run/routes.d.ts"]`).
- For published tag libraries: use `@marko/type-check` (CLI `mtc` / `marko-type-check`) to emit `.d.marko` type declarations alongside `.marko` files.
- Mixed JS/TS projects can set `"script-lang": "ts" | "js"` in `marko.json`; Marko crawls up for `marko.json`.
- **CI / agents:** `tsc` silently skips `.marko` files and can exit 0 with template type errors. Run `mtc` (`@marko/type-check`) to type-check `.marko` + `.ts` files. This repo does not currently declare `@marko/type-check`; use `pnpm dlx --package=@marko/type-check@3.4.2 mtc` (note existing repo has pre-existing type errors) or install it as a dev dependency if setting up a typecheck script.
- `mtc` options: `-p/--project <path>` (default `./tsconfig.json`/`jsconfig.json`), `-d/--display codeframe|condensed`, `--generateTrace DIR`.

## Typing `input`

```marko
export interface Input {
  currency: string;
  amount: number;
}

<label>
  Price in ${input.currency}:
  <input type="number" value=input.amount min=0 step=0.01>
</label>
```

- `export interface Input` or `export type Input` is automatically used to type `input` in that template.
- You can import/reuse Input types:

```marko
import { Input as PriceInput } from "<PriceField>";
export interface Input extends PriceInput {
  discounted: boolean;
}
```

- Generic inputs `<T>` are recognized throughout the template except in `static` statements:

```marko
export interface Input<T> {
  options: T[];
  onSelect: (newVal: T) => unknown;
}
```

- JSDoc comments above `Input` document the tag (hover docs, `@deprecated`, `@see`).

## Built-in Marko types

Available in the global `Marko` namespace:

- `Marko.Template<Input, Return>` — type of a `.marko` file default export.
- `Marko.TemplateInput<Input>` — object accepted by `render`; includes `Input` and `$global`.
- `Marko.Body<Params, Return>` — type for tag content/body; `Params` types tag parameters, `Return` types content `<return>` attributes.
- `Marko.Renderable` — values accepted by `<${dynamic}/>`.
- `Marko.Global` — type of `$global` (extensible via declaration merging).
- `Marko.RenderedTemplate`, `Marko.MountedTemplate` — render/mount return types.
- `Marko.NativeTags`, `Marko.NativeTag<Input, Return>`, `Marko.HTMLAttributes<T>`, `Marko.SVGAttributes<T>`, `Marko.Input<TagName>`, `Marko.Return<TagName>`.
- `Marko.BodyParameters<Body>`, `Marko.BodyReturnType<Body>`.
- `Marko.AttrTag<T>` — attribute tag; iterable even when singular (wrap repeated attr tag props with it).
- `Marko.HTML.*` / `Marko.SVG.*` namespaces for extending native tag attributes.
- `Marko.CSS.Properties` — CSS property interface for `style=` (hyphen-case keys, extends csstype `PropertiesHyphen`).

Class API types (`Marko.Component`, `Marko.Out`, `Marko.Emitter`) are not in Marko 6; use `marko@5` for interop.

## Typing content, slots, and parameters

```marko
export interface Input {
  content: Marko.Body;
}
<${input.content}/>
```

- Body parameters:

```marko
export interface Input {
  to: number;
  content: Marko.Body<[number]>;
}
<for|i| from=0 to=input.to step=2><${input.content}(i)/></for>
```

```marko
<for-by-two|i| to=10><div>${i}</div></for-by-two>
```

- Attribute tags:

```marko
export interface Input {
  option: Marko.AttrTag<Marko.HTML.Option>;
}
<select>
  <for|option| of=input.option>
    <option ...option/>
  </for>
</select>
```

- Content with `<return>`: second type argument of `Marko.Body` types the `<return>` attributes, e.g. `content: Marko.Body<[], { value: string }>`; parent binds `<child|entry|>` or `<child/entry/>`.

## Extending native types and globals

- Extend a native tag's attributes by extending `Marko.HTML.Button` / `Marko.SVG.Path` and spreading remaining attrs:

```marko
export interface Input extends Marko.HTML.Button {
  color: string;
}
<const/{ color, ...attrs }=input>
<button style=`color: ${color}` ...attrs/>
```

- Custom elements / new native tags: declare in `marko.json` (`"<range-slider>": { "html": true }`) and augment:

```ts
declare global {
  namespace Marko {
    interface NativeTags {
      "range-slider": Marko.NativeTag<RangeSliderAttributes, RangeSliderElement>;
    }
  }
}
```

- Global HTML attributes: augment `Marko.HTMLAttributes`; SVG: `Marko.SVGAttributes`; CSS custom props: `Marko.CSS.Properties`.
- `$global`: `Marko.Global` has an index signature (unknown by default). Declare properties to type `$global`; non-optional properties are required on every `render`/`mount` `$global`:

```ts
export {};
declare global {
  namespace Marko {
    interface Global {
      locale?: string;
    }
  }
}
```

## TypeScript syntax in Marko

- Expressions can use TS syntax (`as`, type assertions, generic calls) e.g. `<my-tag foo=1 as any>`.
- Tag type parameters: `<child <T>|value: T|> ... </child>`; generic component `<export interface Input<T> ...>` and `<child<number> value=1/>`.
- Method shorthand type parameters: `<child process<T>() { ... } />`.
- JSDoc support for incremental typing: `// @ts-check` at top of `.marko`, or `jsconfig.json` with `checkJs`; type `input` with `@typedef`.

## Marko Run types

- Global `Run` namespace: verb helpers, `Run.href`, `Run.Context`.
- `.marko-run/routes.d.ts` generated when tsconfig exists; include `.marko-run/*` in tsconfig `include` because TS skips dot-directories with glob patterns.
- `Run.Context` is narrowed per route file: exact params/meta/search/body/upstream data; unions for layouts/middleware spanning routes; includes adapter platform types.
- Augment app-wide `Context`/`Platform` via:

```ts
declare module "@marko/run" {
  interface Context {
    db: Database;
  }
  interface Platform {
    custom: string;
  }
}
```

- `Run.href` path/params/search type checked from generated route types; `tsconfig` must exist.

## Template API and `$global`

- Server: `Template.render(input)` returns render result. It is:
  - async iterable (`for await (const chunk of Template.render(input))`),
  - `.pipe(writable)` (calls `flush()` after chunks; good for compression streaming),
  - `.toReadable()` (WHATWG ReadableStream),
  - thenable (`await Template.render(input)` buffers to string; only first consumption allowed),
  - `.toString()` synchronous buffered result (throws for async renders).
- Browser: `Template.mount(input, node, position?)` returns instance with `.update(input)`, `.destroy()`, `.value` (from `<return>`); positions follow `insertAdjacentHTML` (`beforebegin`, `afterbegin`, `beforeend` default, `afterend`).
- `input.$global` is stripped and used as `$global` everywhere:
  - `serializedGlobals`: `string[] | Record<string, boolean>` controls which `$global` props appear in browser HTML; named `undefined` props are omitted.
  - `signal`: `AbortSignal` to cancel pending async render.
  - `cspNonce`: nonce for runtime scripts/styles (useful with CSP).
  - `renderId`, `runtimeId` (isolated runtimes).
- In Marko Run, `params` and `url` are serialized to browser by default; other ctx properties via `ctx.serializedGlobals`.
