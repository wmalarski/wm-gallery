import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";

export default {
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("../src", import.meta.url)),
    },
  },
  plugins: [tailwindcss()],
};
