import { describe, expect, it } from "vitest";
import { nameMatches, nameSideBySide } from "./name-match";

// All values below are invented test data.

describe("nameMatches", () => {
  it.each([
    ["Léa Martin", "Léa Martin"],
    ["LEA MARTIN", "Léa Martin"],
    ["Léa Martin (@lmartin_06) • Instagram", "Lea Martin"],
    ["Martin Léa", "Léa Martin"],
    ["Jean-Pierre Dupont", "Jean-Pierre Dupont"],
  ])("%s matches %s", (displayed, confirmed) => expect(nameMatches(displayed, confirmed)).toBe(true));

  it.each([
    ["Léa Martinez", "Léa Martin"],
    ["Léa", "Léa Martin"],
    ["lmartin_06", "Léa Martin"],
    ["", "Léa Martin"],
  ])("%s does not match %s", (displayed, confirmed) => expect(nameMatches(displayed, confirmed)).toBe(false));
});

describe("nameSideBySide", () => {
  it.each([
    ["Résultats : Léa Martin, 2e", "Léa Martin"],
    ["MARTIN Léa (Neuchâtel)", "Lea Martin"],
    // A list of graduates in a press review PDF: last name first, then the town (T32).
    ["Dupont Paul, Bienne. Da Costa Martin Léa, Tramelan. Droz Loan, Tramelan.", "Léa Da Costa Martin"],
    // Last name first, as on a Datasport page; the last name has several words.
    ["De Almeida Costa Léa - Course de Noël", "Léa De Almeida Costa"],
  ])("%s holds %s side by side", (text, name) => expect(nameSideBySide(text, name)).toBe(true));

  it.each([
    // Two people of a list: the first name of one, the last name of the other.
    ["Léa Dupont, Paul Martin", "Léa Martin"],
    // Two authors: every word of the name in order, but across a comma.
    ["Léa De Almeida, Costa Paul", "Léa De Almeida Costa"],
    // Authors of an article, with affiliation numbers: the next author starts after the comma.
    ["1,3*Paul Léa De Almeida, 2Costa Marc", "Léa De Almeida Costa"],
    // Same words, two people: "Martin, Léa" cannot be told from the end of one name and the start of another.
    ["Martin, Léa", "Léa Martin"],
    ["Léa\nMartin", "Léa Martin"],
    ["Léa … Martin", "Léa Martin"],
    // Words reversed one by one are not a way to write a name.
    ["Costa Almeida De Léa", "Léa De Almeida Costa"],
    ["Léa Martinez", "Léa Martin"],
    ["Léa", "Léa Martin"],
  ])("%s does not hold %s side by side", (text, name) => expect(nameSideBySide(text, name)).toBe(false));
});
