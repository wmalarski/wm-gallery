import type { StorybookConfig } from "@storybook/marko-vite";

export default {
  stories: ["../src/tags/**/*.stories.ts"],
  addons: ["@storybook/addon-docs"],
  framework: {
    name: "@storybook/marko-vite",
    options: {
      builder: {
        viteConfigPath: ".storybook/vite.config.ts",
      },
    },
  },
} satisfies StorybookConfig;
