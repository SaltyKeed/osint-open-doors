import "server-only";
import type { Identifier } from "@/server/domain/identifier";
import type { Source, SourceField, SourceInspection, SourceRecord } from "@/server/domain/source";
import { fetchJson } from "../http";
import { identifiersOfBio } from "../bio";
import sitesData from "../../../../maigret/sites.json";
import { profileSchema, searchSchema, type MaigretProfile } from "./schema";

const SITES = Object.values((sitesData as { sites: Record<string, { url?: string; urlMain?: string }> }).sites);
export const MAIGRET_SITE_COUNT = SITES.length;

// Stands for the pseudo in an address template, as in maigret/rules.py.
const SLOT = "pseudo-slot";
const HOSTS = new Set<string>();
const SUFFIXES = new Set<string>();
for (const site of SITES) {
  let host = "";
  try {
    // Every engine template starts with {urlMain}: a forum run by an engine has the host of its urlMain.
    host = new URL((site.url ?? site.urlMain ?? "").replace("{username}", SLOT)).hostname.toLowerCase();
  } catch {
    continue;
  }
  if (host.includes(SLOT)) SUFFIXES.add(host.split(SLOT)[1]!);
  else if (host) {
    const bare = host.replace(/^www\./, "");
    HOSTS.add(bare).add(`www.${bare}`);
  }
}

/** A host of the Maigret list, or one account subdomain of a site that gives each account its own. */
export function isMaigretHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (HOSTS.has(host)) return true;
  return [...SUFFIXES].some((suffix) => host.endsWith(suffix) && !host.slice(0, -suffix.length).includes("."));
}

const EMPTY: SourceInspection = { raw: null, parsed: null, records: [] };

function hostOf(address: string): string | null {
  try {
    return new URL(address).hostname;
  } catch {
    return null;
  }
}

/** Name, photo and city of an account page (T10); the photo only in https. */
function detailFields(found: MaigretProfile): SourceField[] {
  const photo = found.photo?.startsWith("https://") ? found.photo : undefined;
  return [
    ...(found.name ? [{ field: "A1" as const, value: found.name }] : []),
    ...(photo ? [{ field: "A5" as const, value: photo }] : []),
    // The engine drops it for an account to confirm: the city of a stranger is never shown (T9, T15).
    ...(found.location ? [{ field: "C1" as const, value: found.location }] : []),
  ];
}

async function search(input: Identifier, baseUrl: string, signal: AbortSignal): Promise<SourceInspection> {
  const raw = await fetchJson("maigret", `${baseUrl}/search`, signal, {}, { pseudo: input.value });
  if (raw === null) return EMPTY;
  const parsed = searchSchema.safeParse(raw);
  // A fixed message: zod would quote the answer, which holds the accounts of the visitor.
  if (!parsed.success) throw new Error("maigret: invalid response");
  const records: SourceRecord[] = parsed.data.accounts.map((account) => {
    const details = detailFields(account);
    const name = details.find((f) => f.field === "A1")?.value;
    const photo = details.find((f) => f.field === "A5")?.value;
    const profile = { ...(name && { name }), ...(photo && { photo }) };
    return {
      about: "subject",
      fields: [{ field: "F2", value: account.url, ...(Object.keys(profile).length > 0 && { profile }) }, ...details],
      identifiers: [],
    };
  });
  return { raw, parsed: parsed.data, records };
}

async function readProfile(input: Identifier, baseUrl: string, signal: AbortSignal): Promise<SourceInspection> {
  const host = hostOf(input.value);
  // Only an account of its list: the service would refuse any other address anyway.
  if (!host || !isMaigretHost(host)) return EMPTY;
  const raw = await fetchJson("maigret", `${baseUrl}/profile`, signal, {}, { url: input.value });
  if (raw === null) return EMPTY;
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) throw new Error("maigret: invalid response");
  const fields = detailFields(parsed.data);
  const cited = parsed.data.bio ? identifiersOfBio(parsed.data.bio, [input]) : [];
  const records: SourceRecord[] = [
    ...(fields.length > 0 ? [{ about: "subject" as const, fields, identifiers: [] }] : []),
    // A bio also cites other people: at most probable, never searched again (T10).
    ...(cited.length > 0 ? [{ about: "subject" as const, mentioned: true, fields: [], identifiers: cited }] : []),
  ];
  return { raw, parsed: parsed.data, records };
}

/** Maigret service of the compose (T15), reachable only on the internal network. */
export function maigret(baseUrl: string): Source {
  const base = baseUrl.replace(/\/+$/, "");
  const inspect = (input: Identifier, signal: AbortSignal): Promise<SourceInspection> => {
    if (input.type === "PSEUDO") return search(input, base, signal);
    if (input.type === "PROFIL") return readProfile(input, base, signal);
    return Promise.resolve(EMPTY);
  };
  return {
    id: "maigret",
    accepts: ["PSEUDO", "PROFIL"],
    sitesChecked: MAIGRET_SITE_COUNT,
    // The service stops at 38 seconds and gives back what it found so far.
    callTimeoutMs: 45_000,
    inspect,
    investigate: async (input, signal) => (await inspect(input, signal)).records,
  };
}
