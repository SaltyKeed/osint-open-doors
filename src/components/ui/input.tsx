import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui input, adapted to the tokens of globals.css: the field of the welcome screen (54 px, JetBrains Mono).
function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-[54px] w-full min-w-0 rounded-field border border-line-input bg-input px-4 font-mono text-[17px] text-text outline-none",
        "transition-[border-color,box-shadow] duration-150 placeholder:text-placeholder",
        "focus:border-accent focus:shadow-[var(--ring-focus)]",
        "aria-invalid:border-danger aria-invalid:focus:shadow-[var(--ring-error)] disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
