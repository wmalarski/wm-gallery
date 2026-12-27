import { fileURLToPath } from "node:url";
import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import e18e from "@e18e/eslint-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import marko from "@marko/run/vite";
import cloudflareAdapter from "@marko/run-adapter-cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { bundleReportPlugins } from "./src/build/bundle-report";

const errorPageTemplate = fileURLToPath(
  new URL("./src/utils/errors/error-page.marko", import.meta.url),
);

const adapter = {
  ...cloudflareAdapter(),
  // The error page is rendered directly from middleware via `ctx.render`
  // rather than through a route, so register it as an entry template to get
  // Marko/Vite asset injection (including the global Tailwind stylesheet).
  isEntryTemplate({ template }: { template: string; importer: string }) {
    return template === errorPageTemplate;
  },
};

export default defineConfig(({ mode }) => ({
  define: {
    // Single supported locale for Paraglide's static-locale expression.
    "globalThis.__PARAGLIDE_STATIC_LOCALE__": JSON.stringify("en"),
    // Never inline a dev preview role into production bundles. Combined with the
    // `import.meta.env.DEV` guard in dev-preview.ts, production builds compile
    // out and cannot honor dev identities.
    ...(mode === "production" ? { "import.meta.env.VITE_DEV_PREVIEW_ROLE": "undefined" } : null),
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  optimizeDeps: {
    include: ["axe-core"],
  },
  staged: {
    "*": "",
  },
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/**/*.unit.test.{ts,tsx}"],
        },
      },
      {
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.{ts,tsx}"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
  fmt: {
    ignorePatterns: [
      ".agents",
      ".marko-run",
      ".opencode",
      "project.inlang/cache",
      "src/integrations/paraglide",
      "worker-configuration.d.ts",
    ],
  },
  lint: {
    extends: [cloudflare],
    env: cloudflare.env,
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "e18e", specifier: "@e18e/eslint-plugin" },
      { name: "paraglide", specifier: "@inlang/paraglide-js/eslint" },
    ],
    rules: {
      // e18e recommended modernization and performance rules.
      ...e18e.configs.recommended.rules,
      "vite-plus/prefer-vite-plus-imports": "error",
      // Keep message usage statically analyzable for tree-shaking and
      // unused-message detection; use an explicit map for dynamic keys.
      "paraglide/no-dynamic-message-access": "error",
      // Workers run in a single realm; intentional checks such as
      // `error instanceof Response` and `value instanceof Date` are safe.
      "@nkzw/no-instanceof": "off",
      // `import * as v from "valibot"` is the idiomatic schema API.
      "import/no-namespace": "off",
      // `Record<string, unknown>` is the boundary input type parsed by Valibot
      // schemas and Marko Run route context data.
      "quality/no-unsafe-dictionary-type": "off",
      // Match the codebase's existing `T[]` array type style.
      "typescript/array-type": ["error", { default: "array", readonly: "array" }],
      // Cloudflare Workers' `Element.append` declaration shadows the DOM
      // `ParentNode.append` overload, so `appendChild` is required here.
      "unicorn/prefer-dom-node-append": "off",
    },
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      ".agents",
      ".marko-run",
      ".opencode",
      "project.inlang/cache",
      "src/integrations/paraglide",
      "worker-configuration.d.ts",
    ],
    overrides: [
      {
        files: ["**/*.{ts,tsx,mts,cts}"],
        rules: {
          // API route helpers intentionally throw `Response` error values.
          "typescript/only-throw-error": "off",
        },
      },
      {
        files: ["src/utils/api-routes/index.ts", "src/utils/tokens/tokens.ts"],
        rules: {
          // These generic transport helpers intentionally bridge Marko Run
          // route types / untyped JWT payloads at their boundaries.
          "typescript/no-unsafe-type-assertion": "off",
        },
      },
      {
        files: ["**/*.stories.{ts,tsx,js,jsx}"],
        jsPlugins: [{ name: "storybook", specifier: "eslint-plugin-storybook" }],
        rules: {
          // tsrs resolves Marko component imports as error-typed values in
          // type-aware lint rules, even though the TypeScript check passes.
          "typescript/no-unsafe-assignment": "off",
          "storybook/await-interactions": "error",
          "storybook/context-in-play-function": "error",
          "storybook/default-exports": "error",
          "storybook/hierarchy-separator": "error",
          "storybook/no-redundant-story-name": "error",
          "storybook/no-renderer-packages": "error",
          "storybook/prefer-pascal-case": "error",
          "storybook/static-csf-properties": "error",
          "storybook/story-exports": "error",
          "storybook/use-storybook-expect": "error",
          "storybook/use-storybook-testing-library": "error",
        },
      },
      {
        files: [".storybook/main.{ts,js,mjs,cjs}"],
        jsPlugins: [{ name: "storybook", specifier: "eslint-plugin-storybook" }],
        rules: {
          "storybook/no-uninstalled-addons": "error",
        },
      },
      {
        files: ["src/env.d.ts"],
        rules: {
          // Empty interface is required for Cloudflare adapter declaration merging.
          "typescript/no-empty-object-type": "off",
        },
      },
      {
        files: ["src/**/*.{ts,tsx,mts,cts}"],
        jsPlugins: [
          { name: "regexp", specifier: "eslint-plugin-regexp" },
          { name: "architecture", specifier: "./lint/plugins/architecture.js" },
        ],
        rules: {
          "architecture/no-direct-error-response": "error",
          "no-restricted-properties": [
            "error",
            {
              object: "process",
              property: "env",
              message:
                "Use ctx.platform.env for Worker bindings instead of process.env (see docs/architecture.md).",
            },
          ],
          "regexp/no-super-linear-backtracking": "error",
          "regexp/no-misleading-capturing-group": "error",
          "regexp/no-useless-escape": "error",
          "regexp/no-useless-flag": "error",
          "regexp/prefer-character-class": "error",
          "regexp/no-dupe-characters-character-class": "error",
        },
      },
      {
        files: [
          "src/routes/guest/**/*.{ts,tsx,mts,cts}",
          "src/routes/_gallery/**/*.{ts,tsx,mts,cts}",
        ],
        rules: {
          "no-restricted-properties": [
            "error",
            {
              object: "process",
              property: "env",
              message:
                "Use ctx.platform.env for Worker bindings instead of process.env (see docs/architecture.md).",
            },
            {
              property: "ADMIN_BUCKET",
              message:
                "Guest and public gallery routes must only use PUBLIC_BUCKET (see docs/architecture.md).",
            },
          ],
        },
      },
      {
        files: ["**/*.{test,spec}.{ts,tsx,mts,cts}"],
        rules: {
          "architecture/no-direct-error-response": "off",
          "vitest/no-focused-tests": "error",
          "vitest/no-disabled-tests": "error",
          "vitest/valid-expect": "error",
          "vitest/expect-expect": [
            "error",
            { assertFunctionNames: ["expect", "expectNoAccessibilityViolations"] },
          ],
          "vitest/no-conditional-expect": "error",
          "vitest/no-conditional-tests": "error",
          "vitest/no-standalone-expect": "error",
          "vitest/valid-title": "error",
          "vitest/prefer-snapshot-hint": "error",
          // Test doubles and inline Marko imports routinely need narrow casts
          // that cannot be expressed through the `.marko` wildcard module.
          "typescript/no-unsafe-type-assertion": "off",
          "typescript/no-unnecessary-type-assertion": "off",
          "typescript/no-unsafe-call": "off",
          "quality/no-chained-type-assertions": "off",
          "quality/no-unknown-returns": "off",
          "unicorn/consistent-function-scoping": "off",
        },
      },
    ],
  },
  plugins: lazyPlugins(() => [
    paraglideVitePlugin({ project: "./project.inlang" }),
    marko({ adapter }),
    tailwindcss(),
    ...(process.env.ANALYZE === "1" ? bundleReportPlugins() : []),
  ]),
}));
