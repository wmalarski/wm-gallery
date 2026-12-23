import type { StorybookConfig } from "@storybook/marko-vite";

export default {
  stories: ["../src/tags/design-system/**/*.stories.ts"],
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
