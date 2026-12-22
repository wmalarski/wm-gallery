import { tv } from "tailwind-variants";

export const textareaRecipe = tv({
  base: "textarea w-full",
  defaultVariants: {
    size: "md",
  },
  variants: {
    color: {
      accent: "textarea-accent",
      error: "textarea-error",
      info: "textarea-info",
      neutral: "textarea-neutral",
      primary: "textarea-primary",
      secondary: "textarea-secondary",
      success: "textarea-success",
      warning: "textarea-warning",
    },
    size: {
      lg: "textarea-lg",
      md: "textarea-md",
      sm: "textarea-sm",
      xl: "textarea-xl",
      xs: "textarea-xs",
    },
    variant: {
      ghost: "textarea-ghost",
    },
  },
});
