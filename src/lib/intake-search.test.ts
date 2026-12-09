import { describe, expect, it } from "vitest";
import { EMPTY_VALUES } from "./validation";
import { fromDraft, maskLead, toSearch } from "./intake-search";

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

describe("fromDraft", () => {
  it("gives back the screen values of a draft", () => {
    const values = { ...EMPTY_VALUES, email: "lea@exemple.ch", tel: "079 123 45 67", prenom: "Léa", nom: "Martin" };
    expect(fromDraft(toSearch(values).draft)).toEqual(values);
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
