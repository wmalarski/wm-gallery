# Reactivity and core tags

Collected from Marko 6 docs:
https://markojs.com/docs/reference/reactivity, https://markojs.com/docs/reference/core-tag, https://markojs.com/docs/explanation/serializable-state, https://markojs.com/docs/explanation/optimizing-performance

## Reactivity model

- Reactive variables: Tag Variables, Tag Parameters, and `input`. Expressions referencing them re-run on change; this includes attributes, dynamic text, dynamic tag names, and `<script>` bodies.
- Module statements (`static`, `import`, `export`, `server`, `client`) are evaluated once and are not reactive.
- Updates are batched (microtask; additional updates before paint defer). Keep render expressions pure.
- Reading a reassigned `<let>` in the same handler returns the new value, but derived `<const>` values and the DOM are stale until the queue flushes. Recompute from the `<let>` inside the handler instead of reading stale derived values.
- State updates must be immutable: reassign arrays/objects (`concat`, `toSpliced`, spreads) rather than mutate.
- Serializable state: primitives, arrays/plain objects, Date/RegExp, Map/Set, typed arrays/ArrayBuffer/DataView, URL/URLSearchParams, Headers/FormData/Request/Response, Errors, Intl/Temporal values, generators/ReadableStream; shared references/cycles survive. Closures/functions are generally serializable; custom class instances and DOM nodes are not.
- `$global` is not serialized to the browser unless named in `$global.serializedGlobals` (or `ctx.serializedGlobals` in Marko Run). Values written into HTML are readable by users; never serialize secrets.

## Core tags

### `<if>` / `<else>`

```marko
<if=cond> A </if>
<else if=other> B </else>
<else> C </else>
```

Content of a false `<if>` is not rendered; when true again it is rebuilt with fresh state. Parenthesize comparisons (`<if=(a > b)>`).

### `<show>`

```marko
<show=open> ... </show>
```

Always renders content and keeps it mounted; toggles visibility/presence (detaches nodes when hidden in browser). Preserves form state, tag variables, DOM nodes, and `<lifecycle>` instances across toggles. Hidden content still renders on the server. Use `<if>` when hidden content should not render and not ship; use `<show>` for toggles/forms/expensive widgets. No `<else>`, no attr-tag use; requires body content.

### `<for>`

```marko
<for|item, index| of=list by="id"> ... </for>
<for|key, value| in=obj> ... </for>
<for|n| from=0 until=5> ... </for>        // exclusive
<for|n| from=3 to=7> ... </for>           // inclusive
<for|n| from=10 to=0 step=-5> ... </for>
```

- `of=` accepts arrays/iterables; nullish renders nothing.
- `by=` keys content iterations to preserve state across reorder. For `of=`, `by="id"` or `by=item => item.id`; for primitives use a function. Keys must be unique string/number. `by=` on attribute-tag loops is a compile error.
- `in=` iterates object entries; `from`/`until`/`to`/`step` iterate numeric ranges.

### `<let>`

```marko
<let/count=0>
<button onClick() { count++ }>${count}</button>
```

Mutable state; updates via direct assignment or change handler. Not reactive to changes in its initial `value=` attribute unless controllable:

```marko
<let/value:=input.value>                  // controlled when parent passes valueChange
<let/value=input.value valueChange(v) { value = v.trim() }>
```

A `<let>` that is never assigned behaves like a frozen `<const>`.

### `<const>`

```marko
<const/double=count * 2>
```

Derived value recomputed when dependencies change. Scoped per component instance; for module-wide constants use `static const`.

### `<return>`

```marko
<return=value>
<return=value valueChange(next) { value = transform(next) }>
```

Exposes a tag variable to the parent; at most one top-level `<return>` per template/content; use `value=` for varying values, not nested `<return>` inside `<if>`/`<for>`. Content can contain `<return>` read via tag variable on the tag rendering it.

### `<script>`

```marko
<div/el/>
<script>
  el().focus();                            // native element refs are getters
  const id = setInterval(tick, 1000);
  $signal.onabort = () => clearInterval(id); // cleanup
</script>
```

Reactive browser effect: runs after mount and re-runs when referenced tag variables/params change, after DOM updates; order between scripts/lifecycle hooks is not guaranteed. Function form: `<script=fn/>`. `await` makes it async. Capture `$signal` before `await` if needed.
Use `<script>` for effects—not an HTML `<script>` element. For real script tags use `<html-script>`.

### `<style>`

```marko
<style>
  .card { color: ${input.tint}; padding-inline: calc(${input.pad} * 1px); }
</style>
```

- Extracted/bundled once, global by default; supports preprocessors via extension (`<style.scss>`).
- CSS Modules: give the tag a variable `<style/styles>` then `class=styles.card` or `<div.${styles.foo}/>`.
- Dynamic values `${...}` become CSS custom properties updated per instance; values are escaped; only valid where CSS expects a declaration value (not selectors/property names/quoted strings). Include units in value or `calc(${n} * 1px)`. Dynamic styles apply to elements after the tag, so put `<style>` above content; inside `<for>` gives per-item values (be careful with positional selectors like `:nth-child`; use `:nth-of-type`).
- For a literal HTML `<style>` use `<html-style>`.

### `<define>`

```marko
<define/MyTag|input: { name: string }| foo=1>
  <span>Hello ${input.name}</span>
</>
<MyTag name="Marko"/>
```

Inline local component/snippet; tag variable reflects attributes passed; `<return>` exposes content return values to the render site.

### `<lifecycle>`

```marko
<canvas/canvas/>
<lifecycle
  onMount() { return { chart: new Chart(canvas(), data) } }
  onUpdate() { this.chart.setData(data) }
  onDestroy() { this.chart.destroy() }
/>
```

For imperative browser libraries: `onMount` once on attach, `onUpdate` when values read by attributes change, `onDestroy` once on remove. `this` persists across all hooks; returning an object from `onMount` stashes instances. Child tag `this` attributes are reassigned before each `onUpdate`; `onMount` must not overwrite existing props. Can declare extra `this` props with `<lifecycle<{ chart?: Chart }>>`. Browser-only (use `client import` inside if importing client libs).

### `<id>`

```marko
<id/cheeseId/>
<label for=cheeseId>...</label>
```

Mints/uses an id string (`value=` override when non-empty; falsy falls back to generated id).

### `<log>` / `<debug>`

- `<log=value>` logs and re-logs when its reactive value changes.
- `<debug/>` injects `debugger`; `<debug=[a, b]>` triggers when values change.

### `<await>` and `<try>`

```marko
<try>
  <await|user|=getUser()>
    <h2>${user.name}</h2>
  </await>
  <@placeholder>Loading...</@placeholder>
  <@catch|err|>${err.message}</@catch>
</try>
```

- `<await>` unwraps a promise into a tag parameter.
- `<try>` owns optional `@placeholder` and `@catch` attribute tags (one each, direct children, content only; never inside `<if>`/`<for>`; never placed on `<await>` itself). At least one needed to make `<try>` meaningful.
- On the server, streaming flushes the shell/placeholder first and content when resolved (out-of-order streaming).
- In the browser, when the awaited promise changes (e.g. derived `<const>` from state), the placeholder shows again then new content. `@catch` cannot recover in place: redirect or re-render `<try>` via a keyed wrapping `<for>`.
- Don't fetch inside components that render data (waterfalls); start data loads early and pass promises downstream. Under Marko Run, return promises from `next({ ... })` and await in templates via `$global.data`.

### `<html-comment>`, `<html-script>`, `<html-style>`

Literal HTML output tags. Contents of `<html-script>`/`<html-style>` run as code and are only escaped enough to not close the element; never put untrusted content in them. Interpolated `$signal` must not be used in SSR-rendered code.
