# Marko language and components

Collected from the Marko 6 docs (Tags API). Sources:
https://markojs.com/docs/reference/language, https://markojs.com/docs/reference/custom-tag, https://markojs.com/docs/reference/concise-syntax, https://markojs.com/docs/guide/marko-5-interop

## Template basics

Marko is a superset of well-formed HTML. Most HTML is valid Marko with stricter rules plus control flow and reactive bindings.

Template variables available everywhere:

- `input` — object of attributes passed to a custom tag or the top-level render input.
- `$global` — render globals (under Marko Run, the request context; page `input` is empty).
- `$signal` — browser-only `AbortSignal`, aborted when expressions invalidate or content is removed. Using it during SSR throws.

Root module statements:

- `import ...` / `export ...` — allowed at template root; `import X from "<tag-name>"` resolves custom tags.
- `static` — module-scoped JS executed once when the template loads (e.g. `static const LIMIT = 10`, `static function fmt() {}`, `static type Row = {}`).
- `server` / `client` — statements run only on that platform (e.g. `server import "./db"`, `client import "chart"`). A binding not defined on the other platform is `undefined`.

Marko 6 syntax legend:

```marko
import "...";
<tag|params|/var attrs>
  content with ${placeholders}
  <@attr-tag/>
</>
```

Concise mode omits angle brackets and uses indentation and `--` for text. Root-level plain text parses as tags; write `-- Welcome` or wrap it in an element. Attributes may be comma-separated and spread across lines; `>` can express nesting.

## Attributes

Attribute values are raw JavaScript expressions:

```marko
<my-tag str="Hello" num=1 + 1 date=new Date()/>
```

- An unenclosed `>` in a value closes the tag. Parenthesize comparisons: `hidden=(a > b)`, or leave whitespace: `disabled=count >= 8`. Arrow `=>` and `>=` after whitespace are safe.
- Skipped attributes: `null`, `undefined`, `false`. `0`, `NaN`, `""` still render.
- Boolean HTML attributes are JS booleans (`checked`, `checked=true`). ARIA attributes expect strings: `aria-pressed=isPressed && "true"`.
- Spread: `<my-tag ...input foo="bar"/>`; later values win. On native tags the spread owns those attributes (removed when dropped from the object), except attrs written after the spread.
- Shorthand methods: `<button onClick(e) { ... }>`, `async onClick() { ... }`.
- Two-way binding shorthand `:=`: `<let/count=0><input type="number" value:parseFloat:=count>`. For identifiers it desugars to assignment; for property access like `input.count` it wires `input.countChange`. Refining function sits between colons (`value:parseFloat:=num`).
- Shorthand `class`/`id`: `<div#foo.bar.baz/>` = `<div id="foo" class="bar baz"/>`; interpolations work.
- Shorthand `value`: `<my-tag=1/>` = `<my-tag value=1/>`; `() { ... }` shorthand combines with value.
- Attribute values may end with a comma (`<my-tag a=1, b=2/>`); comma operators need parentheses.

## Content, text, whitespace

- Content is available to a custom tag as `input.content`, rendered by `<${input.content}/>`. Native tags accept `content=` directly (e.g. `<div content=input.content/>`).
- Scoped interpolation `${expr}` escapes output (XSS-safe). `null`, `undefined`, `false`, `""`, `NaN`, `0n` render nothing. `0` renders `0`, `true` renders `true`.
- `$!{html}` outputs raw markup. It must be balanced; never use with untrusted input.
- Whitespace collapses to one space in markup; a line break between two tags leaves no space; whitespace inside `<pre>`, `<textarea>`, `<script>`, `<style>`, `<html-script>`, `<html-style>` is preserved.

## Attribute tags (named slots)

Attribute tags start with `@` and are passed through `input`; they do not render directly:

```marko
<my-layout title="Welcome">
  <@header class="foo"><h1>Big things</h1></@header>
  <p>Body</p>
</my-layout>
```

`my-layout.marko` receives `input.title`, `input.header` (`{ class, content }`), and `input.content`.

- Nested attr tags become properties on their parent attr tag.
- Repeated attr tags with the same name collapse into one iterable `input.item` (not an array). Iterate directly (`<for|item| of=input.item>`), or spread to an array first: `<const/items=[...input.item ?? []]>`.
- Conditional attr tags work inside `<if>`/`<for>`; you cannot mix attr tags with default content inside a control flow tag inside an attribute tag parent.
- Attribute tags are evaluated as attributes, not tag parameters.

## Tag variables, parameters, dynamic tags

- Tag variables: `<my-tag/foo/>` or destructuring `<my-other/{ bar, baz }/>`; read `${foo}`. Native tags expose a getter to the DOM element: `<div/myDiv/>` then `myDiv()` in browser code.
- Tag variables are hoisted for scope but values exist only after render; use them in `<script>`, handlers, or `<lifecycle>`, not attribute values or `<const>` during render.
- Repeated tag vars are iterable in hoisted contexts (`for (const el of $el)`).
- Tag parameters pass child data to body content: `<child|params|>…</child>` (the param receives an object of attributes the child passed); tag arguments use `(...args)` syntax `<${input.content}(1, 2, 3)/>`. Parameters are scoped to the tag body and cannot be used with attribute tags.
- Dynamic tags: `<${expr}/>` with `</>` closing. A string renders a native tag; a component reference (imported/default export) renders a custom tag. Falsy tag name renders only content (conditional wrapper). PascalCase local variables can be used directly as `<MyTag/>`; `<Toolbar.Undo/>` is class shorthand `class="Undo"`—use `<${Toolbar.Undo}/>` for a property.
- `<define/Name|params|>` declares local inline components/snippets; `<return>` exposes values.
- Doctype is written as HTML (`<!doctype html>`) in the page template.
- HTML and JS comments are stripped by default; use `<html-comment>` to output a comment.
- `class=`/`style=` accept strings, arrays, objects; a class/style property may appear only once in a value (combine arrays, not duplicate keys). Style object keys must be hyphen-case CSS names (`"background-color"`).
- `input.renderBody` is Marko 5; Marko 6 uses `input.content`.

## Custom tag discovery

Resolution order when rendering `<Tag>`:

1. Local PascalCase variable/import (`import MyTag from "./my-tag.marko"`).
2. Relative tags: walk up from the current file looking for `tags/TAG_NAME.marko`, `tags/TAG_NAME/index.marko`, or `tags/TAG_NAME/TAG_NAME.marko` (one level deep in grouping folders).
3. Installed tag libraries from `node_modules` exposing a root `marko.json` (`{ "exports": "./dist/tags" }`); tags ship `.d.marko` types for TS.
4. Supporting files: adjacent `style.css` / `<name>.style.css` (also preprocessors like `.less`, `.scss`) and optional `marko-tag.json`; `index.marko` may use `style.css` without prefix.

Grouping folders hold related tags but do not become tags; only one level deep; `tags`/`components` are never grouped; dot-prefixed folders are skipped. Package tag collisions resolve to the first found; prefix library tags.

## Components and patterns

Canonical Marko 6 component:

```marko
export interface Input {
  title: string;
  content: Marko.Body;
  action?: Marko.AttrTag<{ content: Marko.Body }>;
}

<let/open=false>
<const/count=input.items?.length ?? 0>

<button onClick() { open = !open }>${input.title}</button>
<if=open>
  <div><${input.content}/></div>
</if>
<return=open>
```

- Body content: `input.content` (`Marko.Body`); named slots: attribute tags (`Marko.AttrTag`).
- Exposing a value to the parent: `<return=value>`; assignable with `valueChange=`; content can also contain `<return>`.
- Prefer immutable state: `items = items.concat(x)`, `items = items.toSpliced(i, 1)`, `user = { ...user, name }`.
- Effects: `<script>` runs after mount and whenever referenced tag vars/params change; use `$signal.onabort` for cleanup. For imperative libraries use `<lifecycle onMount/onUpdate/onDestroy>`.
- `head` tags render where written; page meta belongs in the layout owning `<head>` or in Marko Run `+meta.*` / `$global.meta`.

## Concise syntax

Marko files start in concise mode and switch to HTML mode when an HTML-style tag is used.

```marko
div class="thumbnail"
  img src="./thumb.png"
```

- Attributes can be on multiple lines with leading commas.
- Content can start with `-- ` (or a block delimited by matching hyphen fences).
- `;` is a newline; `>` indicates indented nesting.

## Marko 5 interop

- Marko 6 uses Tags API; Marko 5 Class API is detected heuristically in mixed projects (`class {}`, `style {}`, `$ scriptlet;`, attribute arguments, old core tags vs `<let>/<const>/<return>/<lifecycle>/...`). Files in `tags/` must use Tags API.
- Do not mix APIs in one file; promises/`<await>` cannot cross the compatibility layer.
- Use `/* use tags */` or `// use class` comments only when needed for ambiguous files.
