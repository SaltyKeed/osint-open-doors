"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { cardGroups, type Card, type CardGroupId } from "@/app/_search/cards";
import { CardLine } from "@/app/_search/cards-to-confirm";
import { useSearch } from "@/app/_search/search-provider";
import { SourceCredits } from "@/app/_search/source-credits";
import { Button } from "@/components/ui/button";

const GROUP_TITLES: Record<CardGroupId, string> = {
  directory: "Dans l’annuaire : coche la tienne si elle y est",
  pages: "Pages web",
  accounts: "Comptes trouvés avec ton pseudo",
  breaches: "Fuites qui contiennent ton pseudo : as-tu eu un compte sur ce site ?",
};

/**
 * "Est-ce bien toi ?" (T24): the cards of the round, in the panel of the welcome screen, so the second round
 * starts where the visitor watches the globe. Not masked: only the visitor can recognize them (T9, T13).
 */
export function ConfirmPanel({ cards }: { cards: readonly Card[] }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { ticked, round, continueSearch, dropCards } = useSearch();
  const count = ticked.size;

  // The sheet that had the focus is gone: the focus moves to the title of what replaced it.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div className="flex h-full flex-col px-10 pt-[26px] pb-[30px]">
      <div className="flex flex-col gap-1.5">
        <h2 ref={heading} tabIndex={-1} className="font-display text-[30px] font-semibold tracking-[-0.015em] outline-none">
          {round > 1 ? "Nouveaux éléments trouvés" : "Est-ce bien toi ?"}
        </h2>
        <p className="text-[17px] leading-[1.45] text-text-2">
          On a trouvé {cards.length} {cards.length > 1 ? "éléments qui te ressemblent" : "élément qui te ressemble"}. Coche
          ceux qui sont à toi : l’enquête continue avec eux.
        </p>
      </div>

      <div className="mt-5 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-2">
        {cardGroups(cards).map((group) => (
          <fieldset key={group.id} className="flex min-w-0 flex-col gap-2.5">
            <legend className="mb-2.5 text-[16px] font-semibold text-label">
              {GROUP_TITLES[group.id]} ({group.cards.length})
            </legend>
            {group.cards.map((card, index) => (
              <CardLine key={card.key} card={card} id={`confirm-${group.id}-${index}`} />
            ))}
          </fieldset>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-line-soft pt-5">
        <p className="text-[16px] text-muted">En cochant, tu confirmes que ces éléments sont à toi.</p>
        <SourceCredits findings={cards.flatMap((card) => card.findings)} className="text-[14px] text-muted" />
        <div className="flex items-center gap-[18px]">
          <Button
            type="button"
            size="lg"
            variant={count === 0 ? "primary-off" : "primary"}
            aria-disabled={count === 0}
            aria-describedby="confirm-help"
            onClick={() => {
              if (count > 0) continueSearch();
            }}
          >
            Continuer l’enquête ({count} {count > 1 ? "cochés" : "coché"})
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.4} />
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={dropCards}>
            Aucun n’est à moi
          </Button>
        </div>
        <span id="confirm-help" className="text-[15px] text-muted">
          {count === 0 ? "Coche au moins un élément, ou passe avec « Aucun n’est à moi »." : " "}
        </span>
      </div>
    </div>
  );
}
