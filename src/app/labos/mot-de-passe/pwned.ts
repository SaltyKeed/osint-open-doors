import { z } from "zod";

// k-anonymity: only the first 5 characters of the SHA-1 leave the computer. The service answers with every
// suffix that starts with them, and the browser looks for the rest of the hash itself (spec, T22).
export const PWNED_RANGE_URL = "https://api.pwnedpasswords.com/range/";

export type PwnedResult = { status: "found"; count: number } | { status: "absent" } | { status: "unavailable" };

// Each line is "35 hex characters:count". Padding lines have a count of 0.
const RANGE = z.array(z.string().regex(/^[0-9A-F]{35}:\d+$/));

export async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/** fetch has no timeout of its own: without one, a silent network would leave the button on "Vérification…". */
export const PWNED_TIMEOUT_MS = 5000;

export async function checkPwned(
  password: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = PWNED_TIMEOUT_MS,
): Promise<PwnedResult> {
  try {
    const hash = await sha1Hex(password);
    // Add-Padding: the size of the answer says nothing about the prefix that was sent.
    const response = await fetchImpl(`${PWNED_RANGE_URL}${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return { status: "unavailable" };
    const lines = RANGE.parse((await response.text()).split(/\r?\n/).filter((line) => line !== ""));
    const suffix = hash.slice(5);
    const line = lines.find((l) => l.startsWith(`${suffix}:`));
    const count = line ? Number(line.slice(36)) : 0;
    return count > 0 ? { status: "found", count } : { status: "absent" };
  } catch {
    // No crypto.subtle outside https or localhost, no network, the timeout, or an unexpected answer: never a crash, never a log.
    return { status: "unavailable" };
  }
}
