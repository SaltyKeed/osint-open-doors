"use client";

import type { ReactNode } from "react";
import type { Finding } from "@/server/domain/finding";
import { isWebAddress } from "@/shared/masking";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { textLink } from "@/components/ui/styles";
import { cn } from "@/lib/utils";
import type { Card } from "./cards";
import { searchView } from "./rounds";
import { useSearch } from "./search-provider";

/** The cards of the visitor, not masked: only the visitor can recognize them (T9, T13). Used by /dev. */
export function CardsToConfirm({ button }: { button: string }): ReactNode {
  const { status, events, continueSearch } = useSearch();
  const { cards } = searchView(events);
  if (status !== "done" || cards.length === 0) return null;

  return (
    <fieldset className="relative flex flex-col gap-3 rounded-panel border border-line bg-panel p-6 shadow-[var(--shadow-panel)] md:p-10">
      <legend className="float-left mb-3 w-full font-display text-[24px] leading-[1.25] font-semibold md:text-[28px]">
        Ces comptes ou fiches sont peut-être à toi. Coche les tiens, puis continue.
      </legend>
      {cards.map((card, index) => (
        <CardLine key={card.key} card={card} id={`card-${index}`} />
      ))}
      <Button
        type="button"
        className="mt-3 self-start"
        onClick={() => {
          // This button disappears while the round runs: the focus goes to the trail, when the page has one.
          document.getElementById("trail-title")?.focus();
          continueSearch();
        }}
      >
        {button}
      </Button>
    </fieldset>
  );
}

/** One card with its checkbox: an account, a web page, a breach or a directory entry. Shared by /dev and the welcome screen. */
export function CardLine({ card, id }: { card: Card; id: string }): ReactNode {
  const { ticked, toggle } = useSearch();
  // An account (F2) or a web page found by a dork (G1, G3, I3...): both show an address to open.
  const account = card.findings.find((f) => f.field === "F2" || f.page);
  const valueOf = (field: Finding["field"]) => card.findings.find((f) => f.field === field)?.value;
  return (
    // The label sits beside the box, not around it: the same pattern as the consent of the forms.
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border border-line bg-[#0a0b0f] px-5 py-4 text-[17px] transition-colors",
        "hover:border-line-strong has-[[data-state=checked]]:border-accent has-[[data-state=checked]]:bg-accent/8",
      )}
    >
      <Checkbox id={id} checked={ticked.has(card.key)} onCheckedChange={() => toggle(card.key)} />
      <label htmlFor={id} className="flex min-w-0 cursor-pointer flex-wrap items-center gap-3">
        {account ? (
          <>
            {account.profile?.photo && (
              // A plain <img>: the photo comes from a site we do not know in advance, so next/image cannot be
              // configured for it. No referrer: the address of the account page is not sent to the image host (T10).
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={account.profile.photo}
                alt={account.profile.name ?? "Photo du compte"}
                width={48}
                height={48}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="h-12 w-12 rounded-lg border border-line object-cover"
              />
            )}
            {account.profile?.name && <span className="font-semibold">{account.profile.name}</span>}
            {account.page && <span className="font-semibold">{account.page.title}</span>}
            {isWebAddress(account.value) ? (
              <a
                href={account.value}
                target="_blank"
                rel="noreferrer"
                className={cn(textLink, "font-mono text-[15px] break-all")}
              >
                {account.value}
              </a>
            ) : (
              <span className="font-mono text-[15px] text-text-2">{account.value}</span>
            )}
          </>
        ) : valueOf("H1") ? (
          // A breach found by the pseudo (T29): its name and year, nothing about a person.
          <>
            <span className="font-semibold">{valueOf("H1")}</span>
            {card.findings[0]?.breach?.year && <span className="text-text-2">{card.findings[0].breach.year}</span>}
          </>
        ) : (
          <>
            <span className="font-semibold">{valueOf("A1")}</span>
            {valueOf("B3") && <span className="text-text-2">{valueOf("B3")}</span>}
            {valueOf("C1") && !valueOf("B3") && <span className="text-text-2">{valueOf("C1")}</span>}
          </>
        )}
      </label>
    </div>
  );
}
