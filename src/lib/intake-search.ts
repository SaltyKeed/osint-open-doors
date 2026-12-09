// From the welcome screen to the search engine. Runs in the browser: only types come from server code (T12).
import type { Draft } from "@/app/_search/form";
import type { SearchInput } from "@/app/_search/rounds";
import type { FieldCode } from "@/shared/fiche-fields";
import { maskValue } from "@/shared/masking";
import { normalizeSwissPhone } from "@/shared/phone";
import type { FieldId, FieldValues } from "./validation";

/**
 * The screen's values as the body of /api/search, and as the draft of the /osint page (same values there).
 * The engine needs the first and last name together: one without the other is left out (the form already
 * refuses it, this is a second guard).
 */
export function toSearch(values: FieldValues): { input: SearchInput; draft: Draft } {
  const email = values.email.trim();
  const phone = values.tel.trim();
  const pseudo = values.pseudo.trim();
  const hasName = values.prenom.trim() !== "" && values.nom.trim() !== "";
  const firstName = hasName ? values.prenom.trim() : "";
  const lastName = hasName ? values.nom.trim() : "";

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

/** The other way: the draft kept by the SearchProvider, when the welcome screen comes back from a lab. */
export function fromDraft(draft: Draft): FieldValues {
  return { email: draft.email, tel: draft.phone, pseudo: draft.pseudo, prenom: draft.firstName, nom: draft.lastName };
}

// The field whose mask fits each lead, the same as for the identifiers of the trail on /osint.
const LEAD_MASK: Record<FieldId, FieldCode> = { email: "B1", tel: "B2", pseudo: "F1", prenom: "A1", nom: "A1" };

/** A lead of the life sheet as it is shown: masked, like every value on screen (CLAUDE.md, invariants). */
export function maskLead(id: FieldId, value: string): string {
  const field = LEAD_MASK[id];
  const trimmed = value.trim();
  if (id === "tel") return maskValue(field, normalizeSwissPhone(trimmed) ?? "");
  return maskValue(field, trimmed);
}
