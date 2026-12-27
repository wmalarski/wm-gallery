import { tv } from "tailwind-variants/lite";

export const buttonRecipe = tv({
  base: "btn",
  defaultVariants: {
    isLoading: false,
    size: "md",
  },
  variants: {
    behaviour: {
      active: "btn-active",
      disabled: "btn-disabled",
    },
    color: {
      accent: "btn-accent",
      error: "btn-error",
      info: "btn-info",
      neutral: "btn-neutral",
      primary: "btn-primary",
      secondary: "btn-secondary",
      success: "btn-success",
      warning: "btn-warning",
    },
    isLoading: {
      false: "",
      true: "after:loading after:loading-spinner",
    },
    shape: {
      block: "btn-block",
      circle: "btn-circle",
      square: "btn-square",
      wide: "btn-wide",
    },
    size: {
      lg: "btn-lg",
      md: "btn-md",
      sm: "btn-sm",
      xl: "btn-xl",
      xs: "btn-xs",
    },
    variant: {
      dash: "btn-dash",
      ghost: "btn-ghost",
      link: "btn-link",
      outline: "btn-outline",
      soft: "btn-soft",
    },
  },
});
