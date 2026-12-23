import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import marko from "@marko/run/vite";
import cloudflareAdapter from "@marko/run-adapter-cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { lazyPlugins } from "vite-plus";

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

export default defineConfig({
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
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: [
      ".agents",
      ".marko-run",
      ".opencode",
      "project.inlang/cache",
      "src/integrations/paraglide",
      "worker-configuration.d.ts",
    ],
  },
  plugins: lazyPlugins(() => [
    paraglideVitePlugin({ project: "./project.inlang" }),
    marko({ adapter }),
    tailwindcss(),
  ]),
});
