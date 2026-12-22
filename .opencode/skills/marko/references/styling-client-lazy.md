# Styling, native tags, client effects, and lazy loading

Sources: https://markojs.com/docs/guide/styling, https://markojs.com/docs/reference/native-tag, https://markojs.com/docs/reference/lazy-loading, https://markojs.com/docs/reference/core-tag#script, https://markojs.com/docs/reference/core-tag#lifecycle

## Styling

- `<style>` tags are extracted and bundled once; global by default. Use BEM or CSS Modules to avoid collisions.
- Preprocessors: `<style.scss>`, `<style.less>`, etc.
- Inline CSS Modules:

```marko
<style/styles>
  .foo { border: 1px solid red }
  .bar { background: green }
</style>
<div class=styles.foo />
<div class=[styles.foo, styles.bar] />
<div class={ [styles.bar]: true } />
```

- Dynamic values in `<style>`:

```marko
<let/hue=200>
<style>
  .swatch { background: hsl(${hue} 80% 50%); }
</style>
<input type="range" min="0" max="360" value:parseFloat:=hue>
```

Compiled to CSS custom properties; update per instance; only declaration values; apply to following elements.

- Per-item values: put `<style>` inside a `<for>` before that item's markup so each iteration has its own custom property values.

```marko
<for|brand| of=input.brands>
  <style>.brand { color: ${brand.color}; }</style>
  <a class="brand" href=brand.url>${brand.name}</a>
</for>
```

Beware positional CSS selectors (`:nth-child` counts the interleaved `<style>` elements; use `:nth-of-type`).

- Auto-discovered styles: files adjacent to a custom tag named `foo.style.css` for `foo.marko`; for a folder with `index.marko`, `style.css` works (the prefix is optional). Any preprocessor extension works (`style.less`, `style.scss`).
- Imported styles: `import "./fancy.css"`; CSS modules: `import * as styles from "./something.module.css"`.
- Project design-system rule: use daisyUI classes as base, Tailwind utilities for layout/spacing, and `tv()` recipes (`docs/design-system.md`).

## Native tag enhancements

### Element references

Every native tag accepts a tag variable getter:

```marko
<div/ref/>
<script>ref().innerHTML = "Hello"</script>
```

Read only in browser-run code (`<script>`, handlers, `<lifecycle>`), not during render.

### `class=` and `style=`

- Strings, objects (truthy values), arrays (nested/spread), falsy skipped.
- A class name may appear only once in a value (`["a", { a: on }]` is a compile error).
- `style=` object keys are hyphen-case CSS names; no camelCase conversion. Values are stringified as-is (no unit inference); `false`/`null`/`undefined`/`""` drop a declaration, `0` is kept. A property may appear only once (`["color:blue", { color: c }]` is an error). TypeScript rejects numbers other than 0 for length properties.
- `...input` spreads attributes onto a tag; attrs written after a spread are protected from spread overrides/removal.

### `content=`

Native tags accept body content as `content=`:

```marko
<fieldset ...input/>                     // wrapper using spread
<div class="card-body" content=input.content/>
<article content=(expanded ? Details : Summary)/>
```

- Literal body takes precedence over `content=`; `content=undefined` forwards other attrs and drops content.
- Void tags and text-body tags (`<textarea>`, `<title>`) reject `content=`. `<meta content=...>` keeps its real HTML meaning.

### Event handlers

- Attributes starting with `on` + capital or `on-` are listeners. `onDblClick` -> `dblclick`; `on-DblClick` preserves casing. Use `on-` for non-lowercase custom element events.
- Handler gets `(event, element)`: second arg is the element the handler is attached to. `event.currentTarget` is unavailable under delegation; use the second arg or element ref.
- Method shorthand `onClick() {}` / `onClick(e) {}` / `async onSubmit(e) {}`; falsy value disables handler.
- Marko delegates handlers via a document-level capture listener; handlers run before listeners added via `element.addEventListener` below document. `stopPropagation()` prevents ancestor Marko handlers. Non-bubbling events (`focus`, `blur`, `load`) only reach the target's handler.
- HTML inline `onclick="..."` attrs are discouraged (no reactivity, CSP/XSS problems).

### Controlled elements and change handlers

Native form elements are uncontrolled by default: `value=` sets the default value; later writes update the default/reset value, not a dirty field's display. Add the change handler to control:

```marko
<let/text="">
<input value:=text>
<input value=text valueChange(v) { text = v }>
```

- `<input>`: `valueChange=`, `checkedChange=`, and `checkedValue=` (with `checkedValueChange=`); values are always strings for `value=`—cast numbers (`valueChange(v) { n = +v }` or `value:parseFloat:=n`).
- Radio group: each radio has `value=` and shared `checkedValue:=picked`; checkbox group uses an array variable for `checkedValue:=`.
- `<select value:=picked>`: each option needs `value=`; `multiple` binds an array; `selected=` is a compile error inside such a controlled select.
- `<textarea value:=text/>` (value attr, not body).
- `<details open:=open>`, `<dialog open:=open>` have `openChange=`.
- Form reset restores the initially rendered values and calls change handlers with restored values (next animation frame); cancelled reset does not.

### Attribute spreads

- Spread gives the native tag an attribute set it owns; removed keys are removed from DOM on update unless written after the spread.
- Change handlers can arrive through spread objects and still pair with attributes (`class`/`style` keep object/array handling).
- Dynamic attrs can come from `input` while fixed attrs after the spread keep their values.

## Client-side effects

- `<script>` = reactive browser-only effect, not an HTML script tag. Re-runs when tag vars/params referenced inside change; runs after DOM updates; order not guaranteed.
- `<script=fn/>` passes a function instead of inline body; `await` makes it async.
- `$signal`: browser `AbortSignal` aborted when the effect is invalidated/unmounted; use for cleanup (`$signal.onabort = ...`); capture before `await`.
- `<lifecycle onMount/onUpdate/onDestroy>` for imperative libs needing explicit mount/update/destroy and persistent `this`; return state object from `onMount`.
- Rarely need native HTML `<script>`/`<style>`; use `<html-script>`/`<html-style>` explicitly if needed (with XSS caution).
- Lazy loading is preferred over hand-rolled IntersectionObserver.

## Lazy loading

```marko
import PriceChart from "<price-chart>" with { load: "visible#chart" }
<div#chart><PriceChart symbol=input.symbol/></div>
```

- `load` is a static string on a default tag import; splits tag JS into its own bundle loaded when a trigger fires. Server still renders HTML immediately. In browser, `<try>` can show `@placeholder` while pending.
- Triggers:
  - `"render"` — load when rendered (alone, can't combine).
  - `"visible#selector"` / `"visible.selector"` / `"visible[data-x]"` — IntersectionObserver; optional `?rootMargin=100px`. Type selectors need a space (`visible section`).
  - `"idle"` (optional `?timeout=2000`) — requestIdleCallback fallback immediate.
  - `"media(max-width: 768px)"` — media query match (immediate if matches).
  - `"on-click#selector"` / `on-<event>` — first matching event; casing rules as event handlers.
  - Combine triggers with `|`: `"on-mouseover#chat | idle?timeout=5000"`.
- If trigger selector matches nothing, JS loads immediately. Lazy tag takes no tag variable; bind state down into it (`<Modal open:=open/>`). Attributes stay reactive while loading and pick up latest values on load.
