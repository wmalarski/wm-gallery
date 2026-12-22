import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";
import marko from "@marko/run/vite";
import cloudflareAdapter from "@marko/run-adapter-cloudflare";
import tailwindcss from "@tailwindcss/vite";
import { lazyPlugins } from "vite-plus";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  staged: {
    "*": "",
  },
  fmt: {
    ignorePatterns: [".marko-run", "worker-configuration.d.ts"],
  },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: [".marko-run", "worker-configuration.d.ts"],
  },
  plugins: lazyPlugins(() => [
    marko({
      adapter: cloudflareAdapter(),
    }),
    tailwindcss(),
  ]),
});
