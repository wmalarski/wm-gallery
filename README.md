# Thanks for checking out Marko

# Installation

```
npm init marko -- --template basic
cd marko-app
npm install
npm run dev
```

## Overview

This project is powered by [@marko/run](https://github.com/marko-js/run).

- Run `npm run dev` to start the development server
- Run `npm run build` to build a production-ready node.js server
- Run `npm run preview` to run the production server

## Design System

See [docs/design-system.md](docs/design-system.md) for component conventions, recipes, and testing.

## Storybook

Run `pnpm run storybook` to develop design system components in isolation, and
`pnpm run build-storybook` to build the static Storybook. Every design system
component must include a `<name>.stories.ts` story file; see
[docs/design-system.md](docs/design-system.md#stories).

## Adding Pages

Pages map to the directory structure. You can add additional pages by creating files/directories under `src/routes` with `+page.marko` files. Learn more in the [`@marko/run` docs](https://github.com/marko-js/run/#file-based-routing).
