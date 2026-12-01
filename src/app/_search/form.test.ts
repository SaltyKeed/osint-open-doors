import { describe, expect, it } from "vitest";
import { draftProblem, EMPTY_DRAFT, toInput, type Draft } from "./form";

// All values below are invented test data.

const draft = (values: Partial<Draft>): Draft => ({ ...EMPTY_DRAFT, consent: true, ...values });

describe("draftProblem", () => {
  it("starts with the consent not given", () => {
    expect(EMPTY_DRAFT.consent).toBe(false);
  });

  it.each<[string, Partial<Draft>, ReturnType<typeof draftProblem>]>([
    ["nothing typed", {}, "empty"],
    ["only spaces", { email: "  ", firstName: " " }, "empty"],
    ["a first name without a last name", { firstName: "Léa" }, "name"],
    ["a last name with a first name made of spaces", { firstName: " ", lastName: "Martin" }, "name"],
    ["an email and a first name alone", { email: "lea@exemple.ch", firstName: "Léa" }, "name"],
    ["an email without consent", { email: "lea@exemple.ch", consent: false }, "consent"],
    ["an email with consent", { email: "lea@exemple.ch" }, null],
    ["a full name with consent", { firstName: "Léa", lastName: "Martin" }, null],
  ])("%s", (_label, values, expected) => {
    expect(draftProblem(draft(values))).toBe(expected);
  });
});

describe("toInput", () => {
  it("trims the values and leaves out the empty ones: the server refuses an empty text", () => {
    expect(toInput(draft({ email: " lea@exemple.ch ", phone: "  ", pseudo: "lmartin_06" }))).toEqual({
      consent: true,
      email: "lea@exemple.ch",
      pseudo: "lmartin_06",
    });
  });
});
