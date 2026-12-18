import "server-only";
import { createHash } from "node:crypto";
import { fetchJson } from "@/server/providers/http";

const PUBLIC_URL = "https://leakcheck.io/api/public";

/** The public API allows one request per second (docs.leakcheck.io); a little more, to stay under. */
const INTERVAL_MS = 1100;

/** When the next call may leave. Shared by every investigation of the server: the limit is per API, not per visitor. */
let nextAt = 0;

function waitTurn(signal: AbortSignal): Promise<void> {
  const now = Date.now();
  const at = Math.max(now, nextAt);
  nextAt = at + INTERVAL_MS;
  if (at === now) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, at - now);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });
}

/** LeakCheck accepts the SHA-256 of an email, cut to 24 characters: the email itself is never sent (T29). */
export function emailHash(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 24);
}

/** Raw JSON body. « Not found » comes with HTTP 200 and `success: false`. */
export async function lookup(check: string, signal: AbortSignal): Promise<unknown | null> {
  await waitTurn(signal);
  return fetchJson("leakcheck", `${PUBLIC_URL}?check=${encodeURIComponent(check)}`, signal);
}
