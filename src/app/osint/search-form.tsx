"use client";

import type { FormEvent } from "react";
import { draftProblem, toInput, type Draft, type DraftProblem } from "@/app/_search/form";
import { searchView } from "@/app/_search/rounds";
import { useSearch, type SearchStatus } from "@/app/_search/search-provider";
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

  return (
    <form onSubmit={onSubmit} autoComplete="off" className="space-y-6">
      <p>Remplis ce que tu veux. Plus tu donnes d&apos;informations, plus la recherche en trouve.</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <label key={field.name} className="flex min-w-0 flex-col gap-1">
            {field.label}
            <input
              name={field.name}
              type={field.type}
              pattern={field.pattern}
              title={field.title}
              value={draft[field.name]}
              onChange={(e) => setDraft({ ...draft, [field.name]: e.target.value })}
              autoComplete="off"
              className="w-full rounded border border-zinc-400 px-3 py-2"
            />
          </label>
        ))}
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">Qui reçoit tes informations</h2>
        <ul className="list-inside list-disc">
          {Object.entries(SERVICES).map(([id, service]) => (
            <li key={id}>
              {service.name} : {service.receives.join(", ")}
            </li>
          ))}
        </ul>
        <p>Les informations trouvées en route (email, pseudo, adresse d&apos;un compte) partent aussi à ces services.</p>
        <p>Les photos des comptes se chargent depuis leurs sites.</p>
      </section>

      <label className="flex items-start gap-3">
        <input
          name="consent"
          type="checkbox"
          checked={draft.consent}
          onChange={(e) => setDraft({ ...draft, consent: e.target.checked })}
          autoComplete="off"
          className="mt-1"
        />
        <span>Ces informations sont à moi et j&apos;accepte qu&apos;elles soient envoyées à ces services.</span>
      </label>

      <div className="space-y-2">
        <button
          type="submit"
          disabled={problem !== null}
          // Not disabled while running: a disabled button loses the focus, and onSubmit ignores it anyway.
          aria-disabled={running || undefined}
          aria-describedby="search-problem"
          className="rounded bg-zinc-900 px-4 py-2 text-white disabled:opacity-50 aria-disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Lancer la recherche
        </button>
        <p id="search-problem">{problem && !running ? PROBLEMS[problem] : ""}</p>
        <p role="status">{statusText(status, found)}</p>
      </div>
    </form>
  );
}
