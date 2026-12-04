import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT } from "./form";
import { hasVisitorData, idleStep } from "./idle";

// All values below are invented test data.

describe("idleStep", () => {
  it.each([
    [0, "active"],
    [179_999, "active"],
    [180_000, "warning"],
    [209_999, "warning"],
    [210_000, "erase"],
    // The computer slept for 10 minutes: erased at once, without a warning.
    [600_000, "erase"],
    // The clock went back: nothing is erased.
    [-5_000, "active"],
  ])("after %i ms the state is %s", (elapsed, state) => {
    expect(idleStep(1_000_000 + elapsed, 1_000_000).state).toBe(state);
  });

  it("counts the seconds left during the warning", () => {
    expect(idleStep(180_000, 0).secondsLeft).toBe(30);
    expect(idleStep(209_001, 0).secondsLeft).toBe(1);
    expect(idleStep(10_000, 0).secondsLeft).toBe(0);
  });
});

describe("hasVisitorData", () => {
  it("finds nothing on the home page with an empty form and no search", () => {
    expect(hasVisitorData("/", EMPTY_DRAFT, 0)).toBe(false);
    expect(hasVisitorData("/osint", EMPTY_DRAFT, 0)).toBe(false);
  });

  it("does not count a first name made of spaces", () => {
    expect(hasVisitorData("/", { ...EMPTY_DRAFT, firstName: "   " }, 0)).toBe(false);
  });

  it.each([
    ["a pseudo", { ...EMPTY_DRAFT, pseudo: "lea_test" }, 0],
    ["the ticked consent", { ...EMPTY_DRAFT, consent: true }, 0],
    ["an event", EMPTY_DRAFT, 1],
  ])("finds data with %s", (_, draft, events) => {
    expect(hasVisitorData("/", draft, events)).toBe(true);
  });

  it("keeps finding data after a lab was visited: Next.js keeps its page hidden with its state", () => {
    expect(hasVisitorData("/", EMPTY_DRAFT, 0, true)).toBe(true);
  });

  it("always finds data on a lab: the menu does not know its state", () => {
    expect(hasVisitorData("/labos/mot-de-passe", EMPTY_DRAFT, 0)).toBe(true);
  });
});
