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
import { Panel, PanelTitle } from "@/components/site/panel";
import { cn } from "@/lib/utils";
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

// Color of the status: blue when something was found, red when the source failed, grey otherwise.
function statusTone(line: TrailSource): string {
  switch (line.status) {
    case "found":
    case "to_confirm":
      return "text-accent-soft";
    case "error":
    case "quota":
      return "text-danger";
    default:
      return "text-muted";
  }
}

function SourceLine({ line, actions }: { line: TrailSource; actions: readonly Action[] }) {
  const fields = new Set(line.findings.map((f) => f.field));
  const todo = actions.filter((a) => fields.has(a.field));
  const values = (
    <ul className="flex flex-col gap-2 pt-1">
      {line.findings.map((finding) => (
        <li key={`${finding.field}:${finding.value}`} className="font-mono text-[16px] text-text">
          <MaskedValue finding={finding} />
          {finding.sources.length > 1 && (
            <span className="font-sans text-[14px] text-muted">
              {" "}
              (aussi : {finding.sources.filter((s) => s !== line.source).map(sourceName).join(", ")})
            </span>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <li className="flex flex-col gap-2">
      <p className="text-[17px]">
        <span className="font-semibold text-text">{sourceName(line.source)}</span>
        <span className="text-muted"> · </span>
        <span className={statusTone(line)}>{statusText(line)}</span>
      </p>
      {line.findings.length > FOLD_AFTER ? (
        <details className="group">
          <summary className="w-fit cursor-pointer rounded-sm text-[16px] font-semibold text-accent-text outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-text">
            Voir les {line.findings.length} résultats
          </summary>
          {values}
        </details>
      ) : (
        line.findings.length > 0 && values
      )}
      {todo.map((action) => (
        <p key={action.id} className="rounded-field border border-accent/35 bg-accent/8 px-4 py-3 text-[16px] leading-[1.5] text-text-2">
          <span className="font-semibold text-accent-soft">À faire : {action.title}.</span> {action.detail} <LabLink slug={action.lab} />
        </p>
      ))}
    </li>
  );
}

function Branch({ branch, actions }: { branch: TrailBranch; actions: readonly Action[] }) {
  return (
    <ul className="flex flex-col gap-5">
      {branch.searches.map((search) => (
        <li key={`${search.identifier.type}:${search.identifier.value}`} className="flex flex-col gap-3">
          {search.foundBy !== undefined && (
            <p className="text-[16px] text-label">
              Trouvé par {sourceName(search.foundBy)} :{" "}
              <span className="font-mono break-all text-text">{maskIdentifier(search.identifier)}</span>
            </p>
          )}
          {/* The blue line on the left links the sources to the information they searched. */}
          <ul className="flex flex-col gap-4 border-l-2 border-accent/40 pl-5">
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
    <div className="flex flex-col gap-8">
      <Panel aria-labelledby="trail-title" className="flex flex-col gap-8">
        {/* Receives the focus when "Continuer la recherche" disappears, so the keyboard does not restart at the top. */}
        <PanelTitle id="trail-title" tabIndex={-1} className="outline-none">
          Ta piste
        </PanelTitle>
        {inputs.map((branch) => (
          <section key={`${branch.root.type}:${branch.root.value}`} className={cn("flex flex-col gap-4 border-t border-line-soft pt-6")}>
            <h3 className="flex flex-wrap items-baseline gap-x-3 font-display text-[22px] font-semibold">
              {TITLES[branch.root.type] ?? branch.root.type}
              <span className="font-mono text-[18px] font-normal break-all text-accent-soft">{maskIdentifier(branch.root)}</span>
            </h3>
            <Branch branch={branch} actions={summary.actions} />
          </section>
        ))}
        {accounts.length > 0 && (
          <section className="flex flex-col gap-4 border-t border-line-soft pt-6">
            <h3 className="font-display text-[22px] font-semibold">Comptes que tu as confirmés</h3>
            {accounts.map((branch) => (
              <div key={branch.root.value} className="flex flex-col gap-3">
                <p className="font-mono text-[17px] break-all text-accent-soft">{maskIdentifier(branch.root)}</p>
                <Branch branch={branch} actions={summary.actions} />
              </div>
            ))}
          </section>
        )}
        {findings.some((f) => f.sources.includes("searchch")) && (
          <p className="text-[14px] text-muted">Données d&apos;annuaire : search.ch, Swisscom Directories AG</p>
        )}
      </Panel>
      <CardsToConfirm button="Continuer la recherche" />
      {status !== "running" && <NextSteps summary={summary} complete={status === "done"} />}
    </div>
  );
}
