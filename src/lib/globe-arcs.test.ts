import { describe, expect, it } from "vitest";
import type { Identifier } from "@/server/domain/identifier";
import type { InvestigationEvent } from "@/server/investigation";
import { arcsFor, fieldsOf, sourcesFor } from "./globe-arcs";

// Invented values, as every fixture of the project.
const email: Identifier = { type: "EMAIL", value: "lea@exemple.ch" };
const done = (source: string): InvestigationEvent => ({ type: "source-done", source, identifier: email, records: 0 });
const failed = (source: string): InvestigationEvent => ({ type: "source-failed", source, identifier: email, reason: "error" });

const stateOf = (arcs: ReturnType<typeof arcsFor>, city: string) => arcs.filter((a) => a.city === city).map((a) => a.state);

describe("fieldsOf", () => {
  it("gives the fields sent to the engine, the name only with first and last name", () => {
    expect([...fieldsOf({ consent: true, email: "lea@exemple.ch", firstName: "Léa", lastName: "Martin" })]).toEqual(["email", "nom"]);
    expect([...fieldsOf({ consent: true, phone: "079 123 45 67", pseudo: "lea_mrt" })]).toEqual(["tel", "pseudo"]);
  });
});

describe("arcsFor", () => {
  it("draws one arc per located service, always in the same order", () => {
    const cities = arcsFor(new Set(), []).map((a) => a.city);
    expect(cities).toEqual([
      "San Francisco",
      "Tel Aviv",
      "San Francisco",
      "New York",
      "Zurich",
      ...["Menlo Park", "San Bruno", "Bastrop", "San Francisco", "Santa Monica", "Dubaï"],
    ]);
  });

  it("lights the arcs of the big sites of Maigret with Maigret, and follows its answer", () => {
    expect(stateOf(arcsFor(new Set(["email"]), []), "Dubaï")).toEqual(["off"]);
    expect(stateOf(arcsFor(new Set(["pseudo"]), []), "Dubaï")).toEqual(["on"]);
    expect(stateOf(arcsFor(new Set(["pseudo"]), [done("maigret")]), "Dubaï")).toEqual(["done"]);
    expect(stateOf(arcsFor(new Set(["pseudo"]), [failed("maigret")]), "Menlo Park")).toEqual(["failed"]);
  });

  it("lights the services that receive a typed field, and only them", () => {
    const arcs = arcsFor(new Set(["tel"]), []);
    expect(stateOf(arcs, "Zurich")).toEqual(["on"]);
    expect(stateOf(arcs, "New York")).toEqual(["on"]);
    expect(stateOf(arcs, "Tel Aviv")).toEqual(["off"]);
  });

  it("follows the answers of the sources during the search", () => {
    const arcs = arcsFor(new Set(["email"]), [done("hudsonrock"), failed("tavily")]);
    expect(stateOf(arcs, "Tel Aviv")).toEqual(["done"]);
    expect(stateOf(arcs, "New York")).toEqual(["failed"]);
    // Gravatar and GitHub; Pinterest, checked by Maigret with the pseudo only, stays off.
    expect(stateOf(arcs, "San Francisco")).toEqual(["on", "on", "off"]);
  });

  it("counts a source as answered once one of its searches answered, even if another failed", () => {
    const arcs = arcsFor(new Set(["email"]), [failed("hudsonrock"), done("hudsonrock")]);
    expect(stateOf(arcs, "Tel Aviv")).toEqual(["done"]);
  });
});

describe("sourcesFor", () => {
  it("lists every service that receives the fields, with its real name and city", () => {
    const sources = sourcesFor(new Set(["pseudo"]), [done("github")]);
    expect(sources).toEqual([
      { id: "leakcheck", name: "LeakCheck", city: undefined, state: "on" },
      { id: "hudsonrock", name: "Hudson Rock", city: "Tel Aviv", state: "on" },
      { id: "github", name: "GitHub", city: "San Francisco", state: "done" },
      { id: "whatsmyname", name: "569 sites de la liste WhatsMyName", city: undefined, state: "on" },
      { id: "tavily", name: "Tavily", city: "New York", state: "on" },
      { id: "serper", name: "Serper (recherche Google)", city: undefined, state: "on" },
      { id: "maigret", name: "Maigret, 1876 sites", city: undefined, state: "on" },
    ]);
  });

  it("adds a service reached by a rebound, as the pages of the accounts found", () => {
    const sources = sourcesFor(new Set(["email"]), [done("profile-page")]);
    expect(sources.map((s) => s.id)).toContain("profile-page");
  });
});
