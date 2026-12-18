import "server-only";
import type { Identifier } from "@/server/domain/identifier";
import type { DorkContext, DorkKind, DorkResult, Source, SourceInspection } from "@/server/domain/source";
import { search } from "./client";
import { buildDorks, runDorks } from "../dorks";
import { phoneFormats, toRecords } from "../web-pages";
import { tavilyResponseSchema } from "./schema";

/** 12 in the first round, 2 in the second (T5, T31): the last dorks were dropped once values were found. */
const MAX_SEARCHES = 12;

/**
 * Web search (field I1). Only EMAIL and TEL: a page found from a pseudo has no field to compare,
 * so it would only be counted as « possible » and waste a search.
 */
export function tavily(
  apiKey: string,
  // Only the value dorks when Serper runs the others (T33).
  dorkKinds: readonly DorkKind[] = ["value", "pseudo", "keyword"],
): Source {
  async function inspect(input: Identifier, signal: AbortSignal): Promise<SourceInspection> {
    const forms = input.type === "EMAIL" ? [input.value] : input.type === "TEL" ? phoneFormats(input.value) : null;
    if (!forms) return { raw: null, parsed: null, records: [] };
    const raw = await search(forms.map((f) => `"${f}"`).join(" OR "), apiKey, signal);
    if (raw === null) return { raw: null, parsed: null, records: [] };
    const parsed = tavilyResponseSchema.safeParse(raw);
    if (!parsed.success) throw new Error("tavily: invalid response");
    return { raw, parsed: parsed.data, records: toRecords(parsed.data, forms, { dropNumberLists: input.type === "TEL" }) };
  }

  async function dork(context: DorkContext, maxCalls: number, signal: AbortSignal): Promise<DorkResult> {
    const dorks = buildDorks(context).filter((d) => dorkKinds.includes(d.kind));
    return runDorks(dorks, context.name, maxCalls, async (d, query) => {
      const raw = await search(query, apiKey, signal, { country: "switzerland", includeDomains: d.includeDomains });
      const parsed = tavilyResponseSchema.safeParse(raw ?? { results: [] });
      if (!parsed.success) throw new Error("tavily: invalid response");
      return parsed.data.results;
    });
  }

  return {
    id: "tavily",
    accepts: ["EMAIL", "TEL"],
    maxCallsPerInvestigation: MAX_SEARCHES,
    inspect,
    dork,
    investigate: async (input, signal) => (await inspect(input, signal)).records,
  };
}
