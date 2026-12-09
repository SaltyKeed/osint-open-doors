import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Saisie", "Enquête", "Est-ce toi ?", "Résultats"] as const;

/** The 4 steps at the top of the panel (T24): input, investigation, the cards to confirm, then the results. */
export function Stepper({ active }: { active: 1 | 2 | 3 | 4 }) {
  return (
    <ol
      aria-label="Étapes"
      className="absolute inset-x-10 top-[30px] flex list-none items-center gap-3.5 border-b border-line-soft pb-[22px]"
    >
      {STEPS.map((label, index) => {
        const n = index + 1;
        const current = n === active;
        const done = n < active;
        const last = index === STEPS.length - 1;
        return (
          <li
            key={label}
            aria-current={current ? "step" : undefined}
            className={cn("flex items-center gap-2.5", last ? "flex-none" : "flex-auto")}
          >
            <span
              className={cn(
                "flex size-[30px] flex-none items-center justify-center rounded-full border text-[14px] font-semibold transition-colors duration-300",
                current && "border-accent bg-accent text-white",
                done && "border-accent/50 bg-accent/18 text-accent-text",
                !current && !done && "border-line-strong text-muted",
              )}
            >
              {done ? <Check aria-hidden="true" className="size-4" strokeWidth={3} /> : n}
            </span>
            <span className={cn("whitespace-nowrap text-[16px] font-medium", current ? "text-text" : "text-muted")}>
              {label}
              {done && <span className="sr-only"> (terminée)</span>}
            </span>
            {!last && <span aria-hidden="true" className="h-px min-w-4 flex-1 bg-[#1f232b]" />}
          </li>
        );
      })}
    </ol>
  );
}
