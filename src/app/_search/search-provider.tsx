"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import type { InvestigationEvent } from "@/server/investigation";
import { EMPTY_DRAFT, type Draft } from "./form";
import { nextRound, type SearchInput } from "./rounds";
import { runSearch, type SearchOutcome } from "./run-search";

export type SearchStatus = "idle" | "running" | Exclude<SearchOutcome, "aborted">;

interface Search {
  draft: Draft;
  setDraft(draft: Draft): void;
  status: SearchStatus;
  events: InvestigationEvent[];
  /** Keys of the cards the visitor ticked. */
  ticked: ReadonlySet<string>;
  start(input: SearchInput): void;
  toggle(card: string): void;
  /** Starts the next round with the ticked cards (T9). */
  continueSearch(): void;
  /** True while the welcome screen holds something typed: its state is local, the idle timer reads this flag. */
  screenHasData: boolean;
  setScreenHasData(hasData: boolean): void;
}

const SearchContext = createContext<Search | null>(null);

/**
 * Keeps the visitor's search in memory, in the layout: it goes on and stays there while the visitor opens
 * other pages (Next.js keeps only 3 of them). Nothing cancels it when a page is hidden; the full page load
 * of eraseAll does, and clears everything (T19, T20).
 */
export function SearchProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [status, setStatus] = useState<SearchStatus>("idle");
  const [events, setEvents] = useState<InvestigationEvent[]>([]);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [screenHasData, setScreenHasData] = useState(false);
  // The request in progress: a new search cancels it.
  const controller = useRef<AbortController | null>(null);
  const firstInput = useRef<SearchInput | null>(null);
  // Accounts the visitor confirmed in earlier rounds, sent again with each new round.
  const confirmedAccounts = useRef<string[]>([]);

  async function run(body: Record<string, unknown>) {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setStatus("running");
    setTicked(new Set());
    const outcome = await runSearch(body, current.signal, (received) => setEvents((previous) => [...previous, ...received]));
    if (outcome !== "aborted") setStatus(outcome);
  }

  function start(input: SearchInput) {
    firstInput.current = input;
    confirmedAccounts.current = [];
    setEvents([]);
    void run({ ...input });
  }

  function toggle(card: string) {
    setTicked((current) => {
      const next = new Set(current);
      if (next.has(card)) next.delete(card);
      else next.add(card);
      return next;
    });
  }

  function continueSearch() {
    if (!firstInput.current) return;
    const round = nextRound({ input: firstInput.current, events, ticked, confirmedAccounts: confirmedAccounts.current });
    confirmedAccounts.current = round.confirmedAccounts;
    setEvents(round.events);
    void run(round.body);
  }

  return (
    <SearchContext
      value={{ draft, setDraft, status, events, ticked, start, toggle, continueSearch, screenHasData, setScreenHasData }}
    >{children}</SearchContext>
  );
}

export function useSearch(): Search {
  const search = useContext(SearchContext);
  if (!search) throw new Error("useSearch outside SearchProvider");
  return search;
}
