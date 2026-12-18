import type { SourceRecord } from "@/server/domain/source";
import type { LeakCheckResponse } from "./schema";

/** "ExampleShop.com" is a domain; "Forum Exemple (2021)" is not. */
const DOMAIN = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

// Second whitelist: each record is a new object built field by field.
export function toRecords(raw: LeakCheckResponse): SourceRecord[] {
  if (!raw.success) return [];
  return raw.sources.map((s) => ({
    about: "subject",
    fields: [
      {
        field: "H1",
        value: s.name,
        breach: {
          domain: DOMAIN.test(s.name) ? s.name.toLowerCase() : null,
          year: /^\d{4}/.test(s.date) ? Number(s.date.slice(0, 4)) : null,
          // The API gives the data types over all the breaches, not breach by breach: never say wrongly that
          // a password leaked on this site (spec of lot 6).
          dataTypes: [],
          records: null,
          verified: false,
        },
      },
    ],
    // LeakCheck names breaches, it gives no new identifier to search.
    identifiers: [],
  }));
}
