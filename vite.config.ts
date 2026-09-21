import { defineConfig } from "vite";
import marko from "@marko/run/vite";
import tailwindcss from '@tailwindcss/vite';
import satteri from "vite-plugin-satteri";

export default defineConfig({
  plugins: [marko(), tailwindcss(), satteri({
    features: {
      gfm: true,
      frontmatter: true,
    },
  }),],
});