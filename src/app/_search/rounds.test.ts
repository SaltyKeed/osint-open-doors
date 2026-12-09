import { describe, expect, it } from "vitest";
import type { Finding } from "@/server/domain/finding";
import type { Identifier } from "@/server/domain/identifier";
import type { InvestigationEvent } from "@/server/investigation";
import { answerCards, inputIdentifiers, nextRound, searchView, type SearchInput } from "./rounds";

// All values below are invented test data.

const input: SearchInput = { consent: true, email: "lea@exemple.ch", firstName: "Léa", lastName: "Martin" };
const email: Identifier = { type: "EMAIL", value: "lea@exemple.ch" };
const tel: Identifier = { type: "TEL", value: "+41791234567" };
const page: Identifier = { type: "PROFIL", value: "https://site-b.exemple.ch/lea" };
const address = "https://site-a.exemple.ch/lmartin_06";

const found = (finding: Partial<Finding>): InvestigationEvent => ({
  type: "finding",
  finding: { field: "A1", value: "Léa Martin", sources: ["a"], confidence: "to_confirm", path: [email], ...finding },
});

const account = found({ field: "F2", value: address, card: "F2:a" });
const directory = [
  found({ card: "A1:x#1" }),
  found({ field: "B3", value: "Rue du Lac 1", card: "A1:x#1" }),
  found({ field: "C1", value: "Neuchâtel", card: "A1:x#1" }),
];
const events: InvestigationEvent[] = [
  { type: "lead", source: "a", identifier: tel, confidence: "confirmed", path: [email] },
  { type: "lead", source: "a", identifier: page, confidence: "probable", path: [email] },
  account,
  ...directory,
  { type: "done", hidden: { possible: 1, namesake: 2 } },
];
const next = (ticked: string[], confirmedAccounts: string[] = []) =>
  nextRound({ input, events, ticked: new Set(ticked), confirmedAccounts });

describe("inputIdentifiers", () => {
  it("gives one identifier per typed information", () => {
    expect(inputIdentifiers({ ...input, phone: "+41791234567", pseudo: "lmartin_06" })).toEqual([
      email,
      tel,
      { type: "PSEUDO", value: "lmartin_06" },
      { type: "NOM", value: "Léa Martin" },
    ]);
  });

  it("gives no name from a first name alone", () => {
    expect(inputIdentifiers({ consent: true, firstName: "Léa" })).toEqual([]);
  });
});

describe("nextRound", () => {
  it("sends the input again with the ticked account", () => {
    const round = next(["F2:a"]);
    expect(round.body).toMatchObject({ ...input, confirmedProfiles: [address], confirmedCities: [] });
    expect(round.confirmedAccounts).toEqual([address]);
  });

  it("sends the city of a ticked directory card, even without an account", () => {
    expect(next(["A1:x#1"]).body).toMatchObject({ confirmedProfiles: [], confirmedCities: ["Neuchâtel"] });
  });

  it("sends what was searched, confirmed when the engine or the visitor said so", () => {
    expect(next([]).body.searched).toEqual([
      { ...email, confirmed: true },
      { type: "NOM", value: "Léa Martin", confirmed: true },
      { ...tel, confirmed: true },
      { ...page, confirmed: false },
    ]);
  });

  it("sends each identifier once, confirmed if any of its entries is", () => {
    const twice: InvestigationEvent[] = [
      { type: "lead", source: "a", identifier: page, confidence: "probable", path: [email] },
      { type: "lead", source: "b", identifier: page, confidence: "confirmed", path: [email] },
    ];
    const { body } = nextRound({ input: { consent: true, email: "lea@exemple.ch" }, events: twice, ticked: new Set(), confirmedAccounts: [] });
    expect(body.searched).toEqual([
      { ...email, confirmed: true },
      { ...page, confirmed: true },
    ]);
  });

  it("keeps the accounts of an earlier round, already searched", () => {
    const earlier = "https://site-c.exemple.ch/lea";
    const round = next(["F2:a"], [earlier]);
    expect(round.body.confirmedProfiles).toEqual([earlier, address]);
    expect(round.body.searched).toContainEqual({ type: "PROFIL", value: earlier, confirmed: true });
    expect(round.body.searched).not.toContainEqual(expect.objectContaining({ value: address }));
  });

  it("confirms the ticked card and drops the other one", () => {
    const kept = next(["A1:x#1"]).events.flatMap((e) => (e.type === "finding" ? [e.finding] : []));
    expect(kept.map((f) => [f.field, f.confidence, f.card])).toEqual([
      ["A1", "confirmed", undefined],
      ["B3", "confirmed", undefined],
      ["C1", "confirmed", undefined],
    ]);
  });

  it("keeps the events that are not findings", () => {
    expect(next([]).events.map((e) => e.type)).toEqual(["lead", "lead", "done"]);
  });
});

describe("searchView", () => {
  it("merges an updated finding and groups the cards", () => {
    const view = searchView([
      found({ field: "H1", value: "ExampleShop", confidence: "confirmed" }),
      found({ field: "H1", value: "ExampleShop", confidence: "confirmed", sources: ["b"] }),
      account,
      ...directory,
    ]);
    expect(view.findings.filter((f) => f.field === "H1")).toEqual([expect.objectContaining({ sources: ["a", "b"] })]);
    expect(view.cards.map((c) => [c.key, c.findings.length])).toEqual([
      ["F2:a", 1],
      ["A1:x#1", 3],
    ]);
  });

  it("adds up the hidden records of the rounds", () => {
    const done: InvestigationEvent = { type: "done", hidden: { possible: 1, namesake: 2 } };
    expect(searchView([done, done]).hidden).toEqual({ possible: 2, namesake: 4 });
  });
});

describe("answerCards", () => {
  it("drops every card when none is the visitor's, and keeps the other events", () => {
    const answered = answerCards(events, new Set());
    expect(searchView(answered).cards).toEqual([]);
    expect(answered.filter((e) => e.type !== "finding")).toEqual(events.filter((e) => e.type !== "finding"));
  });
});
