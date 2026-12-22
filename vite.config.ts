import { defineConfig } from "vite-plus";
import marko from "@marko/run/vite";
import staticAdapter from "@marko/run-adapter-static";
import tailwindcss from "@tailwindcss/vite";
import { lazyPlugins } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "",
  },
  fmt: {
    ignorePatterns: [".marko-run"],
  },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: [".marko-run"],
  },
  plugins: lazyPlugins(() => [
    marko({
      adapter: staticAdapter(),
    }),
    tailwindcss(),
  ]),
});
