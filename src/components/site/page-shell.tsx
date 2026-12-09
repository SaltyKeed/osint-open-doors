import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  title: ReactNode;
  intro?: ReactNode;
  /** "narrow" for a single column of reading (a lab), "wide" for a page with panels side by side, "full" for the results and their plan. */
  width?: "narrow" | "wide" | "full";
  children: ReactNode;
};

/** Frame of every page but the welcome screen: big title in Space Grotesk, intro, then the content. */
export function PageShell({ title, intro, width = "wide", children }: Props) {
  return (
    <main className={cn("mx-auto w-full px-6 pt-14 pb-24 md:px-12", { narrow: "max-w-[880px]", wide: "max-w-[1240px]", full: "max-w-[1520px]" }[width])}>
      <div className="mb-10 flex flex-col gap-4">
        <h1 className="font-display text-[44px] leading-[1.02] font-semibold tracking-[-0.03em] text-balance md:text-[56px]">
          {title}
        </h1>
        {intro && <p className="max-w-[760px] text-[20px] leading-[1.45] text-text-2 md:text-[22px]">{intro}</p>}
      </div>
      {children}
    </main>
  );
}
