// What the globe and the list under it show: the services that receive the visitor's fields, where they are
// based, and whether they answered. Runs in the browser: only types come from server code (T12).
import type { SearchInput } from "@/app/_search/rounds";
import type { InvestigationEvent } from "@/server/investigation";
import { SERVICES, type SentField } from "@/shared/services";
import type { ArcState, GlobeArc } from "./globe-renderer";

type Answer = "done" | "failed";

/** The fields of a search body: the name counts only with the first and the last name, as the engine does. */
export function fieldsOf(input: SearchInput): Set<SentField> {
  const fields = new Set<SentField>();
  if (input.email) fields.add("email");
  if (input.phone) fields.add("tel");
  if (input.pseudo) fields.add("pseudo");
  if (input.firstName && input.lastName) fields.add("nom");
  return fields;
}

/** How each source answered. One answer is enough to count it as "done": a source searches several inputs. */
function answers(events: readonly InvestigationEvent[]): Map<string, Answer> {
  const result = new Map<string, Answer>();
  for (const event of events) {
    if (event.type === "source-done") result.set(event.source, "done");
    else if (event.type === "source-failed" && !result.has(event.source)) result.set(event.source, "failed");
  }
  return result;
}

function stateOf(id: string, takes: readonly SentField[], fields: ReadonlySet<SentField>, answered: Map<string, Answer>): ArcState {
  return answered.get(id) ?? (takes.some((field) => fields.has(field)) ? "on" : "off");
}

/**
 * One arc per service with a place, then one per big site of a multi-site service (Maigret), lit with the service.
 * Always in the order of SERVICES: the globe keeps the birth time of each arc by index.
 */
export function arcsFor(fields: ReadonlySet<SentField>, events: readonly InvestigationEvent[]): GlobeArc[] {
  const answered = answers(events);
  return Object.entries(SERVICES).flatMap(([id, service]) => {
    const state = stateOf(id, service.takes, fields, answered);
    const places = [...(service.place ? [service.place] : []), ...(service.sites ?? []).map((site) => site.place)];
    return places.map((place) => ({ ...place, state }));
  });
}

export type SourceLine = { id: string; name: string; city: string | undefined; state: Exclude<ArcState, "off"> };

/** The list under the globe: every service the fields go to, or that a rebound reached, with its real name. */
export function sourcesFor(fields: ReadonlySet<SentField>, events: readonly InvestigationEvent[]): SourceLine[] {
  const answered = answers(events);
  return Object.entries(SERVICES).flatMap(([id, service]) => {
    const state = stateOf(id, service.takes, fields, answered);
    return state === "off" ? [] : [{ id, name: service.name, city: service.place?.city, state }];
  });
}
