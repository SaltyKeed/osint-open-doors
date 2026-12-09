"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import type { InvestigationEvent } from "@/server/investigation";
import { EMPTY_DRAFT, type Draft } from "./form";
import { answerCards, nextRound, type SearchInput } from "./rounds";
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
  /** "Aucun n'est à moi": the cards leave the screen, no request is sent. */
  dropCards(): void;
  /** The same input again, after the server did not answer. */
  retry(): void;
  /** 1 for the first round, 2 for the second... (T24). */
  round: number;
  /** Index in `events` where the current round starts: the globe and the round's summary read from there. */
  roundStart: number;
  /** Cards the visitor ticked, over every round. */
  recognized: number;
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
  const [round, setRound] = useState(1);
  const [roundStart, setRoundStart] = useState(0);
  const [recognized, setRecognized] = useState(0);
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
    setRound(1);
    setRoundStart(0);
    setRecognized(0);
    void run({ ...input });
  }

  function retry() {
    if (firstInput.current) start(firstInput.current);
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
    const next = nextRound({ input: firstInput.current, events, ticked, confirmedAccounts: confirmedAccounts.current });
    confirmedAccounts.current = next.confirmedAccounts;
    setEvents(next.events);
    setRound((n) => n + 1);
    setRoundStart(next.events.length);
    setRecognized((n) => n + ticked.size);
    void run(next.body);
  }

  function dropCards() {
    // The same events as a next round with nothing ticked: the cards are dropped, nothing is searched (T9).
    setEvents((current) => answerCards(current, new Set()));
    setTicked(new Set());
  }

  return (
    <SearchContext
      value={{
        draft,
        setDraft,
        status,
        events,
        ticked,
        start,
        toggle,
        continueSearch,
        dropCards,
        retry,
        round,
        roundStart,
        recognized,
        screenHasData,
        setScreenHasData,
      }}
    >{children}</SearchContext>
  );
}

export function useSearch(): Search {
  const search = useContext(SearchContext);
  if (!search) throw new Error("useSearch outside SearchProvider");
  return search;
}
