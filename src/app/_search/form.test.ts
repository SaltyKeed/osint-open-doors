import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT, toInput, type Draft } from "./form";

// All values below are invented test data.

const draft = (values: Partial<Draft>): Draft => ({ ...EMPTY_DRAFT, consent: true, ...values });

describe("toInput", () => {
  it("trims the values and leaves out the empty ones: the server refuses an empty text", () => {
    expect(toInput(draft({ email: " lea@exemple.ch ", phone: "  ", pseudo: "lmartin_06" }))).toEqual({
      consent: true,
      email: "lea@exemple.ch",
      pseudo: "lmartin_06",
    });
  });
});
