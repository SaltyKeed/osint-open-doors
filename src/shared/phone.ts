// Shared by the engine (identifiers, findings) and the welcome screen (masked leads): one rule for a Swiss number.

/** Returns the number as +41XXXXXXXXX, or null if it is not a Swiss number. */
export function normalizeSwissPhone(value: string): string | null {
  const compact = value
    .replace(/[\s.\-()]/g, "")
    .replace(/^0041/, "+41")
    .replace(/^0(\d{9})$/, "+41$1");
  return /^\+41\d{9}$/.test(compact) ? compact : null;
}
