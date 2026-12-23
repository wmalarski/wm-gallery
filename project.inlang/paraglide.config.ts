import { defineConfig } from "@inlang/paraglide-js";

export default defineConfig({
  outdir: "./src/integrations/paraglide",
  emitTsDeclarations: true,
  strategy: ["cookie", "preferredLanguage", "baseLocale"],
});
