import { describe, expect, it } from "vitest";
import { checkField, EMPTY_VALUES, FIELDS, getReadiness, isTouched, type FieldValues } from "./validation";

// Invented values, as every fixture of the project.
const with_ = (values: Partial<FieldValues>): FieldValues => ({ ...EMPTY_VALUES, ...values });

describe("fields of the welcome screen", () => {
  it("asks only what the engine uses: no locality, no birth date", () => {
    expect(FIELDS).toEqual(["email", "tel", "pseudo", "prenom", "nom"]);
  });
});

describe("first name and last name", () => {
  it("accepts the two together", () => {
    const values = with_({ prenom: "Léa", nom: "De Oliveira Martin" });
    expect(checkField("prenom", values).ok).toBe(true);
    expect(checkField("nom", values).ok).toBe(true);
  });

  it("asks for the last name when only the first name is filled", () => {
    const check = checkField("prenom", with_({ prenom: "Léa" }));
    expect(check.ok).toBe(false);
    expect(check.err).toBe("Ajoute aussi ton nom : le prénom et le nom vont ensemble.");
  });

  it("asks for the first name when only the last name is filled", () => {
    const check = checkField("nom", with_({ nom: "Martin" }));
    expect(check.ok).toBe(false);
    expect(check.err).toBe("Ajoute aussi ton prénom : le prénom et le nom vont ensemble.");
  });

  it("leaves the empty one of the pair empty, so the error shows on the field that was filled", () => {
    expect(checkField("nom", with_({ prenom: "Léa" })).empty).toBe(true);
  });
});

describe("getReadiness", () => {
  it("is not ready with a first name alone, and says so once both fields were left", () => {
    const values = with_({ prenom: "Léa" });
    expect(getReadiness(values, { prenom: true }, true)).toMatchObject({ ready: false, helper: "Termine le champ en cours." });
    expect(getReadiness(values, { prenom: true, nom: true }, true)).toMatchObject({
      ready: false,
      helper: "Corrige le champ signalé.",
    });
  });

  it("is ready with the first and last name and the consent", () => {
    const readiness = getReadiness(with_({ prenom: "Léa", nom: "Martin" }), {}, true);
    expect(readiness).toMatchObject({ ready: true, startCount: 2 });
  });
});

describe("isTouched", () => {
  it("waits for both fields of the name before showing their error", () => {
    expect(isTouched("prenom", { prenom: true })).toBe(false);
    expect(isTouched("prenom", { prenom: true, nom: true })).toBe(true);
    expect(isTouched("email", { email: true })).toBe(true);
  });
});
