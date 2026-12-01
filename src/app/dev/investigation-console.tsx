"use client";

import type { FormEvent } from "react";
import { confirmCards } from "@/app/_search/cards";
import { EMPTY_DRAFT, toInput } from "@/app/_search/form";
import { searchView } from "@/app/_search/rounds";
import { useSearch, type SearchStatus } from "@/app/_search/search-provider";
import type { Finding } from "@/server/domain/finding";
import type { Identifier } from "@/server/domain/identifier";
import { summarize, type Urgency } from "@/shared/summary";
import { FIELDS } from "./dev-console";

const isWebAddress = (value: string) => /^https?:\/\//i.test(value);

const URGENCY_TITLES: Record<Urgency, string> = { urgent: "Urgent", important: "Important", review: "À revoir" };
const URGENCIES = Object.keys(URGENCY_TITLES) as Urgency[];

const pathText = (path: Identifier[]) => path.map((i) => `${i.type}:${i.value}`).join(" → ");

const ERRORS: Partial<Record<SearchStatus, string>> = {
  refused: "Saisie refusée par le serveur (400).",
  failed: "Le serveur ne répond pas ou renvoie une erreur.",
  interrupted: "Le flux s'est arrêté avant la fin ou est invalide.",
};

export function InvestigationConsole() {
  // The same search as the /osint page: one state for the whole site (T20).
  const { status, events, ticked, start, toggle, continueSearch } = useSearch();
  const loading = status === "running";
  const error = ERRORS[status];

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const draft = { ...EMPTY_DRAFT };
    for (const field of FIELDS) draft[field.name] = String(form.get(field.name) ?? "");
    // The console may send without consent, to check that the server refuses it.
    const consent = form.get("consent") === "on";
    start({ ...toInput(draft), consent: consent as true });
  }

  const leads = events.filter((e) => e.type === "lead");
  const answered = events.filter((e) => e.type === "source-done");
  const failed = events.filter((e) => e.type === "source-failed");
  const done = events.findLast((e) => e.type === "done");
  const { findings, cards, hidden } = searchView(events);

  // The summary is computed here, in the browser, on every finding of every round (T12). The cards the visitor
  // just ticked count as confirmed before the next round starts.
  const summary = summarize(confirmCards(findings, ticked, { dropOthers: false }));
  const filled = summary.fill.confirmed + summary.fill.probable;

  return (
    <section className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-4 rounded border border-zinc-300 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <label key={field.name} className="flex flex-col gap-1">
              {field.label}
              <input
                name={field.name}
                type={field.type}
                autoComplete="off"
                className="rounded border border-zinc-400 px-2 py-1"
              />
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="consent" defaultChecked />
          Consentement (le schéma refuse la recherche sans)
        </label>
        <button type="submit" disabled={loading} className="rounded bg-zinc-900 px-4 py-2 text-white disabled:opacity-50">
          {loading ? "Enquête en cours…" : "Lancer l'enquête complète"}
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded bg-red-100 p-3 text-red-900">
          {error}
        </p>
      )}

      <div className="space-y-4" aria-live="polite">
        {leads.length > 0 && (
          <div>
            <h3 className="font-medium">Identifiants relancés</h3>
            <ul className="list-inside list-disc font-mono text-xs">
              {leads.map((lead, i) => (
                <li key={i}>
                  {lead.identifier.type}:{lead.identifier.value} ({lead.confidence}, {lead.source}) : {pathText(lead.path)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {events.length > 0 && (
          <div className="space-y-4">
            <div>
              <h3 className="font-medium">
                Fiche remplie : {filled} champs sur {summary.fill.total} (dont {summary.fill.probable} probables)
              </h3>
              <p>{Math.round((filled / summary.fill.total) * 100)} %</p>
            </div>

            <table className="border-collapse text-left text-xs">
              <thead className="bg-zinc-100 text-zinc-900">
                <tr>
                  {["Catégorie", "Confirmés", "Probables", "Total"].map((column) => (
                    <th key={column} className="border-b border-zinc-300 px-2 py-1">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.categories.map((category) => (
                  <tr key={category.code} className="border-b border-zinc-200">
                    <td className="px-2 py-1">
                      {category.code}. {category.label}
                    </td>
                    <td className="px-2 py-1">{category.confirmed}</td>
                    <td className="px-2 py-1">{category.probable}</td>
                    <td className="px-2 py-1">{category.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-2">
              <h3 className="font-medium">Plan d&apos;action</h3>
              {URGENCIES.map((urgency) => {
                const actions = summary.actions.filter((a) => a.urgency === urgency);
                if (actions.length === 0) return null;
                return (
                  <div key={urgency}>
                    <h4 className="font-medium">{URGENCY_TITLES[urgency]}</h4>
                    <ul className="list-inside list-disc">
                      {actions.map((action) => (
                        <li key={action.id}>
                          <span className="font-medium">{action.title}.</span> {action.detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              <div>
                <h4 className="font-medium">Ce qu&apos;un attaquant pourrait faire de plus</h4>
                <ul className="list-inside list-disc">
                  {summary.beyond.map((item) => (
                    <li key={item.title}>
                      <span className="font-medium">{item.title}.</span> {item.detail}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {findings.length > 0 && (
          <div className="overflow-auto">
            <h3 className="font-medium">Constats</h3>
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-zinc-100 text-zinc-900">
                <tr>
                  {["Champ", "Valeur", "Confiance", "Sources", "Chemin"].map((column) => (
                    <th key={column} className="border-b border-zinc-300 px-2 py-1">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {findings.map((finding, key) => (
                  <tr key={key} className="border-b border-zinc-200">
                    <td className="px-2 py-1 font-mono">{finding.field}</td>
                    <td className="px-2 py-1">{finding.value}</td>
                    <td className="px-2 py-1">{finding.confidence}</td>
                    <td className="px-2 py-1">{finding.sources.join(", ")}</td>
                    <td className="px-2 py-1 font-mono">{pathText(finding.path)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {answered.length > 0 && (
          <div>
            <h3 className="font-medium">Sources interrogées</h3>
            <ul className="list-inside list-disc font-mono text-xs">
              {answered.map((a, i) => (
                <li key={i}>
                  {a.source} ({a.identifier.type}:{a.identifier.value}) : {a.records} fiche(s)
                </li>
              ))}
            </ul>
          </div>
        )}

        {failed.length > 0 && (
          <div>
            <h3 className="font-medium">Sources en échec</h3>
            <ul className="list-inside list-disc font-mono text-xs">
              {failed.map((f, i) => (
                <li key={i}>
                  {f.source} ({f.reason}) : {f.identifier.type}:{f.identifier.value}
                </li>
              ))}
            </ul>
          </div>
        )}

        {findings.some((f) => f.sources.includes("searchch")) && (
          <p className="text-xs">Données d&apos;annuaire : search.ch, Swisscom Directories AG</p>
        )}

        {done && (
          <p>
            Enquête terminée. Fiches cachées : {hidden.possible} possible(s), {hidden.namesake} homonyme(s).
          </p>
        )}

        {done && !loading && cards.length > 0 && (
          <fieldset className="space-y-2 rounded border border-zinc-300 p-4">
            <legend className="font-medium">Ces fiches te correspondent peut-être. Lesquelles sont à toi ?</legend>
            {cards.map((card) => {
              // An account (F2) or a web page found by a dork (G1, G3, I3...): both show an address to open.
              const account = card.findings.find((f) => f.field === "F2" || f.page);
              const valueOf = (field: Finding["field"]) => card.findings.find((f) => f.field === field)?.value;
              return (
                <label key={card.key} className="flex items-center gap-2">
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
                        <a href={account.value} target="_blank" rel="noreferrer" className="text-blue-800 underline">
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
              onClick={continueSearch}
              className="rounded bg-zinc-900 px-4 py-2 text-white"
            >
              Continuer l&apos;enquête
            </button>
          </fieldset>
        )}
      </div>
    </section>
  );
}
