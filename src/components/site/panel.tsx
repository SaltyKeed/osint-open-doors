import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The panel of the handoff: dark card, thin border, blue line on its top edge, very soft blue shadow. */
export function Panel({ className, children, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn("relative rounded-panel border border-line bg-panel p-6 shadow-[var(--shadow-panel)] md:p-10", className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 -top-px h-px bg-[linear-gradient(90deg,transparent,#2b6fd1,transparent)]"
      />
      {children}
    </section>
  );
}

/** Title of a panel, the size of « Tes informations » on the welcome screen. */
export function PanelTitle({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("font-display text-[28px] font-semibold tracking-[-0.015em] md:text-[30px]", className)} {...props} />;
}
