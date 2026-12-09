"use client";

import { Info } from "lucide-react";
import { Popover } from "radix-ui";
import { SERVICES } from "@/shared/services";

/**
 * The « i » next to the consent: who receives the visitor's information, read from SERVICES, the list of the
 * consent (CLAUDE.md). Radix Popover gives the keyboard: Enter or Space opens, Escape closes and gives the
 * focus back to the button. No portal: the card stays inside the scaled stage, at the same scale.
 */
export function ServicesInfo({ disabled }: { disabled: boolean }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label="Qui reçoit tes infos ?"
          className="flex size-7 flex-none items-center justify-center rounded-full border border-line-strong text-accent-text outline-none transition-colors hover:border-accent-text hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-solid focus-visible:outline-accent-text disabled:opacity-50 data-[state=open]:border-accent-text data-[state=open]:bg-accent/15"
        >
          <Info aria-hidden="true" className="size-4" strokeWidth={2.4} />
        </button>
      </Popover.Trigger>
      <Popover.Content
        side="top"
        align="end"
        sideOffset={12}
        collisionPadding={24}
        aria-labelledby="services-info-title"
        className="z-20 w-[600px] rounded-xl border border-line-strong bg-[#0a0b0f] p-6 text-text shadow-[0_24px_60px_rgb(0_0_0/0.6)] outline-none"
      >
        <p id="services-info-title" className="font-display text-[20px] font-semibold">
          Qui reçoit tes infos ?
        </p>
        <ul className="mt-3 flex flex-col gap-1.5 text-[15px] leading-[1.4] text-text-2">
          {Object.entries(SERVICES).map(([id, service]) => (
            <li key={id} className="flex gap-2.5">
              <span aria-hidden="true" className="mt-[8px] size-1.5 flex-none rounded-full bg-accent-text" />
              <span>
                <span className="font-semibold text-text">{service.name}</span> : {service.receives.join(", ")}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px] leading-[1.4] text-muted">
          Les infos trouvées en route (email, pseudo, adresse d’un compte) partent aussi à ces services. Échap pour
          fermer.
        </p>
      </Popover.Content>
    </Popover.Root>
  );
}
