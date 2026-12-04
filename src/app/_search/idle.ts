import { TEXT_FIELDS, type Draft } from "./form";

/** Without a click, a key or a movement for this long, the warning opens (T20, lot 4). */
export const IDLE_MS = 180_000;
/** Then this long to answer "Je suis encore là" before everything is erased. */
export const WARNING_MS = 30_000;

export type IdleState = "active" | "warning" | "erase";

/** Compares two times (Date.now()), not a count of ticks: stays right after the computer slept. */
export function idleStep(now: number, lastActivity: number): { state: IdleState; secondsLeft: number } {
  // A clock set back gives a negative time: it counts as fresh activity, never as an erase.
  const elapsed = Math.max(0, now - lastActivity);
  if (elapsed >= IDLE_MS + WARNING_MS) return { state: "erase", secondsLeft: 0 };
  if (elapsed >= IDLE_MS) return { state: "warning", secondsLeft: Math.ceil((IDLE_MS + WARNING_MS - elapsed) / 1000) };
  return { state: "active", secondsLeft: 0 };
}

/**
 * False only with an empty form, no search and no lab visited: there is nothing to erase. A visited lab counts
 * until the next full page load, because Next.js keeps its page hidden with its state (cacheComponents).
 */
export function hasVisitorData(pathname: string, draft: Draft, eventCount: number, visitedLab = false): boolean {
  if (visitedLab || pathname.startsWith("/labos/")) return true;
  return eventCount > 0 || draft.consent || TEXT_FIELDS.some((field) => draft[field].trim() !== "");
}
