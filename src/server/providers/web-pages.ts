import type { SourceRecord } from "@/server/domain/source";
import type { FoundPage } from "./dorks";

/** "+41791234567" → the three ways a Swiss number is written on a web page. */
export function phoneFormats(phone: string): string[] {
  const swiss = /^\+41(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(phone);
  if (!swiss) return [phone];
  const [, a, b, c, d] = swiss;
  return [phone, `0${a}${b}${c}${d}`, `0${a} ${b} ${c} ${d}`];
}

/**
 * One Swiss number as written on a page (0XX XXX XX XX or +41…, with or without separators).
 * shortcut: Swiss numbers only, a list of foreign numbers is not detected; widen it if one shows up.
 */
const PHONE_NUMBER = /(?:\+41\s?|\b0)\d{2}[\s.-]?\d{3}(?:[\s.-]?\d{2}){2}\b/g;

/** Above this many numbers, the page is a directory of number ranges, not a page about the visitor. */
const MAX_NUMBERS = 5;

/**
 * One record per page that really cites one of `forms` (the search engine may return pages that
 * do not). Second whitelist: only the address and the title are kept, never the page text.
 * `dropNumberLists`, for a phone search: a page listing many numbers only shows the visitor's
 * number among its neighbours (telefonforsaljare.nu, mirrors on cloudfront.net).
 */
export function toRecords(raw: { results: readonly FoundPage[] }, forms: string[], { dropNumberLists = false } = {}): SourceRecord[] {
  const wanted = forms.map((f) => f.toLowerCase());
  return raw.results
    .filter((r) => {
      const text = `${r.title} ${r.content ?? ""}`.toLowerCase();
      if (dropNumberLists && (text.match(PHONE_NUMBER)?.length ?? 0) > MAX_NUMBERS) return false;
      return wanted.some((form) => text.includes(form));
    })
    .map((r) => ({
      about: "subject",
      fields: [{ field: "I1", value: r.url, page: { title: r.title.trim() } }],
      identifiers: [],
    }));
}
