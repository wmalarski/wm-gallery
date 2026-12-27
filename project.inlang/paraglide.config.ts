import { defineConfig } from "@inlang/paraglide-js";

export default defineConfig({
  outdir: "./src/integrations/paraglide",
  emitTsDeclarations: true,
  // English is the only supported locale. Resolve it statically so messages do
  // not depend on request-scoped middleware, cookies, or Accept-Language.
  strategy: ["baseLocale"],
  // Paraglide treats this exact expression as a build-time static locale and
  // emits it without an assertion wrapper so bundlers can drop the runtime.
  // Vite config defines globalThis.__PARAGLIDE_STATIC_LOCALE__ as "en".
  experimentalStaticLocale: "/** @type {any} */ (globalThis).__PARAGLIDE_STATIC_LOCALE__",
  disableAsyncLocalStorage: true,
});
