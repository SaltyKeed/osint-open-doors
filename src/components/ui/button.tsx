import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

// shadcn/ui button, copied into the project and adapted to the tokens of globals.css (handoff).
// cva lists the variants in one place: a component picks "primary" or "ghost" instead of repeating classes.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-button font-sans outline-none select-none disabled:cursor-not-allowed disabled:opacity-50 transition-[background-color,color,box-shadow,border-color] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-3 focus-visible:outline-accent-text [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Blue, white bold text: 4:1 contrast, so only with large bold text (20 px, 700).
        primary: "bg-accent text-white shadow-[var(--shadow-button)] hover:bg-accent-hover",
        // aria-disabled and not disabled: the button stays in the tab order and Enter still explains what is missing.
        "primary-off": "cursor-not-allowed bg-surface-2 text-[#7c8391] shadow-none",
        // During the launch: light button, "Lancement…".
        "primary-busy": "cursor-progress bg-[#e8eef8] text-[#00142e] shadow-[0_10px_40px_rgb(0_123_255/0.35)]",
        ghost: "border border-line-strong bg-transparent text-text hover:border-placeholder",
        // Second action next to a primary one (Retour, Afficher, voir).
        secondary: "border border-line-strong bg-surface-2 text-text hover:border-placeholder hover:bg-[#1a1e26]",
      },
      size: {
        lg: "h-[62px] gap-3 px-[30px] text-[20px] font-bold",
        md: "h-[54px] gap-2 px-[22px] text-[17px] font-semibold",
        sm: "h-9 gap-1.5 rounded-lg px-3.5 text-[15px] font-semibold",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "lg",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
