import "server-only";
import type { Identifier } from "@/server/domain/identifier";
import type { DorkContext, DorkResult, Source, SourceInspection } from "@/server/domain/source";
import { buildDorks, runDorks, type Dork, type FoundPage } from "../dorks";
import { phoneFormats, toRecords } from "../web-pages";
import { search } from "./client";
import { isGoogleRedirect, serperResponseSchema } from "./schema";

/**
 * The email, the phone and a few found in the investigation, then 8 dorks and their 3 retries (T34).
 * About 150 full investigations with the 2500 free searches.
 */
const MAX_SEARCHES = 16;

/**
 * The free plan refuses a quoted phrase that looks like a domain ("lea.martin": HTTP 400, « Query pattern
 * not allowed for free accounts »): such a pseudo is sent without quotes (T36). An email (with @) is accepted.
 */
const unquoteDomains = (query: string) => query.replace(/"([^"\s@]+\.[^"\s@]+)"/g, "$1");

/** Google has no list of domains to send: the sites become site: operators in the query. */
const withSites = (d: Dork, query: string) =>
  d.includeDomains ? `${query} (${d.includeDomains.map((domain) => `site:${domain}`).join(" OR ")})` : query;

/**
 * Google search through Serper (T33, T34): the email and the phone, as Tavily does, and the dorks of the name
 * and of the pseudo, where Google operators (site:, filetype:) work best. Tavily keeps the value dorks.
 */
export function serper(apiKey: string): Source {
  /** One search; a missing list of results is an empty one. */
  async function pages(query: string, signal: AbortSignal): Promise<FoundPage[]> {
    const parsed = serperResponseSchema.safeParse((await search(unquoteDomains(query), apiKey, signal)) ?? {});
    if (!parsed.success) throw new Error("serper: invalid response");
    return parsed.data.organic
      .filter((r) => !isGoogleRedirect(r.link))
      .map((r) => ({ url: r.link, title: r.title, content: r.snippet }));
  }

  // The email and the phone on Google too (T34): Google knows more pages than Tavily.
  async function inspect(input: Identifier, signal: AbortSignal): Promise<SourceInspection> {
    const forms = input.type === "EMAIL" ? [input.value] : input.type === "TEL" ? phoneFormats(input.value) : null;
    if (!forms) return { raw: null, parsed: null, records: [] };
    const results = await pages(forms.map((f) => `"${f}"`).join(" OR "), signal);
    return { raw: null, parsed: results, records: toRecords({ results }, forms, { dropNumberLists: input.type === "TEL" }) };
  }

  async function dork(context: DorkContext, maxCalls: number, signal: AbortSignal): Promise<DorkResult> {
    const dorks = buildDorks(context).filter((d) => d.kind !== "value");
    return runDorks(dorks, context.name, maxCalls, (d, query) => pages(withSites(d, query), signal));
  }

  return {
    id: "serper",
    accepts: ["EMAIL", "TEL"],
    maxCallsPerInvestigation: MAX_SEARCHES,
    inspect,
    dork,
    investigate: async (input, signal) => (await inspect(input, signal)).records,
  };
}
