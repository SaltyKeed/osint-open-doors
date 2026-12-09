import type { Finding } from "@/server/domain/finding";
import type { Identifier } from "@/server/domain/identifier";
import type { InvestigationEvent } from "@/server/investigation";
import { accountAddresses, cardCities, cardsToConfirm, confirmCards, findingId, mergeFinding, type Card } from "./cards";

// Type imports only from src/server/: this file runs in the browser.

/** The visitor's input, as the body of /api/search. */
export interface SearchInput {
  consent: true;
  email?: string;
  phone?: string;
  pseudo?: string;
  firstName?: string;
  lastName?: string;
}

/** The input as identifiers, in the form the second round sends back (T9). */
export function inputIdentifiers(input: SearchInput): Identifier[] {
  const identifiers: Identifier[] = [];
  if (input.email !== undefined) identifiers.push({ type: "EMAIL", value: input.email });
  if (input.phone !== undefined) identifiers.push({ type: "TEL", value: input.phone });
  if (input.pseudo !== undefined) identifiers.push({ type: "PSEUDO", value: input.pseudo });
  if (input.firstName !== undefined && input.lastName !== undefined) {
    identifiers.push({ type: "NOM", value: `${input.firstName} ${input.lastName}` });
  }
  return identifiers;
}

export interface SearchView {
  findings: Finding[];
  /** What only the visitor can recognize: accounts found by the pseudo (T9), directory entries found by the name (T13). */
  cards: Card[];
  /** Hidden records, added up over the rounds. */
  hidden: { possible: number; namesake: number };
}

export function searchView(events: readonly InvestigationEvent[]): SearchView {
  // An updated finding replaces the previous one (same field and value, and same card).
  const findings = new Map<string, Finding>();
  const hidden = { possible: 0, namesake: 0 };
  for (const event of events) {
    if (event.type === "done") {
      hidden.possible += event.hidden.possible;
      hidden.namesake += event.hidden.namesake;
    }
    if (event.type !== "finding") continue;
    const id = findingId(event.finding);
    const existing = findings.get(id);
    // A confirmed card meets what is already there: sources and path are kept, not overwritten.
    findings.set(id, existing ? mergeFinding(existing, event.finding) : event.finding);
  }
  return { findings: [...findings.values()], cards: cardsToConfirm(findings.values()), hidden };
}

export interface Round {
  body: Record<string, unknown>;
  events: InvestigationEvent[];
  /** Accounts of every round, sent again with each new one. */
  confirmedAccounts: string[];
}

/** What the next round sends, and the events it starts from: ticked cards confirmed, the others dropped (T9, T13). */
export function nextRound({
  input,
  events,
  ticked,
  confirmedAccounts,
}: {
  input: SearchInput;
  events: readonly InvestigationEvent[];
  ticked: ReadonlySet<string>;
  /** Accounts confirmed in earlier rounds. */
  confirmedAccounts: readonly string[];
}): Round {
  const { cards } = searchView(events);
  // Only accounts are searched again; a directory card gives its city to the dorks (T13, T20).
  const accounts = [...confirmedAccounts, ...accountAddresses(cards, ticked)];
  // Inputs and confirmed accounts are confirmed; a lead is confirmed when the engine said so (T10).
  // The accounts of earlier rounds are inputs of a search, so no lead event names them.
  const entries = [
    ...inputIdentifiers(input).map((i) => ({ ...i, confirmed: true })),
    ...confirmedAccounts.map((value) => ({ type: "PROFIL" as const, value, confirmed: true })),
    ...events.flatMap((e) => (e.type === "lead" ? [{ ...e.identifier, confirmed: e.confidence === "confirmed" }] : [])),
  ];
  // One entry per identifier, confirmed if any of its entries is: the list is bounded by the server (MAX_SEARCHED).
  const byKey = new Map<string, (typeof entries)[number]>();
  for (const entry of entries) {
    const key = `${entry.type}:${entry.value}`;
    byKey.set(key, { ...entry, confirmed: entry.confirmed || byKey.get(key)?.confirmed === true });
  }
  return {
    body: {
      ...input,
      confirmedProfiles: accounts,
      searched: [...byKey.values()],
      // Only the cities ticked now: an earlier one was searched then, and would use the search quota again (T20).
      confirmedCities: cardCities(cards, ticked),
    },
    events: answerCards(events, ticked),
    confirmedAccounts: accounts,
  };
}

/** Ticked cards confirmed, the others dropped: before a next round, or when none is the visitor's (T9, T13). */
export function answerCards(events: readonly InvestigationEvent[], ticked: ReadonlySet<string>): InvestigationEvent[] {
  return events.flatMap((e): InvestigationEvent[] =>
    e.type === "finding" ? confirmCards([e.finding], ticked).map((finding) => ({ type: "finding", finding })) : [e],
  );
}
