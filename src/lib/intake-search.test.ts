import { describe, expect, it } from "vitest";
import type { Finding } from "@/server/domain/finding";
import { EMPTY_VALUES } from "./validation";
import { maskLead, sheetCounts, toSearch } from "./intake-search";

// Invented values, as every fixture of the project.
const finding = (field: Finding["field"], confidence: Finding["confidence"] = "confirmed"): Finding => ({
  field,
  value: "x",
  sources: ["test"],
  confidence,
  path: [],
});

describe("toSearch", () => {
  it("sends the start fields that are filled, with the consent", () => {
    const { input } = toSearch({ ...EMPTY_VALUES, email: " lea@exemple.ch ", tel: "079 123 45 67", pseudo: "lea_mrt" });
    expect(input).toEqual({ consent: true, email: "lea@exemple.ch", phone: "079 123 45 67", pseudo: "lea_mrt" });
  });

  it("keeps the first and last name as typed, even a last name of several words", () => {
    const { input, draft } = toSearch({ ...EMPTY_VALUES, prenom: " Tiago ", nom: " De Oliveira Jorge " });
    expect(input).toEqual({ consent: true, firstName: "Tiago", lastName: "De Oliveira Jorge" });
    expect(draft).toMatchObject({ firstName: "Tiago", lastName: "De Oliveira Jorge" });
  });

  it("leaves out a first name without last name: the engine needs them together", () => {
    const { input } = toSearch({ ...EMPTY_VALUES, pseudo: "lea_mrt", prenom: "Léa" });
    expect(input).toEqual({ consent: true, pseudo: "lea_mrt" });
  });

  it("gives the same values as a draft, so the /osint page shows them", () => {
    const { draft } = toSearch({ ...EMPTY_VALUES, email: "lea@exemple.ch", tel: "079 123 45 67", pseudo: "", prenom: "Léa", nom: "Martin" });
    expect(draft).toEqual({
      email: "lea@exemple.ch",
      phone: "079 123 45 67",
      pseudo: "",
      firstName: "Léa",
      lastName: "Martin",
      consent: true,
    });
  });
});

describe("sheetCounts", () => {
  it("counts the confirmed and probable findings of each block", () => {
    const counts = sheetCounts([
      finding("A1"),
      finding("A5", "probable"),
      finding("F2"),
      finding("F2"),
      finding("H1"),
      finding("I1"),
      finding("B1"),
    ]);
    expect(counts).toEqual({ identity: 2, accounts: 2, breaches: 1, web: 1 });
  });

  it("leaves out what is not sure enough to be shown", () => {
    const counts = sheetCounts([finding("A1", "namesake"), finding("F2", "possible"), finding("I1", "to_confirm")]);
    expect(counts).toEqual({ identity: 0, accounts: 0, breaches: 0, web: 0 });
  });
});

describe("maskLead", () => {
  it("masks each lead as the trail of /osint does", () => {
    expect(maskLead("email", "lea.martin@gmx.ch")).toBe("l•••@gmx.ch");
    expect(maskLead("pseudo", "lea_mrt")).toBe("•••");
    expect(maskLead("nom", "Léa Martin")).toBe("L. M.");
    expect(maskLead("prenom", "Léa")).toBe("L.");
  });

  it("reads a Swiss phone number however it was typed", () => {
    expect(maskLead("tel", "079 123 45 67")).toBe("+41 79 ••• •• 67");
    expect(maskLead("tel", "+41 79 123 45 67")).toBe("+41 79 ••• •• 67");
    expect(maskLead("tel", "0041 79 123 45 67")).toBe("+41 79 ••• •• 67");
    expect(maskLead("tel", "079.123.45.67")).toBe("+41 79 ••• •• 67");
  });

  it("hides a number it cannot read", () => {
    expect(maskLead("tel", "+33 6 12 34 56 78")).toBe("•••");
  });
});
