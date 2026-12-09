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

  it("splits the name: first word as first name, the rest as last name", () => {
    const { input } = toSearch({ ...EMPTY_VALUES, nom: "  Léa  De la Tour " });
    expect(input).toEqual({ consent: true, firstName: "Léa", lastName: "De la Tour" });
  });

  it("leaves out a name of one word: the engine needs first and last name together", () => {
    const { input } = toSearch({ ...EMPTY_VALUES, pseudo: "lea_mrt", nom: "Léa" });
    expect(input).toEqual({ consent: true, pseudo: "lea_mrt" });
  });

  it("never sends the locality nor the birth date: the engine does not use them", () => {
    const { input } = toSearch({ ...EMPTY_VALUES, pseudo: "lea_mrt", lieu: "Neuchâtel", date: "14.03.2009" });
    expect(input).toEqual({ consent: true, pseudo: "lea_mrt" });
  });

  it("gives the same values as a draft, so the /osint page shows them", () => {
    const { draft } = toSearch({ ...EMPTY_VALUES, email: "lea@exemple.ch", tel: "079 123 45 67", pseudo: "", nom: "Léa Martin" });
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
