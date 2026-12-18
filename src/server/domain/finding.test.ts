import { describe, expect, it } from "vitest";
import { findingKey, mergeFindings, type Finding } from "./finding";
import type { Identifier } from "./identifier";
import type { BreachDetails } from "./source";

// All values below are invented test data.

const email: Identifier = { type: "EMAIL", value: "lea.martin@example.ch" };
const phone: Identifier = { type: "TEL", value: "+41791234567" };
const pseudo: Identifier = { type: "PSEUDO", value: "lmartin_06" };

function finding(overrides: Partial<Finding>): Finding {
  return { field: "C1", value: "Neuchâtel", sources: ["a"], confidence: "confirmed", path: [email], ...overrides };
}

describe("mergeFindings", () => {
  it("merges two writings of the same phone number", () => {
    const merged = mergeFindings([
      finding({ field: "B2", value: "079 123 45 67", sources: ["a"] }),
      finding({ field: "B2", value: "+41791234567", sources: ["b"] }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.sources).toEqual(["a", "b"]);
    expect(merged[0]?.value).toBe("079 123 45 67");
  });

  it("merges emails that differ only by case", () => {
    const merged = mergeFindings([
      finding({ field: "B1", value: "Lea@Example.ch" }),
      finding({ field: "B1", value: "lea@example.ch" }),
    ]);
    expect(merged).toHaveLength(1);
  });

  it("keeps the same value in two different fields apart", () => {
    const merged = mergeFindings([finding({ field: "C1" }), finding({ field: "C2" })]);
    expect(merged).toHaveLength(2);
  });

  it("keeps contradictory values", () => {
    const merged = mergeFindings([finding({ value: "Neuchâtel" }), finding({ value: "Lausanne" })]);
    expect(merged.map((f) => f.value)).toEqual(["Neuchâtel", "Lausanne"]);
  });

  it("keeps probable when a value is found as to confirm and as probable", () => {
    const merged = mergeFindings([finding({ confidence: "to_confirm" }), finding({ confidence: "probable" })]);
    expect(merged[0]?.confidence).toBe("probable");
    const reversed = mergeFindings([finding({ confidence: "probable" }), finding({ confidence: "to_confirm" })]);
    expect(reversed[0]?.confidence).toBe("probable");
  });

  it("keeps the highest confidence", () => {
    const merged = mergeFindings([finding({ confidence: "possible" }), finding({ confidence: "probable" })]);
    expect(merged[0]?.confidence).toBe("probable");
  });

  it("keeps the shortest path", () => {
    const merged = mergeFindings([finding({ path: [email, phone, pseudo] }), finding({ path: [email] })]);
    expect(merged[0]?.path).toEqual([email]);
  });

  it("lists a source once", () => {
    const merged = mergeFindings([finding({ sources: ["a"] }), finding({ sources: ["a"] })]);
    expect(merged[0]?.sources).toEqual(["a"]);
  });

  it("returns an empty list for an empty list", () => {
    expect(mergeFindings([])).toEqual([]);
  });

  describe("breach details", () => {
    const breach = (details: Partial<BreachDetails>): Finding =>
      finding({
        field: "H1",
        value: "ExampleShop",
        breach: { domain: null, year: null, dataTypes: [], records: null, verified: false, ...details },
      });

    it("joins the data types of both sources, each once", () => {
      const merged = mergeFindings([breach({ dataTypes: ["email", "password"] }), breach({ dataTypes: ["password", "phone"] })]);
      expect(merged[0]?.breach?.dataTypes).toEqual(["email", "password", "phone"]);
    });

    it("keeps the first known domain, year and record count", () => {
      const merged = mergeFindings([
        breach({ domain: null, year: null, records: 1200 }),
        breach({ domain: "exampleshop.test", year: 2019, records: 900 }),
      ]);
      expect(merged[0]?.breach).toMatchObject({ domain: "exampleshop.test", year: 2019, records: 1200 });
    });

    it("is verified when one source says so", () => {
      const merged = mergeFindings([breach({ verified: false }), breach({ verified: true })]);
      expect(merged[0]?.breach?.verified).toBe(true);
    });

    it("keeps the details when only the second source has them", () => {
      const merged = mergeFindings([finding({ field: "H1", value: "ExampleShop" }), breach({ year: 2019 })]);
      expect(merged[0]?.breach?.year).toBe(2019);
    });
  });

  it("keeps the infection details of the first source that has them", () => {
    const infection = { date: "2026-03-14", operatingSystem: "Windows 11 Home", stolenCredentials: 87 };
    const merged = mergeFindings([
      finding({ field: "H5", value: "2026-03-14" }),
      finding({ field: "H5", value: "2026-03-14", infection }),
    ]);
    expect(merged[0]?.infection).toEqual(infection);
  });

  it("keeps the page title of the first source that has it", () => {
    const merged = mergeFindings([
      finding({ field: "I1", value: "https://club.example/resultats" }),
      finding({ field: "I1", value: "https://club.example/resultats", page: { title: "Résultats 10 km" } }),
    ]);
    expect(merged[0]?.page).toEqual({ title: "Résultats 10 km" });
  });

  it("keeps the profile details of the first F2 finding that has them", () => {
    const profile = { name: "Léa Martin", photo: "https://cdn.exemple.ch/p.jpg" };
    const address = "https://site-a.exemple.ch/lmartin_06";
    const merged = mergeFindings([
      finding({ field: "F2", value: address }),
      finding({ field: "F2", value: address, profile }),
      finding({ field: "F2", value: address, profile: { name: "Autre" } }),
    ]);
    expect(merged[0]?.profile).toEqual(profile);
  });

  it("does not modify the findings it receives", () => {
    const first = finding({ sources: ["a"] });
    mergeFindings([first, finding({ sources: ["b"] })]);
    expect(first.sources).toEqual(["a"]);
  });
});

describe("findingKey: account addresses", () => {
  it("compares two addresses of the same account whatever their form", () => {
    expect(findingKey("F2", "https://www.Site.ch/Lea/")).toBe(findingKey("F2", "http://site.ch/lea"));
  });

  it("strips many trailing slashes quickly (no regex that backtracks)", () => {
    const start = performance.now();
    const key = findingKey("F2", `https://site.ch/lea${"/".repeat(50_000)}x`);
    expect(performance.now() - start).toBeLessThan(200);
    expect(key).toBe(`F2:site.ch/lea${"/".repeat(50_000)}x`);
    expect(findingKey("F2", `https://site.ch/lea${"/".repeat(50_000)}`)).toBe("F2:site.ch/lea");
  });

  it("keeps two accounts apart", () => {
    expect(findingKey("F2", "https://site.ch/lea")).not.toBe(findingKey("F2", "https://site.ch/leo"));
  });

  it("makes one finding of the same account found by WhatsMyName and Maigret", () => {
    const merged = mergeFindings([
      finding({ field: "F2", value: "https://www.site.ch/lea/", sources: ["whatsmyname"], path: [pseudo] }),
      finding({ field: "F2", value: "http://site.ch/lea", sources: ["maigret"], path: [pseudo] }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.sources).toEqual(["whatsmyname", "maigret"]);
  });
});

describe("findingKey: breach names (T29)", () => {
  it("is the same breach whatever the case and the final domain extension", () => {
    expect(findingKey("H1", "ExampleShop")).toBe(findingKey("H1", "exampleshop.com"));
    expect(findingKey("H1", "Example Shop")).toBe(findingKey("H1", "example shop.co"));
  });

  it("keeps two different breaches apart", () => {
    expect(findingKey("H1", "ExampleShop")).not.toBe(findingKey("H1", "ExampleStore.com"));
  });
});
