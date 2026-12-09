// From the welcome screen to the search engine. Runs in the browser: only types come from server code (T12).
import type { Draft } from "@/app/_search/form";
import type { SearchInput } from "@/app/_search/rounds";
import type { Finding } from "@/server/domain/finding";
import type { FieldCode } from "@/shared/fiche-fields";
import { maskValue } from "@/shared/masking";
import type { FieldId, FieldValues } from "./validation";

/**
 * The screen's values as the body of /api/search, and as the draft of the /osint page (same values there).
 * The engine needs the first and last name together: a name of one word is left out. Locality and birth
 * date only sort namesakes on the screen; the engine does not take them, they are not sent.
 */
export function toSearch(values: FieldValues): { input: SearchInput; draft: Draft } {
  const email = values.email.trim();
  const phone = values.tel.trim();
  const pseudo = values.pseudo.trim();
  const [first = "", ...rest] = values.nom.trim().split(/\s+/);
  const hasName = first !== "" && rest.length > 0;
  const firstName = hasName ? first : "";
  const lastName = hasName ? rest.join(" ") : "";

  const input: SearchInput = { consent: true };
  if (email) input.email = email;
  if (phone) input.phone = phone;
  if (pseudo) input.pseudo = pseudo;
  if (hasName) {
    input.firstName = firstName;
    input.lastName = lastName;
  }
  return { input, draft: { email, phone, pseudo, firstName, lastName, consent: true } };
}

/** The four blocks of the life sheet, each one a category of the life record (CADRAGE.md, section 5). */
const BLOCK_FIELDS = {
  identity: ["A1", "A2", "A3", "A4", "A5"],
  accounts: ["F1", "F2", "F3"],
  breaches: ["H1", "H2", "H3", "H4", "H5"],
  web: ["I1", "I2", "I3"],
} as const satisfies Record<string, readonly FieldCode[]>;

export type SheetBlock = keyof typeof BLOCK_FIELDS;

/** What was found for each block, counting only what the trail shows too: confirmed and probable. */
export function sheetCounts(findings: readonly Finding[]): Record<SheetBlock, number> {
  const shown = findings.filter((f) => f.confidence === "confirmed" || f.confidence === "probable");
  const count = (fields: readonly FieldCode[]) => shown.filter((f) => fields.includes(f.field)).length;
  return {
    identity: count(BLOCK_FIELDS.identity),
    accounts: count(BLOCK_FIELDS.accounts),
    breaches: count(BLOCK_FIELDS.breaches),
    web: count(BLOCK_FIELDS.web),
  };
}

// The field whose mask fits each lead, the same as for the identifiers of the trail on /osint.
const LEAD_MASK: Partial<Record<FieldId, FieldCode>> = { email: "B1", tel: "B2", pseudo: "F1", nom: "A1" };

/** 079 123 45 67, +41 79..., 0041 79... -> +41791234567, the form the phone mask reads. Other numbers: null. */
function swissPhone(value: string): string | null {
  const digits = value.replace(/[\s.()\-]/g, "");
  const national = /^(?:\+41|0041|0)(\d{9})$/.exec(digits);
  return national ? `+41${national[1]}` : null;
}

/** A lead of the life sheet as it is shown: masked, like every value on screen (CLAUDE.md, invariants). */
export function maskLead(id: FieldId, value: string): string {
  const field = LEAD_MASK[id] ?? "J1";
  const trimmed = value.trim();
  if (id === "tel") return maskValue(field, swissPhone(trimmed) ?? "");
  return maskValue(field, trimmed);
}
