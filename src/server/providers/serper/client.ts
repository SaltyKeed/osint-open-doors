import "server-only";
import { fetchJson } from "@/server/providers/http";

const SEARCH_URL = "https://google.serper.dev/search";

/** One Google search through Serper (1 credit), in Switzerland and in French. */
export function search(query: string, apiKey: string, signal: AbortSignal): Promise<unknown | null> {
  return fetchJson("serper", SEARCH_URL, signal, { "X-API-KEY": apiKey }, { q: query, gl: "ch", hl: "fr", num: 10 });
}
