"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { searchView } from "@/app/_search/rounds";
import { useSearch } from "@/app/_search/search-provider";
import { SourceCredits } from "@/app/_search/source-credits";
import type { Finding } from "@/server/domain/finding";
import type { DataCategory } from "@/server/domain/types";
import { Panel, PanelTitle } from "@/components/site/panel";
import { buttonVariants } from "@/components/ui/button";
import { textLink } from "@/components/ui/styles";
import { fieldsOf, sourcesFor } from "@/lib/globe-arcs";
import { fromDraft, maskLead, toSearch } from "@/lib/intake-search";
import { cn } from "@/lib/utils";
import { nowActions, summarize, type Action, type Urgency } from "@/shared/summary";
import { foundThrough, THEMES, themeView, type ThemeId, type ThemeView } from "@/shared/themes";
import { MaskedValue } from "./masked-value";
import { LabLink } from "./next-steps";

// Above this many findings, the rest of a theme is folded.
const FOLD_AFTER = 5;

const URGENCY: Record<Urgency, { label: string; tone: string }> = {
  urgent: { label: "Urgent", tone: "text-danger" },
  important: { label: "Important", tone: "text-accent-text" },
  review: { label: "À revoir", tone: "text-muted" },
};

const DATA_LABELS: Record<DataCategory, string> = {
  email: "email",
  password: "mot de passe",
  phone: "téléphone",
  name: "nom",
  address: "adresse",
  birthdate: "date de naissance",
  username: "pseudo",
  ip: "adresse IP",
  other: "autres",
};

const themeOf = (action: Action): ThemeId | undefined => THEMES.find((t) => t.fields.includes(action.field))?.id;
const informations = (n: number) => `${n} ${n > 1 ? "informations" : "information"}`;

/** Where the visitor stands when the investigation is not over: the results wait for the welcome screen (T24). */
function Waiting({ text, link }: { text: string; link: string }) {
  return (
    <Panel className="flex flex-wrap items-center justify-between gap-6">
      <p className="text-[20px] text-text-2">{text}</p>
      <Link href="/" className={buttonVariants({ variant: "primary", size: "md" })}>
        {link}
        <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.4} />
      </Link>
    </Panel>
  );
}

function FindingLine({ finding, action }: { finding: Finding; action: Action | undefined }) {
  return (
    <li className="flex flex-col gap-1 border-b border-line-soft pb-3 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[16px]">
        <MaskedValue finding={finding} />
        {finding.breach?.year !== undefined && (
          <span className="font-sans text-[15px] text-muted">
            {finding.breach.year}
            {finding.breach.domain && ` · ${finding.breach.domain}`}
          </span>
        )}
        {action && action.urgency !== "review" && (
          <a href="#plan" className={cn("font-sans text-[14px] font-semibold", URGENCY[action.urgency].tone)}>
            {URGENCY[action.urgency].label} · voir le plan
          </a>
        )}
      </div>
      {finding.breach && (
        // LeakCheck gives the categories for all its breaches together, not breach by breach (T29).
        <p className="text-[15px] text-danger">
          Données exposées : {finding.breach.dataTypes.map((d) => DATA_LABELS[d]).join(", ") || "non précisées"}
        </p>
      )}
      <p className="text-[14px] text-muted">Trouvé grâce à : {foundThrough(finding)}</p>
    </li>
  );
}

function ThemePanel({ theme, actions }: { theme: ThemeView; actions: readonly Action[] }) {
  const actionOf = (finding: Finding) => actions.find((a) => a.field === finding.field);
  const shown = theme.findings.slice(0, FOLD_AFTER);
  const folded = theme.findings.slice(FOLD_AFTER);
  return (
    <Panel id={theme.id} aria-labelledby={`${theme.id}-title`} className="flex scroll-mt-8 flex-col gap-5 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PanelTitle id={`${theme.id}-title`} className="text-[24px] md:text-[26px]">
          {theme.title}
        </PanelTitle>
        {/* The gauge: one dot per field a source can fill, full when something was found for it. */}
        <span className="flex items-center gap-2 text-[14px] text-muted">
          <span aria-hidden="true" className="flex gap-1">
            {Array.from({ length: theme.searchable }, (_, i) => (
              <span key={i} className={cn("size-2.5 rounded-full", i < theme.filled ? "bg-accent" : "bg-line-strong")} />
            ))}
          </span>
          {theme.filled} type{theme.filled > 1 ? "s" : ""} d’info sur {theme.searchable}
        </span>
      </div>
      <ul className="flex flex-col gap-3">
        {shown.map((finding) => (
          <FindingLine key={`${finding.field}:${finding.value}`} finding={finding} action={actionOf(finding)} />
        ))}
      </ul>
      {folded.length > 0 && (
        <details>
          <summary className="w-fit cursor-pointer text-[16px] font-semibold text-accent-text">
            Voir les {folded.length} autres
          </summary>
          <ul className="mt-3 flex flex-col gap-3">
            {folded.map((finding) => (
              <FindingLine key={`${finding.field}:${finding.value}`} finding={finding} action={actionOf(finding)} />
            ))}
          </ul>
        </details>
      )}
    </Panel>
  );
}

/** The plan, beside the themes and fixed while scrolling: the first 3 gestures, then the other actions by level. */
function Plan({ actions, complete }: { actions: readonly Action[]; complete: boolean }) {
  const { gestures, few } = nowActions(actions);
  const rest = actions.filter((a) => !gestures.some((g) => g.id === a.id));
  return (
    <Panel id="plan" aria-labelledby="plan-title" className="flex flex-col gap-6 md:p-8 lg:sticky lg:top-6">
      <PanelTitle id="plan-title">Ton plan d’action</PanelTitle>
      {few && complete && (
        <p className="text-[17px] text-text-2">
          On a trouvé peu de choses avec ces sources. C’est bon signe, mais d’autres traces peuvent exister.
        </p>
      )}
      <section aria-labelledby="first-title" className="flex flex-col gap-4">
        <h3 id="first-title" className="text-[16px] font-semibold text-label">
          Commence par
        </h3>
        <ol className="flex flex-col gap-4">
          {gestures.map((gesture, index) => {
            const action = actions.find((a) => a.id === gesture.id);
            const theme = action && themeOf(action);
            return (
              <li key={gesture.id} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-9 flex-none items-center justify-center rounded-full bg-accent font-display text-[17px] font-bold text-white"
                >
                  {index + 1}
                </span>
                <div className="flex flex-col gap-1.5">
                  <p className="font-display text-[19px] leading-[1.25] font-semibold">
                    {gesture.title}
                    {action && <span className={cn("ml-2 text-[14px]", URGENCY[action.urgency].tone)}>{URGENCY[action.urgency].label}</span>}
                  </p>
                  <p className="text-[16px] leading-[1.5] text-text-2">{gesture.detail}</p>
                  <div className="flex flex-wrap gap-x-4">
                    {theme && (
                      <a href={`#${theme}`} className={textLink}>
                        Voir
                      </a>
                    )}
                    <LabLink slug={gesture.lab} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      {(["urgent", "important", "review"] as const).map((level) => {
        const list = rest.filter((a) => a.urgency === level);
        if (list.length === 0) return null;
        return (
          <section key={level} aria-labelledby={`plan-${level}`} className="flex flex-col gap-3 border-t border-line-soft pt-5">
            <h3 id={`plan-${level}`} className={cn("text-[16px] font-semibold", URGENCY[level].tone)}>
              {URGENCY[level].label}
            </h3>
            <ul className="flex flex-col gap-3">
              {list.map((action) => {
                const theme = themeOf(action);
                return (
                  <li key={action.id} className="flex flex-col gap-1">
                    <p className="text-[17px] font-semibold">{action.title}</p>
                    <p className="text-[15px] leading-[1.5] text-text-2">{action.detail}</p>
                    <div className="flex flex-wrap gap-x-4">
                      {theme && (
                        <a href={`#${theme}`} className={textLink}>
                          Voir
                        </a>
                      )}
                      <LabLink slug={action.lab} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </Panel>
  );
}

/** "Tes résultats" (T24): read only. The search, the cards and the second round are on the welcome screen. */
export function ResultsView(): ReactNode {
  const { status, events, draft, round } = useSearch();
  const { findings, cards, hidden } = searchView(events);

  if (events.length === 0) {
    return status === "running" ? (
      <Waiting text="Ton enquête est en cours sur l’accueil." link="La suivre" />
    ) : (
      <Waiting text="Aucune recherche pour l’instant." link="Commencer sur l’accueil" />
    );
  }
  if (status === "running") return <Waiting text="Ton enquête est en cours sur l’accueil." link="La suivre" />;
  if (status === "done" && cards.length > 0) {
    return <Waiting text={`${cards.length} ${cards.length > 1 ? "éléments attendent" : "élément attend"} ta réponse.`} link="Les vérifier" />;
  }

  const summary = summarize(findings);
  const themes = themeView(findings);
  const found = themes.reduce((sum, theme) => sum + theme.findings.length, 0);
  const filled = themes.filter((t) => t.findings.length > 0);
  const empty = themes.filter((t) => t.findings.length === 0 && t.id !== "relatives");
  const worst = summary.actions.find((a) => a.urgency !== "review");
  const values = fromDraft(draft);
  const input = toSearch(values).input;
  const leads = [...fieldsOf(input)].map((field) =>
    field === "nom" ? maskLead("nom", `${values.prenom} ${values.nom}`) : maskLead(field, values[field]),
  );
  const services = sourcesFor(fieldsOf(input), events);
  const failed = services.filter((s) => s.state === "failed").length;
  const complete = status === "done";

  return (
    <div className="flex flex-col gap-8">
      <section aria-label="Bilan" className="flex flex-col gap-2">
        <p className="font-display text-[26px] leading-[1.3] font-semibold md:text-[30px]">
          {found > 0
            ? `On a trouvé ${informations(found)} publiques sur toi.`
            : "On n’a rien trouvé de public avec ces sources. C’est bon signe, mais d’autres traces peuvent exister."}
          {worst && <span className="text-danger"> {worst.title}.</span>}
        </p>
        <p className="text-[16px] text-muted">
          À partir de : <span className="font-mono text-text-2">{leads.join(" · ")}</span>
          {" · "}
          Recherche {complete ? "complète" : "coupée"} ({round} {round > 1 ? "tours" : "tour"})
        </p>
        {(failed > 0 || !complete) && (
          <p role="status" className="text-[16px] text-danger">
            {failed > 0
              ? `${failed} ${failed > 1 ? "services n’ont" : "service n’a"} pas répondu : résultats partiels.`
              : "La recherche a été coupée : résultats partiels."}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        <div className="flex flex-col gap-6">
          {filled.map((theme) => (
            <ThemePanel key={theme.id} theme={theme} actions={summary.actions} />
          ))}
          {empty.length > 0 && (
            <p className="text-[17px] text-muted">Rien de public trouvé : {empty.map((t) => t.title).join(", ")}.</p>
          )}
          {hidden.possible + hidden.namesake > 0 && (
            <p className="text-[17px] text-text-2">
              Résultats écartés : {hidden.possible + hidden.namesake} résultats incertains ou de personnes qui portent ton nom. On
              ne montre pas leurs données.
            </p>
          )}
        </div>
        <Plan actions={summary.actions} complete={complete} />
      </div>

      <Panel aria-labelledby="beyond-title" className="flex flex-col gap-5 md:p-8">
        <PanelTitle id="beyond-title">Ce qu’un attaquant ferait de plus</PanelTitle>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {summary.beyond.map((item) => (
            <li key={item.title} className="rounded-xl border border-line bg-[#0a0b0f] p-5">
              <details>
                <summary className="cursor-pointer text-[17px] font-semibold">{item.title}</summary>
                <p className="mt-2 text-[16px] leading-[1.5] text-text-2">{item.detail}</p>
              </details>
            </li>
          ))}
        </ul>
      </Panel>

      <details className="rounded-panel border border-line bg-panel px-6 py-5 md:px-8">
        <summary className="cursor-pointer text-[18px] font-semibold">Comment on a cherché</summary>
        <ul className="mt-4 flex flex-col gap-2">
          {services.map((service) => (
            <li key={service.id} className="flex flex-wrap gap-x-2 text-[16px]">
              <span className="font-semibold">{service.name}</span>
              {service.city && <span className="text-muted">· {service.city}</span>}
              <span className={service.state === "failed" ? "text-danger" : service.state === "done" ? "text-accent-soft" : "text-muted"}>
                · {service.state === "failed" ? "indisponible" : service.state === "done" ? "a répondu" : "pas interrogé"}
              </span>
            </li>
          ))}
        </ul>
      </details>

      <SourceCredits findings={findings} className="text-[14px] text-muted" />
    </div>
  );
}
