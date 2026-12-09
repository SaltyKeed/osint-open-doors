"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { searchView } from "@/app/_search/rounds";
import { useSearch, type SearchStatus } from "@/app/_search/search-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { fieldsOf } from "@/lib/globe-arcs";
import { fromDraft, maskLead, toSearch } from "@/lib/intake-search";
import { cn } from "@/lib/utils";
import type { SentField } from "@/shared/services";
import { themeView } from "@/shared/themes";

const TYPE_LABELS: Record<SentField, string> = {
  email: "Email",
  tel: "Téléphone",
  pseudo: "Pseudo",
  nom: "Nom",
};

const roundName = (round: number) => (round === 2 ? "Deuxième tour" : `Tour ${round}`);
const informations = (n: number) => `${n} ${n > 1 ? "informations" : "information"}`;

function statusText(status: SearchStatus, round: number, found: number): string {
  switch (status) {
    case "running":
      return round > 1 ? "On suit ce que tu as reconnu." : "Recherche en cours dans les sources publiques…";
    // The panel shows only after start(): "idle" here means the search was lost (page rebuilt by the dev
    // server, for example). Saying "en cours" would make the visitor wait forever.
    case "idle":
      return "La recherche n'a pas démarré. Efface et recommence.";
    case "done":
      return `${informations(found)} publiques sur toi.`;
    // The screen goes back to the form on "refused": this text is only a fallback.
    case "refused":
      return "Une information n'est pas valide. Efface et recommence.";
    case "failed":
      return "Le serveur ne répond pas.";
    case "interrupted":
      return "Recherche coupée : on montre ce qui a été trouvé.";
  }
}

/**
 * The life sheet, in the panel of the welcome screen (T24): the round in progress, then "Ta fiche est prête"
 * with a summary by theme. The results and the action plan are on /osint, once the investigation is over.
 * The values come from the draft of the SearchProvider, so the panel is the same when the visitor comes back
 * from a lab.
 */
export function LifeSheetPanel({ onErase }: { onErase(): void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { status, events, draft, round, roundStart, recognized, retry } = useSearch();
  const running = status === "running";
  const themes = themeView(searchView(events).findings);
  // What the round brought: the same view before the round, the ticked cards already confirmed in it.
  const before = round > 1 ? themeView(searchView(events.slice(0, roundStart)).findings) : null;
  const added = (index: number) => (before ? themes[index]!.findings.length - before[index]!.findings.length : 0);
  const found = themes.reduce((sum, theme) => sum + theme.findings.length, 0);
  const addedTotal = themes.reduce((sum, _, index) => sum + added(index), 0);

  const values = fromDraft(draft);
  const leads = [...fieldsOf(toSearch(values).input)];
  const leadValue = (field: SentField) =>
    field === "nom" ? maskLead("nom", `${values.prenom} ${values.nom}`) : maskLead(field, values[field]);

  // The form, and the button that had the focus, are gone: the focus moves to the title of what replaced them.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  const title = running ? (round > 1 ? `${roundName(round)} en cours` : "Ta fiche de vie") : "Ta fiche est prête";
  const lead = running
    ? { text: "Analyse en cours", tone: "active" as const }
    : status === "done" || status === "interrupted"
      ? { text: "Analysé", tone: "done" as const }
      : { text: "Pas analysé", tone: "muted" as const };

  return (
    <div className="flex h-full flex-col gap-5 px-10 pt-[26px] pb-[30px]">
      <div className="flex flex-col gap-1.5">
        <h2 ref={heading} tabIndex={-1} className="font-display text-[30px] font-semibold tracking-[-0.015em] outline-none">
          {title}
        </h2>
        <p
          aria-live="polite"
          className={cn(
            "text-[17px]",
            status === "refused" || status === "failed" || status === "idle" ? "text-danger" : running ? "text-muted" : "text-accent-soft",
          )}
        >
          {statusText(status, round, found)}
        </p>
        {round > 1 && !running && (
          <p className="text-[17px] text-text-2">
            {addedTotal > 0
              ? `${roundName(round)} : +${informations(addedTotal)}.`
              : `Rien de plus au ${roundName(round).toLowerCase()}. Ce que tu as reconnu (${recognized}) compte dans ta fiche.`}
          </p>
        )}
      </div>

      <ul aria-label="Points de départ" className="flex flex-col overflow-hidden rounded-xl border border-line">
        {leads.map((id) => (
          <li
            key={id}
            className="grid h-[50px] grid-cols-[120px_1fr_auto] items-center gap-4 border-b border-[#14171c] px-[18px] last:border-b-0"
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
        ))}
      </ul>

      <ul aria-label="Ce qu'on a trouvé, par thème" className="grid grid-cols-2 gap-3">
        {themes.map((theme, index) => {
          const count = theme.findings.length;
          const plus = added(index);
          return (
            <li key={theme.id} className="flex min-h-[86px] flex-col gap-2 rounded-xl border border-line bg-[#0a0b0f] px-5 py-4">
              <span className="text-[16px] font-semibold">{theme.title}</span>
              {count > 0 ? (
                <span className="text-[15px] text-accent-soft">
                  <span className="font-mono text-[22px] font-medium text-text">{count}</span> trouvé{count > 1 ? "s" : ""}
                  {plus > 0 && <span className="ml-2 font-semibold text-accent-text">+{plus}</span>}
                </span>
              ) : running ? (
                <span aria-hidden="true" className="h-2 w-4/5 animate-pulse rounded bg-skeleton" />
              ) : (
                <span className="text-[15px] text-muted">Rien de public trouvé.</span>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex items-center gap-[18px]">
        {status === "failed" ? (
          <Button type="button" size="lg" onClick={retry}>
            Réessayer
          </Button>
        ) : (
          !running && (
            <Link href="/osint" className={buttonVariants({ variant: "primary", size: "lg" })}>
              Voir mes résultats
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.4} />
            </Link>
          )
        )}
        {/* "Effacer et terminer": a full page load, as the menu does everywhere else (T19). */}
        <Button type="button" variant="ghost" size="md" onClick={onErase}>
          Effacer et terminer
        </Button>
      </div>
    </div>
  );
}
