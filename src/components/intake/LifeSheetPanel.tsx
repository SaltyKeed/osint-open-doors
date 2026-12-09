"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { searchView } from "@/app/_search/rounds";
import { useSearch, type SearchStatus } from "@/app/_search/search-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { maskLead, sheetCounts, toSearch, type SheetBlock } from "@/lib/intake-search";
import { fieldsOf } from "@/lib/globe-arcs";
import type { FieldValues } from "@/lib/validation";
import type { SentField } from "@/shared/services";
import { cn } from "@/lib/utils";

const TYPE_LABELS: Record<SentField, string> = {
  email: "Email",
  tel: "Téléphone",
  pseudo: "Pseudo",
  nom: "Nom",
};

const BLOCKS: readonly { key: SheetBlock; title: string }[] = [
  { key: "identity", title: "Identité" },
  { key: "accounts", title: "Comptes et pseudos" },
  { key: "breaches", title: "Fuites de données" },
  { key: "web", title: "Traces sur le web" },
];

/** Same texts as the /osint form, so the two screens say the same thing. */
function statusText(status: SearchStatus, found: number): string {
  switch (status) {
    case "running":
      return "Recherche en cours dans les sources publiques…";
    // The panel shows only after start(): "idle" here means the search was lost (page rebuilt by the dev
    // server, for example). Saying "en cours" would make the visitor wait forever.
    case "idle":
      return "La recherche n'a pas démarré. Efface et recommence.";
    case "done":
      return `Recherche terminée : ${found} ${found > 1 ? "informations trouvées" : "information trouvée"}.`;
    case "refused":
      return "Une information n'est pas valide. Vérifie l'email, le téléphone suisse et le pseudo.";
    case "failed":
      return "Le serveur ne répond pas. Efface et recommence.";
    case "interrupted":
      return "La recherche a été interrompue. Ce qui a été trouvé est gardé.";
  }
}

type Props = {
  values: FieldValues;
  onErase(): void;
};

/**
 * The life sheet, in the same panel after the launch. It follows the real search of the layout (SearchProvider):
 * status, and what was found in four categories. The detailed trail and the action plan stay on /osint.
 */
export function LifeSheetPanel({ values, onErase }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { status, events } = useSearch();
  const { findings } = searchView(events);
  const counts = sheetCounts(findings);
  const found = findings.filter((f) => f.confidence === "confirmed" || f.confidence === "probable").length;
  const sent = toSearch(values).input;
  const running = status === "running";
  const ended = !running;

  // What was really sent, one line per lead: the first and last name share one, as the engine reads them.
  const leads = [...fieldsOf(sent)];
  const leadValue = (field: SentField) =>
    field === "nom" ? maskLead("nom", `${values.prenom} ${values.nom}`) : maskLead(field, values[field]);

  // The form, and the button that had the focus, are gone: the focus moves to the title of what replaced them.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  function leadStatus(): { text: string; tone: "active" | "done" | "muted" } {
    if (running) return { text: "Analyse en cours", tone: "active" };
    if (status === "done" || status === "interrupted") return { text: "Analysé", tone: "done" };
    return { text: "Pas analysé", tone: "muted" };
  }

  return (
    <div className="flex h-full flex-col gap-6 px-10 pt-[26px] pb-[30px]">
      <div className="flex flex-col gap-1.5">
        <h2 ref={heading} tabIndex={-1} className="font-display text-[30px] font-semibold tracking-[-0.015em] outline-none">
          Ta fiche de vie
        </h2>
        <p
          aria-live="polite"
          className={cn("text-[17px]", status === "refused" || status === "failed" || status === "idle" ? "text-danger" : running ? "text-muted" : "text-accent-soft")}
        >
          {statusText(status, found)}
        </p>
      </div>

      <ul aria-label="Points de départ" className="flex flex-col overflow-hidden rounded-xl border border-line">
        {leads.map((id) => {
          const lead = leadStatus();
          return (
            <li
              key={id}
              className="grid h-[54px] grid-cols-[120px_1fr_auto] items-center gap-4 border-b border-[#14171c] px-[18px] last:border-b-0"
            >
              <span className="text-[15px] text-muted">{TYPE_LABELS[id]}</span>
              <span className="min-w-0 truncate font-mono text-[16px]">{leadValue(id)}</span>
              <span
                className={cn(
                  "flex items-center gap-2 text-[15px]",
                  lead.tone === "active" && "text-accent-text",
                  lead.tone === "done" && "text-accent-soft",
                  lead.tone === "muted" && "text-muted",
                )}
              >
                <span aria-hidden="true" className={cn("size-1.5 rounded-full bg-current", lead.tone === "active" && "animate-pulse")} />
                {lead.text}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="grid grid-cols-2 gap-3.5">
        {BLOCKS.map(({ key, title }) => {
          const count = counts[key];
          return (
            <div key={key} className="flex min-h-[102px] flex-col gap-3 rounded-xl border border-line bg-[#0a0b0f] p-5">
              <span className="text-[17px] font-semibold">{title}</span>
              {count > 0 ? (
                <span className="text-[16px] text-accent-soft">
                  <span className="font-mono text-[22px] font-medium text-text">{count}</span>{" "}
                  {count > 1 ? "informations trouvées" : "information trouvée"}
                </span>
              ) : ended ? (
                <span className="text-[16px] text-muted">Rien de public trouvé ici.</span>
              ) : (
                <>
                  <span aria-hidden="true" className="h-2 w-4/5 animate-pulse rounded bg-skeleton" />
                  <span aria-hidden="true" className="h-2 w-[55%] animate-pulse rounded bg-skeleton" />
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex items-center gap-[18px]">
          {/* The full trail, the cards to confirm and the action plan are on /osint, with the same search. */}
          <Link href="/osint" className={buttonVariants({ variant: "primary", size: "lg" })}>
            Voir ma piste détaillée
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.4} />
          </Link>
          <Button type="button" variant="ghost" size="md" onClick={onErase} aria-describedby="sheet-erase-help">
            Effacer et terminer
          </Button>
        </div>
        <span id="sheet-erase-help" className="text-[16px] text-muted">
          « Effacer et terminer » efface tout de la mémoire et revient à l’accueil.
        </span>
      </div>
    </div>
  );
}
