import { describe, expect, it } from "vitest";
import type { Finding } from "@/server/domain/finding";
import { FIELD_CODES } from "./fiche-fields";
import { foundThrough, THEMES, themeView } from "./themes";

// Invented values, as every fixture of the project.
const finding = (field: Finding["field"], confidence: Finding["confidence"] = "confirmed", value = "x"): Finding => ({
  field,
  value,
  sources: ["github"],
  confidence,
  path: [{ type: "EMAIL", value: "lea@exemple.ch" }],
});

describe("THEMES", () => {
  it("puts each field of the life record in exactly one theme", () => {
    const fields = THEMES.flatMap((theme) => theme.fields);
    expect([...fields].sort()).toEqual([...FIELD_CODES].sort());
  });
});

describe("themeView", () => {
  it("gives each theme its confirmed and probable findings, the address (B) and the city (C) included", () => {
    const view = themeView([finding("B3"), finding("C1", "probable"), finding("H1"), finding("F2", "possible")]);
    const where = view.find((t) => t.id === "where")!;
    expect(where.findings.map((f) => f.field)).toEqual(["B3", "C1"]);
    expect(view.find((t) => t.id === "breaches")!.findings).toHaveLength(1);
    expect(view.find((t) => t.id === "accounts")!.findings).toHaveLength(0);
  });

  it("counts filled fields once, among the fields a source can fill", () => {
    const where = themeView([finding("B1", "confirmed", "a@exemple.ch"), finding("B1", "confirmed", "b@exemple.ch")]).find(
      (t) => t.id === "where",
    )!;
    expect(where.filled).toBe(1);
    // C3 (places cited) has no source: it is not counted, so the gauge cannot be filled for nothing.
    expect(where.searchable).toBe(5);
  });

  it("never counts the breach content left out since T14", () => {
    const breaches = themeView([]).find((t) => t.id === "breaches")!;
    expect(breaches.searchable).toBe(2);
  });
});

describe("foundThrough", () => {
  it("names the input, then the source", () => {
    expect(foundThrough(finding("H1"))).toBe("ton email → GitHub");
  });

  it("masks the identifiers found on the way", () => {
    const viaPseudo: Finding = {
      ...finding("C1"),
      sources: ["profile-page"],
      path: [
        { type: "EMAIL", value: "lea@exemple.ch" },
        { type: "PSEUDO", value: "lmartin_06" },
      ],
    };
    expect(foundThrough(viaPseudo)).toBe("ton email → pseudo trouvé (•••) → Page de profil");
  });

  it("says when the start is an account the visitor recognized", () => {
    const viaAccount: Finding = { ...finding("A5"), path: [{ type: "PROFIL", value: "https://github.com/lmartin06" }] };
    expect(foundThrough(viaAccount)).toBe("un compte reconnu par toi (github.com) → GitHub");
  });
});
