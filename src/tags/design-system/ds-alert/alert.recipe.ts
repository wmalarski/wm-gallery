import { tv } from "tailwind-variants/lite";

export const alertRecipe = tv({
  base: "alert",
  variants: {
    color: {
      error: "alert-error",
      info: "alert-info",
      success: "alert-success",
      warning: "alert-warning",
    },
    orientation: {
      horizontal: "alert-horizontal",
      vertical: "alert-vertical",
    },
    variant: {
      dash: "alert-dash",
      outline: "alert-outline",
      soft: "alert-soft",
    },
  },
});
