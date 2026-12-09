import { legendText } from "@/lib/validation";
import { cn } from "@/lib/utils";

/** « N pistes tracées depuis Neuchâtel », under the globe. Decorative echo of the form: not announced. */
export function LegendPill({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-3.5 rounded-full border border-line bg-black/72 py-3 pr-5 pl-3.5">
      <span
        className={cn(
          "flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 font-mono text-[17px] font-medium transition-colors duration-300",
          count ? "bg-accent text-white" : "bg-surface-2 text-muted",
        )}
      >
        {count}
      </span>
      <span className="text-[17px] text-text-soft">{legendText(count)}</span>
    </div>
  );
}
