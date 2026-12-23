import { defineConfig } from "@inlang/paraglide-js";

export default defineConfig({
  outdir: "./src/integration/paraglide",
  emitTsDeclarations: true,
  strategy: ["cookie", "preferredLanguage", "baseLocale"],
});
