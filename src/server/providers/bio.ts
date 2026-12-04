import "server-only";
import { identifierKey, normalizeIdentifier, type Identifier } from "@/server/domain/identifier";

/** Addresses and emails of a bio, without the punctuation that ends a sentence. */
export function identifiersOfBio(bio: string, ownAddresses: readonly Identifier[]): Identifier[] {
  const own = new Set(ownAddresses.map(identifierKey));
  const found: Identifier[] = [];
  for (const [address] of bio.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
    const value = address.replace(/[.,;:)]+$/, "");
    const identifier = normalizeIdentifier("PROFIL", value);
    if (identifier && !own.has(identifierKey(identifier))) found.push({ type: "PROFIL", value });
  }
  for (const [email] of bio.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
    const value = email.replace(/[.,;:)]+$/, "");
    if (normalizeIdentifier("EMAIL", value)) found.push({ type: "EMAIL", value });
  }
  return found;
}
