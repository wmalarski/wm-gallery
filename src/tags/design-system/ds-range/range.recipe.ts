import { tv } from "tailwind-variants/lite";

export const rangeRecipe = tv({
  base: "range w-full",
  defaultVariants: {
    size: "md",
  },
  variants: {
    color: {
      accent: "range-accent",
      error: "range-error",
      info: "range-info",
      neutral: "range-neutral",
      primary: "range-primary",
      secondary: "range-secondary",
      success: "range-success",
      warning: "range-warning",
    },
    size: {
      lg: "range-lg",
      md: "range-md",
      sm: "range-sm",
      xl: "range-xl",
      xs: "range-xs",
    },
  },
});
