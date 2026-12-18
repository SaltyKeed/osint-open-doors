import "server-only";
import type { Identifier } from "@/server/domain/identifier";
import type { Source, SourceInspection } from "@/server/domain/source";
import { emailHash, lookup } from "./client";
import { toRecords } from "./mapper";
import { leakCheckResponseSchema } from "./schema";

/** The public API refuses a shorter query. */
const MIN_LENGTH = 3;

async function inspect(input: Identifier, signal: AbortSignal): Promise<SourceInspection> {
  const check = input.type === "EMAIL" ? emailHash(input.value) : input.type === "PSEUDO" ? input.value : null;
  if (check === null || check.length < MIN_LENGTH) return { raw: null, parsed: null, records: [] };
  const raw = await lookup(check, signal);
  if (raw === null) return { raw: null, parsed: null, records: [] };
  const parsed = leakCheckResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error("leakcheck: invalid response");
  // Fixed message: the error text of the API may quote the input.
  if (!parsed.data.success && parsed.data.error !== "Not found") throw new Error("leakcheck: API error");
  return { raw, parsed: parsed.data, records: toRecords(parsed.data) };
}

/**
 * Public API of LeakCheck (T29): names and dates of the breaches that hold an email or a pseudo, no key,
 * one request per second. A « Powered by LeakCheck » link is shown wherever its results are.
 */
export const leakCheck: Source = {
  id: "leakcheck",
  accepts: ["EMAIL", "PSEUDO"],
  existenceOnly: true,
  inspect,
  investigate: async (input, signal) => (await inspect(input, signal)).records,
};
