import { describe, expect, it } from "vitest";
import found from "@/tests/fixtures/tavily/found.json";
import { tavilyResponseSchema } from "./tavily/schema";
import { phoneFormats, toRecords } from "./web-pages";

describe("toRecords", () => {
  it("keeps only the pages that really cite the identifier, with their address and title", () => {
    // The page text is used to check the citation, never kept: it may name other people.
    expect(toRecords(tavilyResponseSchema.parse(found), ["lea.martin@exemple.ch"])).toStrictEqual([
      {
        about: "subject",
        fields: [
          {
            field: "I1",
            value: "https://club.example/resultats-2026",
            page: { title: "Résultats course populaire 10 km - Club Exemple" },
          },
        ],
        identifiers: [],
      },
    ]);
  });

  it("finds a citation whatever its case", () => {
    const records = toRecords(tavilyResponseSchema.parse(found), ["LEA.MARTIN@EXEMPLE.CH"]);
    expect(records).toHaveLength(1);
  });

  describe("phone number directories", () => {
    const page = (content: string) =>
      tavilyResponseSchema.parse({ results: [{ url: "https://annuaire.example/0791234500.html", title: "Numéros", content }] });
    const forms = phoneFormats("+41791234567");

    it("drops a page that lists more than 5 numbers: a directory of number ranges, not about the visitor", () => {
      const list = "0791234500 0791234511 0791234522 0791234567 079 123 45 89 +41791234590";
      expect(toRecords(page(list), forms, { dropNumberLists: true })).toEqual([]);
    });

    it("keeps a page with a few numbers, and a list when searching an email", () => {
      expect(toRecords(page("Contact : 079 123 45 67 ou 032 000 00 00"), forms, { dropNumberLists: true })).toHaveLength(1);
      const list = "0791234500 0791234511 0791234522 0791234567 0791234589 0791234590";
      expect(toRecords(page(list), forms)).toHaveLength(1);
    });
  });
});

describe("phoneFormats", () => {
  it("writes a Swiss number in the three usual ways", () => {
    expect(phoneFormats("+41791234567")).toEqual(["+41791234567", "0791234567", "079 123 45 67"]);
  });

  it("keeps a foreign number as it is", () => {
    expect(phoneFormats("+33612345678")).toEqual(["+33612345678"]);
  });
});
