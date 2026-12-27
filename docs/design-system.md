# Design system conventions

Components live in `src/tags/design-system/ds-<name>/` and are auto-discovered by Marko as
`<ds-name>`. Each component folder contains:

- `index.marko` — the component template
- `<name>.recipe.ts` — styling variants (for example `button.recipe.ts`)
- `index.browser.test.ts` — tests for the recipe and rendered markup
- `<name>.stories.ts` — Storybook stories (required, one story file per component, for example `button.stories.ts`)
- `stories.fixture.marko` — optional story wrapper when stories need body content or named slots
- `test.fixture.marko` — optional fixture when the test needs body content or slots

## Stories

Every design system component must have a Storybook story file in its component
folder named `<name>.stories.ts` (for example
`src/tags/design-system/ds-button/button.stories.ts`). A component is not complete until its
stories exist. Stories are the living documentation and visual review surface
for the design system.

- Use the `Design System/<Component>` title namespace (for example
  `Design System/Button`).
- Use the component's recipe `VariantProps` (and the matching native
  `Marko.Input<"...">`) to type the story input. Document recipe variants,
  defaults, content and slots in `argTypes` so Storybook controls match the
  recipe.
- Cover the default state and the meaningful recipe variants, states, content
  and slots. Include at least one story exercising the component's primary
  visual variants and one covering a non-default state (error, disabled,
  loading, status, size, etc.).
- Because Marko 6 body content and named slots must be authored in Marko, add
  a `stories.fixture.marko` wrapper when a component uses body content or slots.
  Keep the story `component` metadata pointed at the real
  `src/tags/design-system/ds-<name>/index.marko`, expose simple string/control-friendly inputs
  on the fixture, and have the story `render` return
  `{ component: StoryFixture, input: args }`. Components without body
  content/slots can render directly.
- Run `vp exec storybook build --disable-telemetry` (or
  `pnpm run build-storybook`) to verify stories compile; use
  `pnpm run storybook` for local development.

## Creating a component

Before building a component or styling a raw HTML control, first check the
existing design system components in `src/tags/design-system/ds-*` and compose them instead
of duplicating daisyUI classes. For example, use `<ds-select>` rather than
styling a raw `<select>`, and `<ds-button>` rather than styling a raw `<button>`.
Only create a new component when the design system lacks the needed capability.

1. Use `daisyUI` component classes as the base and Tailwind utilities for layout,
   spacing, and responsive behavior. Avoid custom CSS when a daisyUI class exists.
2. Define all visual variants in the separate `<name>.recipe.ts` file using
   `tv()` from `tailwind-variants/lite` (the full entry ships a large built-in
   Tailwind class merger that we do not include in the client bundle). Put shared
   daisyUI/Tailwind classes in `base`, allowed values in `variants`, and sensible
   defaults in `defaultVariants`. Do not build variant class strings inside
   `index.marko`.
3. Type the component with `VariantProps<typeof <name>Recipe>` and extend the
   matching native Marko input type (`Marko.Input<"button">`, `<"input">`, etc.).
   Omit native attributes that conflict with variant names, such as `size`.
4. Destructure recipe props and custom props from `input`, then spread the
   remaining native attributes onto the root element. Pass a caller-supplied
   `class` through the recipe's `class` option; with `/lite`, classes are joined
   without Tailwind conflict merging, so keep overrides non-conflicting with the
   recipe's base/variant utilities:
   ```marko
   <const/{ size, color, class: className, ...rest }=input>
   <const/rootClass=myRecipe({ class: className as string, size, color })>
   <div ...rest class=rootClass>...</div>
   ```
5. Use native elements and attributes whenever possible. Keep accessibility
   built in (labels, `role`, `aria-*`, semantic tags) and forward events,
   `disabled`, `name`, `placeholder`, and other native attributes via `...rest`.
6. Use Marko 6 syntax: `<const/...>`, `<if=...>`, `<${input.content}/>` for body
   content, and attr tags (`<@header>`) typed with `Marko.AttrTag` for named
   slots. Do not use Marko 5 `renderBody` or `input.renderBody`.
7. Keep markup simple and composable. Prefer content/slots over hard-coded copy
   and expose small props such as `label`, `hint`, `error`, `title`, or `actions`.
8. Add a recipe file for every component, even when it has only a `base` class.
   File names use kebab-case for folders/tags and camelCase export names, e.g.
   `src/tags/design-system/ds-badge/badge.recipe.ts` exports `badgeRecipe`.
9. Add a required story file for every component at
   `src/tags/design-system/ds-<name>/<name>.stories.ts` covering the component's variants,
   states, content and slots. Add a `stories.fixture.marko` wrapper when the
   component has body content or named slots. See the Stories section above.

## Using a component

- Import is automatic; render `<ds-button color="primary" size="lg">Save</ds-button>`.
- Pass variant props directly (`color`, `size`, `variant`, etc.) and native
  attributes as usual. Use `class` for occasional Tailwind overrides; do not
  re-create variant styles in route or feature templates.
- Prefer daisyUI semantic colors (`primary`, `secondary`, `accent`, `info`,
  `success`, `warning`, `error`) over hard-coded Tailwind colors.
- For body content use children; for named sections use attr tags:
  ```marko
  <ds-card title="Summary" size="lg">Body content</ds-card>
  <ds-card>
    <@header><h2>Header</h2></@header>
    Body content
    <@actions><ds-button size="sm">Save</ds-button></@actions>
  </ds-card>
  ```
- Keep component-specific behavior in `index.marko`; keep only visual class
  mappings in the recipe file.

## Keeping global styles in sync

`src/styles/global.css` is the single global stylesheet and contains two
manually maintained lists that must stay in sync with the component tree:

- `@source` globs for production templates and recipes.
- The daisyUI module list in `@plugin "daisyui" { include: ... }`.

Whenever you add, remove, or rename a design-system component (`src/tags/design-system/ds-*`) or a feature tag (`src/tags/**`):

- Add any newly used daisyUI module (for example `join`, `menu`, or `range`) to
  the `include` list, and remove modules once the last production template or
  recipe that used them is gone. Do not leave stale modules such as `join`
  behind after deleting `ds-join`/`ds-pagination`.
- Keep the `@source` paths matching the production template and recipe
  locations; stories, tests, fixtures, and docs are intentionally excluded.
  Do not keep a production daisyUI module solely for a story fixture; compose
  design-system tags or Tailwind utilities in the fixture instead.
- If a new component lives outside those globs, update `@source` rather than
  adding safelists or hard-coded CSS.
- After changing either list, run `vp run build` and
  `vp run check:bundle-size` (and inspect CSS size changes) so unused daisyUI
  modules are not shipped and required styles are not dropped.

## Testing and validation

- Each component must have `index.browser.test.ts` covering recipe
  variants/defaults and browser-rendered markup (attributes, content/slots,
  accessibility), plus the required `<name>.stories.ts` Storybook story file.
  Missing a story file is a design system violation. Include an axe-core
  accessibility check with `expectNoAccessibilityViolations(root)` from
  `@/utils/test/a11y`.
- Test files ending in `browser.test.ts` run in Vitest browser mode with
  Playwright (Chromium); test files ending in `unit.test.ts` run in Node. Mount
  templates in component tests with `mountTemplate` from
  `@/utils/test/browser` (SSR `.render()` is unavailable in the browser
  compilation) and clean up with `cleanupMountedTemplates` in `afterEach`. Use
  a `test.fixture.marko` file when testing body content or named attr-tag slots.
  `.marko` imports are typed by the ambient declaration in `src/marko.d.ts`.
- Install the Chromium binary once with
  `vp exec playwright install chromium`.
- Run `vp test` for both suites, `vp check` for formatting, linting, and types,
  `vp run check:marko` for Marko template type checking (`mtc`),
  `vp run knip` for unused files, exports, and dependencies, and
  `vp run check:unused-tags` to ensure components are used by app templates
  (a component referenced only by its own story/test is reported) before
  submitting changes.
- Run `pnpm run build-storybook` (or
  `vp exec storybook build --disable-telemetry`) to verify all stories compile
  before submitting changes.
