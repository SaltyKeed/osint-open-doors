import "server-only";
import { nameSideBySide } from "@/server/domain/name-match";
import { SourceQuotaError, type DorkContext, type DorkKind, type DorkResult, type SourceRecord } from "@/server/domain/source";
import type { FieldCode } from "@/shared/fiche-fields";

export interface Dork {
  kind: DorkKind;
  field: FieldCode;
  query: string;
  /** At least one of these words must be in the title or the extract. */
  second: string[];
  includeDomains?: string[];
  /** The page address must be on one of these domains. */
  site?: string[];
  /** Sent first with the cantons, then once more without them if nothing was kept. */
  romandie: boolean;
  /** The field of a kept page, when it depends on its site (T31). */
  fieldFor?: (url: string) => FieldCode;
}

export const ROMANDIE = "(Neuchâtel OR Vaud OR Genève OR Fribourg OR Valais OR Jura)";

/** Swiss press (SOURCES.md, section 4). */
export const PRESS_DOMAINS = [
  "arcinfo.ch",
  "rts.ch",
  "20min.ch",
  "lenouvelliste.ch",
  "laliberte.ch",
  "tdg.ch",
  "24heures.ch",
  "lecourrier.ch",
  // Jura and Neuchâtel (T34): a press review of a school there cited a visitor.
  "rfj.ch",
  "lqj.ch",
  "journaldujura.ch",
  "rtn.ch",
];

/**
 * Sports results sites (T27): Datasport has one page per runner and per race, the others publish
 * rankings. Tested on 2026-12-16: Tavily indexes these pages, amateurs included.
 */
export const SPORT_DOMAINS = ["datasport.com", "football.ch", "swiss-athletics.ch", "swiss-ski.ch", "swimrankings.net"];

/** Where young people often have a public profile under their pseudo (T27). */
const PLATFORMS = ["instagram.com", "tiktok.com", "facebook.com", "strava.com", "twitch.tv", "youtube.com", "reddit.com"];

/** Where young people often have a profile under their real name (T34). */
const SOCIAL_NETWORKS = ["instagram.com", "tiktok.com", "facebook.com"];


/** The field of a page found by the name alone: its site or its kind of file says what it is (T34). */
const pageField = (url: string): FieldCode => {
  if (onDomain(url, SPORT_DOMAINS)) return "G1";
  if (onDomain(url, PRESS_DOMAINS)) return "G3";
  return /\.(pdf|xlsx|docx)(?:$|[?#])/i.test(url) ? "I3" : "I1";
};

/** A double quote would end the phrase early and change the query. */
const clean = (value: string) => value.replaceAll('"', "").replace(/\s+/g, " ").trim();

/** Lowercase without accents, to compare words. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** The shortest value has the fewest words, so the most pages. */
const shortest = (values: string[] = []) => values.map(clean).filter(Boolean).sort((a, b) => a.length - b.length)[0];

/** The applicable dorks: values, pseudo, then the keywords, PDF first (T30). */
export function buildDorks(context: DorkContext): Dork[] {
  const name = context.name ? clean(context.name) : "";
  const dorks: Dork[] = [];
  const byValue = (field: FieldCode, value: string | undefined) => {
    if (name && value) dorks.push({ kind: "value", field, query: `"${name}" "${value}"`, second: [value], romandie: false });
  };
  byValue("I1", shortest(context.values.C1));
  byValue("E1", shortest(context.values.E1));
  byValue("D1", shortest([...(context.values.D1 ?? []), ...(context.values.ORGA ?? [])]));
  if (context.onlyValues) return dorks;

  const pseudo = context.pseudo ? clean(context.pseudo.value) : "";
  if (pseudo) {
    dorks.push({
      kind: "pseudo",
      field: "F2",
      query: `"${pseudo}" ${PLATFORMS.map((d) => `site:${d}`).join(" OR ")}`,
      second: [pseudo],
      site: PLATFORMS,
      // A profile page rarely names a canton: the platforms already narrow the search, a retry would waste a credit.
      romandie: false,
    });
    // A rare pseudo names one person: any page that cites it (forum, ranking) is about the visitor (T34).
    if (context.pseudo?.rare) dorks.push({ kind: "pseudo", field: "I1", query: `"${pseudo}"`, second: [pseudo], romandie: false });
  }
  if (!name) return dorks;
  const keyword = (field: FieldCode, query: string, extra: Partial<Dork> = {}) =>
    dorks.push({ kind: "keyword", field, query, second: [], romandie: true, ...extra });
  // The PDF dork first (T30): the Tavily budget is shared with the email and phone searches, and the last
  // sends of a full investigation are cut. With the cantons: a real PDF was found only with them (T32).
  // PDF only: with filetype:pdf OR filetype:xlsx, Google drops the filter and returns web pages (T35).
  keyword("I3", `"${name}" filetype:pdf`);
  const reversed = context.reversedName ? clean(context.reversedName) : "";
  if (reversed && reversed !== name) keyword("I1", `"${reversed}"`, { fieldFor: pageField });
  keyword("F2", `"${name}" site:linkedin.com/in`, { site: ["linkedin.com"] });
  // Sport and press apart again (T34): with Serper, the sites are written in the query, and Google reads 32
  // words at most. The sites are Swiss and a results page rarely names a canton: no cantons, no retry.
  keyword("G1", `"${name}"`, { includeDomains: SPORT_DOMAINS, romandie: false });
  keyword("G3", `"${name}"`, { includeDomains: PRESS_DOMAINS, romandie: false });
  // A profile page rarely names a canton.
  keyword("F2", `"${name}" ${SOCIAL_NETWORKS.map((d) => `site:${d}`).join(" OR ")}`, { site: SOCIAL_NETWORKS, romandie: false });
  return dorks;
}

/**
 * Lists of people of a network, found by the name: they show strangers who share it, never the visitor alone
 * (T37). A profile or a post of one person stays.
 */
const PEOPLE_LISTS = [
  /(^|\.)facebook\.com\/(public|directory)\//,
  /(^|\.)linkedin\.com\/(pub\/dir|directory)\//,
  /(^|\.)instagram\.com\/explore\//,
  /(^|\.)tiktok\.com\/(discover|search)\b/,
];

function isPeopleList(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    const page = `${hostname.toLowerCase()}${pathname.toLowerCase()}`;
    return PEOPLE_LISTS.some((list) => list.test(page));
  } catch {
    return false;
  }
}

function onDomain(url: string, domains: string[]): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return domains.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

/** True when the page holds the two pieces of information of the dork. The page text is read here only. */
export function keepsPage(
  dork: Dork,
  name: string | undefined,
  page: { url: string; title: string; content?: string | null },
): boolean {
  // A line break, so the last word of the title never sits next to the first word of the extract (T28).
  const text = `${page.title}\n${page.content ?? ""}`;
  // The pseudo dork has no name in its query: the name is not required there.
  if (dork.kind !== "pseudo" && !(name && nameSideBySide(text, name))) return false;
  const domains = dork.site ?? dork.includeDomains;
  if (domains && !onDomain(page.url, domains)) return false;
  if (isPeopleList(page.url)) return false;
  if (dork.second.length === 0) return true;
  // A pseudo often sits in the address only (instagram.com/lmartin_06).
  const haystack = fold(dork.kind === "pseudo" ? `${page.url} ${text}` : text);
  return dork.second.some((word) => haystack.includes(fold(word)));
}

/** A page of a search engine answer: its address, its title and an extract. The extract is only read here. */
export interface FoundPage {
  url: string;
  title: string;
  content?: string | null;
}

/**
 * Runs the dorks with one search engine (Tavily or Serper, T33): first one search per dork, then the retries
 * without the cantons with what is left of the cap. A quota or an abort stops the list; another failure only
 * loses its own dork (T36). The pages already kept stay.
 */
export async function runDorks(
  dorks: Dork[],
  name: string | undefined,
  maxCalls: number,
  search: (dork: Dork, query: string) => Promise<FoundPage[]>,
): Promise<DorkResult> {
  const kept = new Map<Dork, SourceRecord[]>();
  const sends = [
    ...dorks.map((d) => ({ d, query: d.romandie ? `${d.query} ${ROMANDIE}` : d.query, retry: false })),
    ...dorks.filter((d) => d.romandie).map((d) => ({ d, query: d.query, retry: true })),
  ];
  let calls = 0;
  let failed: DorkResult["failed"];
  for (const { d, query, retry } of sends) {
    if (calls >= maxCalls) break;
    if (retry && kept.get(d)?.length) continue;
    calls++;
    try {
      const pages = (await search(d, query))
        .filter((page) => keepsPage(d, name, page))
        .map((page): SourceRecord => ({
          about: "subject",
          dork: d.kind,
          fields: [{ field: d.fieldFor?.(page.url) ?? d.field, value: page.url, page: { title: page.title.trim() } }],
          identifiers: [],
        }));
      kept.set(d, [...(kept.get(d) ?? []), ...pages]);
    } catch (error) {
      if (error instanceof SourceQuotaError) {
        failed = "quota";
        break;
      }
      failed = "error";
      if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) break;
    }
  }
  return { calls, records: [...kept.values()].flat(), ...(failed && { failed }) };
}
