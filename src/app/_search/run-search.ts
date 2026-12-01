import type { InvestigationEvent } from "@/server/investigation";
import { splitNdjson } from "./ndjson";

export type SearchOutcome =
  | "done"
  /** The stream ended, broke or was damaged before its last event: what was received is kept. */
  | "interrupted"
  /** The server refused the input (400). */
  | "refused"
  /** Any other error answer, or no answer. */
  | "failed"
  /** Cancelled by the visitor or replaced by a new search. */
  | "aborted";

/** Sends one round to /api/search and gives the events as they arrive. Never throws. */
export async function runSearch(
  body: Record<string, unknown>,
  signal: AbortSignal,
  onEvents: (events: InvestigationEvent[]) => void,
): Promise<SearchOutcome> {
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  let done = false;
  const give = (received: unknown[]) => {
    const events = received as InvestigationEvent[];
    if (events.length === 0 || signal.aborted) return;
    done ||= events.some((e) => e.type === "done");
    onEvents(events);
  };
  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (response.status === 400) return "refused";
    if (!response.ok || !response.body) return "failed";
    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { value, done: ended } = await reader.read();
      if (signal.aborted) return "aborted";
      if (ended) break;
      const { events, rest } = splitNdjson(buffer + decoder.decode(value, { stream: true }));
      buffer = rest;
      give(events);
    }
    // A last line without "\n" is still an event.
    const last = (buffer + decoder.decode()).trim();
    if (last !== "") give([JSON.parse(last)]);
  } catch {
    if (signal.aborted) return "aborted";
    if (!reader) return "failed";
    // After a damaged line the answer is still open: closing it stops the engine. A broken one is closed already.
    await reader.cancel().catch(() => undefined);
  }
  if (signal.aborted) return "aborted";
  return done ? "done" : "interrupted";
}
