import { describe, expect, it } from "vitest";
import { comparedAccountAddress } from "./account-address";

// All values below are invented test data.
describe("comparedAccountAddress", () => {
  it("drops the scheme, www., the case and the last slashes", () => {
    expect(comparedAccountAddress(" https://www.Site.ch/Lea// ")).toBe("site.ch/lea");
    expect(comparedAccountAddress("http://site.ch/lea")).toBe("site.ch/lea");
  });

  it("strips a long run of slashes quickly", () => {
    expect(comparedAccountAddress(`site.ch${"/".repeat(50_000)}`)).toBe("site.ch");
  });
});
