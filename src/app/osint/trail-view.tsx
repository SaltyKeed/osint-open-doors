"use client";

import type { ReactNode } from "react";
import { confirmCards } from "@/app/_search/cards";
import { CardsToConfirm } from "@/app/_search/cards-to-confirm";
import { searchView } from "@/app/_search/rounds";
import { useSearch } from "@/app/_search/search-provider";
import type { Identifier, IdentifierType } from "@/server/domain/identifier";
import type { FieldCode } from "@/shared/fiche-fields";
import { maskValue } from "@/shared/masking";
import { SERVICES } from "@/shared/services";
import { summarize, type Action } from "@/shared/summary";
import { buildTrail, type TrailBranch, type TrailSource } from "@/shared/trail";
import { MaskedValue } from "./masked-value";
import { LabLink, NextSteps } from "./next-steps";

const TITLES: Partial<Record<IdentifierType, string>> = {
  EMAIL: "Ton email",
  TEL: "Ton téléphone",
  PSEUDO: "Ton pseudo",
  NOM: "Ton nom",
};

// The field whose mask fits each kind of identifier.
const MASK_FIELD: Partial<Record<IdentifierType, FieldCode>> = { EMAIL: "B1", TEL: "B2", PSEUDO: "F1", NOM: "A1", PROFIL: "F2" };

// Above this many findings, a line is folded (spec, lot 3).
const FOLD_AFTER = 5;

const maskIdentifier = (identifier: Identifier) => maskValue(MASK_FIELD[identifier.type] ?? "J1", identifier.value);
const sourceName = (id: string) => SERVICES[id]?.short ?? id;
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function statusText(line: TrailSource): string {
  switch (line.status) {
    case "found": {
      const fields = new Set(line.findings.map((f) => f.field));
      if (line.findings.length === 0) return "une piste, suivie plus bas";
      if (fields.size === 1 && fields.has("H1")) return plural(line.findings.length, "fuite", "fuites");
      if (fields.size === 1 && fields.has("F2")) return plural(line.findings.length, "compte", "comptes");
      return plural(line.findings.length, "résultat", "résultats");
    }
    case "to_confirm":
      return `${line.cards} à confirmer plus bas`;
    case "same":
      return "résultats déjà montrés sur une autre ligne";
    case "nothing":
      // The profile page answered, but nothing could be read on it.
      return line.source === "profile-page" ? "rien lu" : "rien trouvé";
    case "uncertain":
      return "des résultats incertains, pas montrés";
    case "error":
      return "indisponible";
    case "quota":
      return "limite atteinte";
  }
}

function SourceLine({ line, actions }: { line: TrailSource; actions: readonly Action[] }) {
  const fields = new Set(line.findings.map((f) => f.field));
  const todo = actions.filter((a) => fields.has(a.field));
  const values = (
    <ul className="space-y-1 pl-4">
      {line.findings.map((finding) => (
        <li key={`${finding.field}:${finding.value}`}>
          <MaskedValue finding={finding} />
          {finding.sources.length > 1 && (
            <span className="text-sm">
              {" "}
              (aussi : {finding.sources.filter((s) => s !== line.source).map(sourceName).join(", ")})
            </span>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <li className="space-y-1">
      <p>
        <span className="font-medium">{sourceName(line.source)}</span> : {statusText(line)}
      </p>
      {line.findings.length > FOLD_AFTER ? (
        <details>
          <summary className="cursor-pointer">Voir les {line.findings.length} résultats</summary>
          {values}
        </details>
      ) : (
        line.findings.length > 0 && values
      )}
      {todo.map((action) => (
        <p key={action.id} className="pl-4">
          <span className="font-medium">À faire : {action.title}.</span> {action.detail} <LabLink slug={action.lab} />
        </p>
      ))}
    </li>
  );
}

function Branch({ branch, actions }: { branch: TrailBranch; actions: readonly Action[] }) {
  return (
    <ul className="space-y-3">
      {branch.searches.map((search) => (
        <li key={`${search.identifier.type}:${search.identifier.value}`} className="space-y-1">
          {search.foundBy !== undefined && (
            <p>
              Trouvé par {sourceName(search.foundBy)} : <span className="break-all">{maskIdentifier(search.identifier)}</span>
            </p>
          )}
          <ul className="space-y-2 border-l-2 border-zinc-300 pl-4">
            {search.sources.map((line) => (
              <SourceLine key={line.source} line={line} actions={actions} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** The trail of the visitor: one branch per input, filled while the search runs (spec, lot 3). */
export function TrailView(): ReactNode {
  const { status, events, ticked } = useSearch();
  // Nothing received (refused, failed, or not started): no trail and no gestures, the form says why.
  if (events.length === 0) return null;

  const { findings } = searchView(events);
  const trail = buildTrail(events, findings);
  // The cards just ticked count as confirmed before the next round, as on /dev.
  const summary = summarize(confirmCards(findings, ticked, { dropOthers: false }));
  const inputs = trail.filter((b) => b.root.type !== "PROFIL");
  const accounts = trail.filter((b) => b.root.type === "PROFIL");

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        {/* Receives the focus when "Continuer la recherche" disappears, so the keyboard does not restart at the top. */}
        <h2 id="trail-title" tabIndex={-1} className="text-xl font-medium">
          Ta piste
        </h2>
        {inputs.map((branch) => (
          <section key={`${branch.root.type}:${branch.root.value}`} className="space-y-2">
            <h3 className="font-semibold">
              {TITLES[branch.root.type] ?? branch.root.type} <span className="break-all font-normal">{maskIdentifier(branch.root)}</span>
            </h3>
            <Branch branch={branch} actions={summary.actions} />
          </section>
        ))}
        {accounts.length > 0 && (
          <section className="space-y-2">
            <h3 className="font-semibold">Comptes que tu as confirmés</h3>
            {accounts.map((branch) => (
              <div key={branch.root.value} className="space-y-1">
                <p className="break-all">{maskIdentifier(branch.root)}</p>
                <Branch branch={branch} actions={summary.actions} />
              </div>
            ))}
          </section>
        )}
        {findings.some((f) => f.sources.includes("searchch")) && (
          <p className="text-sm">Données d&apos;annuaire : search.ch, Swisscom Directories AG</p>
        )}
      </section>
      <CardsToConfirm button="Continuer la recherche" />
      {status !== "running" && <NextSteps summary={summary} complete={status === "done"} />}
    </div>
  );
}
