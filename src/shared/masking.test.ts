import { describe, expect, it } from "vitest";
import type { FieldCode } from "./fiche-fields";
import { isWebAddress, maskEmail, maskPhone, maskValue } from "./masking";

// All values below are invented test data.

describe("maskPhone", () => {
  it("keeps the prefix, the operator code and the last two digits", () => {
    expect(maskPhone("+41791234567")).toBe("+41 79 ••• •• 67");
  });

  it.each([["not a phone"], ["079 123 45 67"], [""]])("hides %s completely if not normalized", (input) => {
    expect(maskPhone(input)).toBe("•••");
  });
});

describe("maskEmail", () => {
  it("keeps the first letter and the domain", () => {
    expect(maskEmail("jean.dupont@example.com")).toBe("j•••@example.com");
  });

  it("uses the same number of dots for a short and a long name", () => {
    expect(maskEmail("a@b.ch")).toBe("a•••@b.ch");
    expect(maskEmail("abcdefghijklmnop@b.ch")).toBe("a•••@b.ch");
  });

  it.each([["invalid"], ["@example.com"], ["jean@"], [""]])("hides %s completely if invalid", (input) => {
    expect(maskEmail(input)).toBe("•••");
  });
});

describe("maskValue", () => {
  it.each([
    ["B1", "lea@exemple.ch", "l•••@exemple.ch"],
    ["B2", "+41791234567", "+41 79 ••• •• 67"],
    ["A1", "Léa Martin", "L. M."],
    ["J1", "jean-paul dupont", "J. D."],
    ["F2", "https://www.github.com/lea", "github.com"],
    ["I1", "https://blog.exemple.ch/page?id=3", "exemple.ch"],
    ["F2", "https://leamartin.tumblr.com", "tumblr.com"],
    ["C1", "https://exemple.ch/ville", "exemple.ch"],
    ["A5", "https://img.exemple.ch/a.png", "Photo cachée"],
    ["H1", "Adobe", "Adobe"],
    ["H5", "2024-03-02", "2024-03-02"],
    ["C1", "Neuchâtel", "•••"],
    ["F2", "pas une adresse", "•••"],
    ["A1", "   ", "•••"],
  ])("masks %s %s as %s", (field, value, masked) => {
    expect(maskValue(field as FieldCode, value)).toBe(masked);
  });
});

describe("isWebAddress", () => {
  it.each([
    ["https://a.ch", true],
    ["HTTP://a.ch", true],
    ["javascript:alert(1)", false],
    ["a.ch", false],
  ])("%s is a web address: %s", (value, ok) => {
    expect(isWebAddress(value)).toBe(ok);
  });
});
