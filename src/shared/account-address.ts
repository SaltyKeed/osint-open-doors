// Shared by the engine (findingKey) and the screen (findingId): the same account must be one line on both sides.

/** A loop, not /\/+$/: that regex backtracks on a long run of slashes (ReDoS, CodeQL js/polynomial-redos). */
function withoutTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === "/") end--;
  return value.slice(0, end);
}

/** The same account reaches us written differently by WhatsMyName and Maigret (T15). */
export function comparedAccountAddress(value: string): string {
  return withoutTrailingSlashes(value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, ""));
}
