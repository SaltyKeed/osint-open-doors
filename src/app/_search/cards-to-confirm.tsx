"use client";

import type { ReactNode } from "react";
import type { Finding } from "@/server/domain/finding";
import { isWebAddress } from "@/shared/masking";
import { searchView } from "./rounds";
import { useSearch } from "./search-provider";

/** The cards of the visitor, not masked: only the visitor can recognize them (T9, T13). Shared by /osint and /dev. */
export function CardsToConfirm({ button }: { button: string }): ReactNode {
  const { status, events, ticked, toggle, continueSearch } = useSearch();
  const { cards } = searchView(events);
  if (status !== "done" || cards.length === 0) return null;

  return (
    <fieldset className="space-y-2 rounded border border-zinc-300 p-4">
      <legend className="font-medium">Ces comptes ou fiches sont peut-être à toi. Coche les tiens, puis continue.</legend>
      {cards.map((card) => {
        // An account (F2) or a web page found by a dork (G1, G3, I3...): both show an address to open.
        const account = card.findings.find((f) => f.field === "F2" || f.page);
        const valueOf = (field: Finding["field"]) => card.findings.find((f) => f.field === field)?.value;
        return (
          <label key={card.key} className="flex flex-wrap items-center gap-2">
            <input type="checkbox" checked={ticked.has(card.key)} onChange={() => toggle(card.key)} />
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
                    className="h-12 w-12 rounded object-cover"
                  />
                )}
                {account.profile?.name && <span className="font-medium">{account.profile.name}</span>}
                {account.page && <span className="font-medium">{account.page.title}</span>}
                {isWebAddress(account.value) ? (
                  <a href={account.value} target="_blank" rel="noreferrer" className="break-all text-blue-800 underline">
                    {account.value}
                  </a>
                ) : (
                  <span>{account.value}</span>
                )}
              </>
            ) : (
              <>
                <span className="font-medium">{valueOf("A1")}</span>
                {valueOf("B3") && <span>{valueOf("B3")}</span>}
                {valueOf("C1") && !valueOf("B3") && <span>{valueOf("C1")}</span>}
              </>
            )}
          </label>
        );
      })}
      <button
        type="button"
        onClick={() => {
          // This button disappears while the round runs: the focus goes to the trail, when the page has one.
          document.getElementById("trail-title")?.focus();
          continueSearch();
        }}
        className="rounded bg-zinc-900 px-4 py-2 text-white"
      >
        {button}
      </button>
    </fieldset>
  );
}
