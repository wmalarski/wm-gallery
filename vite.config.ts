import { defineConfig } from "vite-plus";
import marko from "@marko/run/vite";
import staticAdapter from "@marko/run-adapter-static";
import tailwindcss from "@tailwindcss/vite";
import satteri from "vite-plugin-satteri";
import { lazyPlugins } from "vite-plus";
import { getStaticPaths } from "./src/build/get-paths";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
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
      adapter: staticAdapter({
        urls: async () => {
          const paths = await getStaticPaths();
          console.log("[paths]", paths);
          return ["/"];
        },
      }),
    }),
    tailwindcss(),
    satteri({
      features: {
        gfm: true,
        frontmatter: true,
      },
    }),
  ]),
});
