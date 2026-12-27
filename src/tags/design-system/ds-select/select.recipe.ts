import { tv } from "tailwind-variants/lite";

export const selectRecipe = tv({
  base: "select w-full",
  defaultVariants: {
    size: "md",
  },
  variants: {
    color: {
      accent: "select-accent",
      error: "select-error",
      info: "select-info",
      neutral: "select-neutral",
      primary: "select-primary",
      secondary: "select-secondary",
      success: "select-success",
      warning: "select-warning",
    },
    size: {
      lg: "select-lg",
      md: "select-md",
      sm: "select-sm",
      xl: "select-xl",
      xs: "select-xs",
    },
    variant: {
      ghost: "select-ghost",
    },
  },
});
