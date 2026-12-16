import "server-only";

/** Lowercase words without accents; letters, digits and hyphens stay inside a word (T10). */
function words(name: string): string[] {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}-]+/u)
    .filter((word) => word !== "");
}

/**
 * True when every word of the confirmed name (first name and last name, at least two) is a whole word of
 * the displayed name. "Léa Martin (@lmartin_06) • Instagram" matches "Lea Martin"; "Léa Martinez" does not.
 */
export function nameMatches(displayed: string, confirmed: string): boolean {
  const wanted = words(confirmed);
  if (wanted.length < 2) return false;
  const present = new Set(words(displayed));
  return wanted.every((word) => present.has(word));
}

/**
 * Where one name ends in a list: punctuation, a line break, the "…" between two parts of an extract.
 * A comma too, so "Martin, Léa" is lost: it cannot be told from two people (T28).
 */
const NAME_BREAK = /[,;:|•·…/()[\]\n\r\t]|\.(?:\s|$)/u;

/**
 * Stricter than nameMatches, for a page that may list many people (T6): the words of the name follow each
 * other inside one part of the text, as written or last name first ("Costa Léa" for "Léa Costa", "De Almeida
 * Costa Léa" for "Léa De Almeida Costa"). "Léa Dupont, Paul Martin" holds "Léa" and "Martin", not "Léa Martin".
 */
export function nameSideBySide(text: string, name: string): boolean {
  const wanted = words(name);
  if (wanted.length < 2) return false;
  // The first name is unknown inside the name: every split into "first part, last part" is tried.
  const orders = wanted.map((_, k) => [...wanted.slice(k), ...wanted.slice(0, k)]);
  return text.split(NAME_BREAK).some((part) => {
    const present = words(part);
    return orders.some((order) => present.some((_, i) => order.every((word, j) => present[i + j] === word)));
  });
}
