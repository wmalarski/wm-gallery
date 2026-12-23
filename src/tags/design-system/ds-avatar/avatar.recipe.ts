import { tv } from "tailwind-variants";

export const avatarRecipe = tv({
  base: "avatar",
  defaultVariants: {
    size: "md",
  },
  variants: {
    size: {
      lg: "w-16 h-16",
      md: "w-12 h-12",
      sm: "w-10 h-10",
      xl: "w-24 h-24",
      xs: "w-8 h-8",
    },
    status: {
      offline: "avatar-offline",
      online: "avatar-online",
    },
  },
});
