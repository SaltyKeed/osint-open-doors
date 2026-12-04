import { describe, expect, it } from "vitest";
import type { Finding } from "@/server/domain/finding";
import type { Identifier } from "@/server/domain/identifier";
import type { InvestigationEvent } from "@/server/investigation";
import { buildTrail } from "./trail";

// All values below are invented test data.

const email: Identifier = { type: "EMAIL", value: "lea@exemple.ch" };
const pseudo: Identifier = { type: "PSEUDO", value: "lea_test" };
const name: Identifier = { type: "NOM", value: "Léa Exemple" };
const profil: Identifier = { type: "PROFIL", value: "https://github.com/lea_test" };

const done = (source: string, identifier: Identifier, records: number): InvestigationEvent => ({
  type: "source-done",
  source,
  identifier,
  records,
});

const failed = (source: string, identifier: Identifier, reason: "error" | "quota"): InvestigationEvent => ({
  type: "source-failed",
  source,
  identifier,
  reason,
});

function finding(field: Finding["field"], value: string, sources: string[], path: Identifier[], extra: Partial<Finding> = {}): Finding {
  return { field, value, sources, confidence: "confirmed", path, ...extra };
}

describe("buildTrail", () => {
  it("gives nothing without events", () => {
    expect(buildTrail([], [])).toEqual([]);
  });

  it("puts the findings of a source under the identifier it searched", () => {
    const findings = [finding("H1", "Adobe", ["xposedornot"], [email]), finding("H1", "Canva", ["xposedornot"], [email])];
    const trail = buildTrail([done("xposedornot", email, 2)], findings);
    expect(trail).toHaveLength(1);
    expect(trail[0]?.root).toEqual(email);
    expect(trail[0]?.searches).toHaveLength(1);
    expect(trail[0]?.searches[0]?.foundBy).toBeUndefined();
    expect(trail[0]?.searches[0]?.sources).toEqual([{ source: "xposedornot", status: "found", findings, cards: 0 }]);
  });

  it("says nothing was found when a source answered with no record", () => {
    const trail = buildTrail([done("hudsonrock", email, 0)], []);
    expect(trail[0]?.searches[0]?.sources[0]?.status).toBe("nothing");
  });

  it("says the results are uncertain when records came back but none is shown", () => {
    const trail = buildTrail([done("github", email, 2)], []);
    expect(trail[0]?.searches[0]?.sources[0]?.status).toBe("uncertain");
  });

  it.each([["quota"], ["error"]] as const)("shows a failed source with reason %s", (reason) => {
    const trail = buildTrail([failed("tavily", name, reason)], []);
    expect(trail[0]?.searches[0]?.sources[0]?.status).toBe(reason);
  });

  it("keeps one line per source and identifier, a success beating a failure", () => {
    const trail = buildTrail([failed("github", email, "error"), done("github", email, 1), done("github", email, 0)], []);
    expect(trail[0]?.searches[0]?.sources).toHaveLength(1);
    expect(trail[0]?.searches[0]?.sources[0]?.status).toBe("uncertain");
  });

  it("shows a finding of two sources once, under the first one", () => {
    const shared = finding("A5", "https://img.exemple.ch/a.png", ["github", "gravatar"], [email]);
    const trail = buildTrail([done("gravatar", email, 1), done("github", email, 1)], [shared]);
    const lines = trail[0]?.searches[0]?.sources ?? [];
    expect(lines.flatMap((l) => l.findings)).toEqual([shared]);
    expect(lines.find((l) => l.source === "github")?.findings).toEqual([shared]);
  });

  it("counts the cards to confirm of a source instead of calling them uncertain", () => {
    const cards = ["a", "b", "c"].map((id) =>
      finding("F2", `https://site-${id}.ch/lea_test`, ["whatsmyname"], [pseudo], { confidence: "to_confirm", card: id }),
    );
    const trail = buildTrail([done("whatsmyname", pseudo, 3)], cards);
    expect(trail[0]?.searches[0]?.sources[0]).toEqual({ source: "whatsmyname", status: "to_confirm", findings: [], cards: 3 });
  });

  it("counts cards, not the findings of a card", () => {
    const entry = (card: string) =>
      (["A1", "B3", "C1"] as const).map((field) =>
        finding(field, `${field}-${card}`, ["searchch"], [name], { confidence: "to_confirm", card }),
      );
    const trail = buildTrail([done("searchch", name, 2)], [...entry("x"), ...entry("y")]);
    expect(trail[0]?.searches[0]?.sources[0]?.cards).toBe(2);
  });

  it("says the other source of a shared finding gave the same result, not an uncertain one", () => {
    const shared = finding("A5", "https://img.exemple.ch/a.png", ["github", "gravatar"], [email]);
    const trail = buildTrail([done("github", email, 1), done("gravatar", email, 1)], [shared]);
    expect(trail[0]?.searches[0]?.sources.find((l) => l.source === "gravatar")?.status).toBe("same");
  });

  it("says a dork sent with the name shows its pages under the pseudo, not uncertain", () => {
    const page = finding("I1", "https://exemple.ch/lea", ["tavily"], [pseudo]);
    const trail = buildTrail([done("tavily", name, 1), done("tavily", pseudo, 0)], [page]);
    const nameBranch = trail.find((b) => b.root.type === "NOM");
    expect(nameBranch?.searches[0]?.sources[0]?.status).toBe("same");
  });

  it("ignores possible and namesake findings", () => {
    const hidden = finding("A1", "Léa Exemple", ["searchch"], [name], { confidence: "namesake" });
    const trail = buildTrail([done("searchch", name, 1)], [hidden]);
    expect(trail[0]?.searches[0]?.sources[0]?.status).toBe("uncertain");
  });

  it("puts an identifier found on the way in the branch of the input it came from", () => {
    const events: InvestigationEvent[] = [
      done("whatsmyname", pseudo, 1),
      { type: "lead", source: "whatsmyname", identifier: profil, confidence: "probable", path: [pseudo] },
      done("profile-page", profil, 0),
    ];
    const trail = buildTrail(events, []);
    expect(trail).toHaveLength(1);
    expect(trail[0]?.root).toEqual(pseudo);
    expect(trail[0]?.searches.map((s) => s.identifier)).toEqual([pseudo, profil]);
    expect(trail[0]?.searches[1]?.foundBy).toBe("whatsmyname");
    // The lead is what the source found: not "uncertain".
    expect(trail[0]?.searches[0]?.sources[0]?.status).toBe("found");
  });

  it("makes a branch of an account confirmed in the second round", () => {
    const account = finding("A1", "Léa Exemple", ["profile-page"], [profil]);
    const trail = buildTrail([done("profile-page", profil, 1), done("whatsmyname", pseudo, 0)], [account]);
    expect(trail.map((b) => b.root.type)).toEqual(["PSEUDO", "PROFIL"]);
    expect(trail[1]?.searches[0]?.sources[0]?.findings).toEqual([account]);
  });

  it("orders the branches by type, whatever the order of the events", () => {
    const trail = buildTrail([done("tavily", name, 0), done("xposedornot", email, 0)], []);
    expect(trail.map((b) => b.root.type)).toEqual(["EMAIL", "NOM"]);
  });
});
