import { tv } from "tailwind-variants";

export const loadingRecipe = tv({
  base: "loading",
  defaultVariants: {
    size: "md",
    type: "spinner",
  },
  variants: {
    color: {
      accent: "text-accent",
      error: "text-error",
      info: "text-info",
      neutral: "text-neutral",
      primary: "text-primary",
      secondary: "text-secondary",
      success: "text-success",
      warning: "text-warning",
    },
    size: {
      lg: "loading-lg",
      md: "loading-md",
      sm: "loading-sm",
      xl: "loading-xl",
      xs: "loading-xs",
    },
    type: {
      ball: "loading-ball",
      bars: "loading-bars",
      dots: "loading-dots",
      infinity: "loading-infinity",
      ring: "loading-ring",
      spinner: "loading-spinner",
    },
  },
});
