"use client";

import { type FormEvent, useState } from "react";
import type { SourceReport } from "@/server/dev/inspect-sources";
import type { SourceField } from "@/server/domain/source";

interface SourceInfo {
  id: string;
  accepts: string[];
}

interface Result {
  query: unknown;
  reports: SourceReport[];
}

export const FIELDS = [
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Téléphone", type: "tel" },
  { name: "pseudo", label: "Pseudo", type: "text" },
  { name: "firstName", label: "Prénom", type: "text" },
  { name: "lastName", label: "Nom", type: "text" },
] as const;

const STATUS_STYLE: Record<SourceReport["status"], string> = {
  ok: "bg-accent/15 text-accent-soft",
  error: "bg-danger/15 text-danger",
  skipped: "bg-surface-2 text-label",
};

const COLUMNS = ["Fiche", "Champ", "Valeur", "Détails", "Nouveaux identifiants"];

export function DevConsole({ sources }: { sources: SourceInfo[] }) {
  const [selected, setSelected] = useState(() => new Set(sources.map((s) => s.id)));
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // Empty fields are left out: the schema refuses an empty string.
    const body: Record<string, unknown> = { consent: form.get("consent") === "on", sources: [...selected] };
    for (const field of FIELDS) {
      const value = String(form.get(field.name) ?? "").trim();
      if (value) body[field.name] = value;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch("/api/dev/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) setError(`HTTP ${response.status} : ${JSON.stringify(data)}`);
      else setResult(data);
    } catch {
      setError("Le serveur ne répond pas.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-6">
      <header>
        <h2 className="font-display text-[24px] font-semibold">Sources une par une</h2>
        <p className="text-label">
          Outil de développement, disponible uniquement avec <code>npm run dev</code>. Rien n&apos;est
          enregistré : recharger la page efface tout.
        </p>
      </header>

      <form onSubmit={onSubmit} className="space-y-4 rounded-panel border border-line bg-panel p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <label key={field.name} className="flex flex-col gap-1">
              {field.label}
              <input
                name={field.name}
                type={field.type}
                autoComplete="off"
                className="rounded-field border border-line-input bg-input px-3 py-2 font-mono text-text outline-none focus:border-accent focus:shadow-[var(--ring-focus)]"
              />
            </label>
          ))}
        </div>

        <fieldset className="space-y-1">
          <legend className="font-medium">Sources</legend>
          {sources.length === 0 && <p>Aucune source dans le registre.</p>}
          {sources.map((s) => (
            <label key={s.id} className="flex items-center gap-2">
              <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)} />
              <span className="font-mono">{s.id}</span>
              <span className="text-label">(accepte : {s.accepts.join(", ")})</span>
            </label>
          ))}
        </fieldset>

        <label className="flex items-center gap-2">
          <input type="checkbox" name="consent" defaultChecked />
          Consentement (le schéma refuse la recherche sans)
        </label>

        <button
          type="submit"
          disabled={loading || selected.size === 0}
          className="rounded-button border border-line-strong bg-surface-2 px-5 py-2.5 font-semibold text-text hover:border-placeholder disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-3 focus-visible:outline-accent-text"
        >
          {loading ? "Recherche en cours…" : "Lancer la recherche"}
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-field border border-danger/50 bg-danger/10 p-3 text-text">
          {error}
        </p>
      )}

      {result && (
        <section className="space-y-4" aria-live="polite">
          <details className="rounded-panel border border-line bg-panel p-3">
            <summary className="cursor-pointer font-medium">Requête normalisée par le schéma</summary>
            <pre className="mt-2 overflow-auto text-xs">{JSON.stringify(result.query, null, 2)}</pre>
          </details>
          {result.reports.map((report) => (
            <SourceBlock key={`${report.id}-${report.input}`} report={report} />
          ))}
        </section>
      )}
    </section>
  );
}

function details(field: SourceField): string {
  const b = field.breach;
  if (b) {
    const records = b.records?.toLocaleString("fr-CH") ?? "?";
    return `${b.domain ?? "-"}, ${b.year ?? "-"}, ${b.dataTypes.join(" ")}, ${records} comptes, ${b.verified ? "vérifiée" : "non vérifiée"}`;
  }
  const i = field.infection;
  if (i) return `${i.date ?? "date ?"}, ${i.operatingSystem ?? "système ?"}, ${i.stolenCredentials ?? "?"} identifiants volés`;
  if (field.page) return field.page.title;
  return "-";
}

function SourceBlock({ report }: { report: SourceReport }) {
  return (
    <article className="space-y-3 rounded-panel border border-line bg-panel p-4">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="font-mono text-base font-semibold">
          {report.id}
          {report.input && <span className="font-normal text-label"> ← {report.input}</span>}
        </h2>
        <span className={`rounded px-2 py-0.5 text-xs ${STATUS_STYLE[report.status]}`}>{report.status}</span>
        <span className="text-label">{report.durationMs} ms</span>
        {report.message && <span className="text-text-2">{report.message}</span>}
      </header>

      {report.status === "ok" && (
        <>
          <div>
            <h3 className="font-medium">Résultat mappé : {report.records.length} fiche(s)</h3>
            {report.records.length > 0 && (
              <div className="mt-2 max-h-96 overflow-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-surface-2 text-text">
                    <tr>
                      {COLUMNS.map((column) => (
                        <th key={column} className="border-b border-line px-2 py-1">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.records.flatMap((record, r) =>
                      record.fields.map((field, f) => (
                        <tr key={`${r}-${f}`} className="border-b border-line-soft">
                          <td className="px-2 py-1">
                            {r + 1}
                            {record.about === "relative" && " (proche)"}
                          </td>
                          <td className="px-2 py-1 font-mono">{field.field}</td>
                          <td className="px-2 py-1">{field.value}</td>
                          <td className="px-2 py-1">{details(field)}</td>
                          <td className="px-2 py-1">
                            {record.identifiers.map((i) => `${i.type}:${i.value}`).join(", ") || "-"}
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <details>
            <summary className="cursor-pointer font-medium">
              Champs ignorés par le schéma : {report.ignoredFields.length}
            </summary>
            <ul className="mt-2 list-inside list-disc font-mono text-xs">
              {report.ignoredFields.map((path) => (
                <li key={path}>{path}</li>
              ))}
            </ul>
          </details>

          <details>
            <summary className="cursor-pointer font-medium">Réponse brute de l&apos;API</summary>
            <pre className="mt-2 max-h-[32rem] overflow-auto rounded-field border border-line bg-[#0a0b0f] p-3 text-xs text-text-2">
              {JSON.stringify(report.raw, null, 2)}
            </pre>
          </details>
        </>
      )}
    </article>
  );
}
