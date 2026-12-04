import type { SearchInput } from "./rounds";

/** What is typed in the form, not checked yet: the server decides what is valid (T8). */
export interface Draft {
  email: string;
  phone: string;
  pseudo: string;
  firstName: string;
  lastName: string;
  consent: boolean;
}

export const EMPTY_DRAFT: Draft = { email: "", phone: "", pseudo: "", firstName: "", lastName: "", consent: false };

export const TEXT_FIELDS = ["email", "phone", "pseudo", "firstName", "lastName"] as const;

export type DraftProblem = "empty" | "name" | "consent";

/** Null when the draft can be sent. */
export function draftProblem(draft: Draft): DraftProblem | null {
  if (TEXT_FIELDS.every((field) => draft[field].trim() === "")) return "empty";
  if ((draft.firstName.trim() === "") !== (draft.lastName.trim() === "")) return "name";
  return draft.consent ? null : "consent";
}

/** Empty fields are left out: the server refuses an empty text. Only for a draft without problem. */
export function toInput(draft: Draft): SearchInput {
  const input: SearchInput = { consent: true };
  for (const field of TEXT_FIELDS) {
    const value = draft[field].trim();
    if (value) input[field] = value;
  }
  return input;
}
