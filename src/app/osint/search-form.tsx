"use client";

import type { FormEvent } from "react";
import { draftProblem, toInput, type Draft, type DraftProblem } from "@/app/_search/form";
import { searchView } from "@/app/_search/rounds";
import { useSearch, type SearchStatus } from "@/app/_search/search-provider";
import { Panel, PanelTitle } from "@/components/site/panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { fieldLabel, subtleBox } from "@/components/ui/styles";
import { cn } from "@/lib/utils";
import { SERVICES } from "@/shared/services";

// The patterns only help typing: the server decides what is valid (T8).
const FIELDS: readonly { name: Exclude<keyof Draft, "consent">; label: string; type: string; pattern?: string; title?: string }[] = [
  { name: "email", label: "Email", type: "email" },
  {
    name: "phone",
    label: "Téléphone",
    type: "tel",
    pattern: "[+0-9 .\\(\\)\\-]{10,20}",
    title: "Un numéro suisse, par exemple 079 123 45 67",
  },
  {
    name: "pseudo",
    label: "Pseudo",
    type: "text",
    pattern: "\\s*@?[A-Za-z0-9._\\-]{1,40}\\s*",
    title: "Lettres sans accent, chiffres, points, tirets, 40 caractères au plus",
  },
  { name: "firstName", label: "Prénom", type: "text" },
  { name: "lastName", label: "Nom", type: "text" },
];

const PROBLEMS: Record<DraftProblem, string> = {
  empty: "Remplis au moins une information.",
  name: "Remplis le prénom et le nom ensemble.",
  consent: "Coche la case pour continuer.",
};

function statusText(status: SearchStatus, found: number): string {
  switch (status) {
    case "idle":
      return "";
    case "running":
      return "Recherche en cours. Tu peux visiter un labo en attendant.";
    case "done":
      return `Recherche terminée : ${found} ${found > 1 ? "informations trouvées" : "information trouvée"}. Regarde ta piste plus bas.`;
    case "refused":
      return "Une information n'est pas valide. Vérifie l'email, le téléphone suisse et le pseudo.";
    case "failed":
      return "Le serveur ne répond pas. Recommence.";
    case "interrupted":
      return "La recherche a été interrompue. Ce qui a été trouvé est gardé.";
  }
}

export function SearchForm() {
  const { draft, setDraft, status, events, start } = useSearch();
  const problem = draftProblem(draft);
  const running = status === "running";
  const found = searchView(events).findings.filter((f) => f.confidence === "confirmed" || f.confidence === "probable").length;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (problem === null && !running) start(toInput(draft));
  }

  const blocked = problem !== null || running;

  return (
    <Panel aria-labelledby="search-title">
      <form onSubmit={onSubmit} autoComplete="off" className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <PanelTitle id="search-title">Tes informations</PanelTitle>
          <p className="text-[18px] text-text-2">
            Remplis ce que tu veux. Plus tu donnes d&apos;informations, plus la recherche en trouve.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-[18px] gap-y-5 md:grid-cols-2">
          {FIELDS.map((field) => (
            <label key={field.name} className="flex min-w-0 flex-col gap-2">
              <span className={fieldLabel}>{field.label}</span>
              <Input
                name={field.name}
                type={field.type}
                pattern={field.pattern}
                title={field.title}
                value={draft[field.name]}
                onChange={(e) => setDraft({ ...draft, [field.name]: e.target.value })}
                autoComplete="off"
              />
            </label>
          ))}
        </div>

        <section aria-labelledby="services-title" className={cn(subtleBox, "flex flex-col gap-3 p-6")}>
          <h3 id="services-title" className="font-display text-[20px] font-semibold">
            Qui reçoit tes informations
          </h3>
          <ul className="grid grid-cols-1 gap-x-8 gap-y-1.5 text-[16px] text-text-2 md:grid-cols-2">
            {Object.entries(SERVICES).map(([id, service]) => (
              <li key={id} className="flex gap-2">
                <span aria-hidden="true" className="mt-[9px] size-1.5 shrink-0 rounded-full bg-accent-text" />
                <span>
                  <span className="font-semibold text-text">{service.name}</span> : {service.receives.join(", ")}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[15px] text-muted">
            Les informations trouvées en route (email, pseudo, adresse d&apos;un compte) partent aussi à ces services. Les
            photos des comptes se chargent depuis leurs sites.
          </p>
        </section>

        {/* A label next to the box and not around it: inside a form, Radix sends a second click through a hidden
            input, and a wrapping label would turn it into a second toggle (the box would never stay checked). */}
        <div className="flex items-start gap-3.5 text-[17px] leading-[1.45] text-text-2">
          <Checkbox
            id="search-consent"
            checked={draft.consent}
            onCheckedChange={(checked) => setDraft({ ...draft, consent: checked === true })}
            className="mt-0.5"
          />
          <label htmlFor="search-consent" className="cursor-pointer">
            Ces informations sont à moi et j&apos;accepte qu&apos;elles soient envoyées à ces services.
          </label>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-5">
            <Button
              type="submit"
              // aria-disabled and not disabled: the button keeps the focus, and Enter still says what is missing.
              aria-disabled={blocked || undefined}
              aria-describedby="search-problem"
              variant={running ? "primary-busy" : problem !== null ? "primary-off" : "primary"}
            >
              {running ? "Recherche en cours…" : "Lancer la recherche"}
            </Button>
            <p id="search-problem" className="text-[16px] text-danger">
              {problem && !running ? PROBLEMS[problem] : ""}
            </p>
          </div>
          <p role="status" className="text-[17px] text-accent-soft">
            {statusText(status, found)}
          </p>
        </div>
      </form>
    </Panel>
  );
}
