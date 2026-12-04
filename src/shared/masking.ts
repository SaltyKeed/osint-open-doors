import type { FieldCode } from "./fiche-fields";

// Always the same number of dots, so the mask does not reveal the length of the value.
const HIDDEN = "•••";

/** Expects a phone already normalized by normalizeSwissPhone (+41XXXXXXXXX). */
export function maskPhone(normalized: string): string {
  const match = /^\+41(\d{2})\d{5}(\d{2})$/.exec(normalized);
  return match ? `+41 ${match[1]} ••• •• ${match[2]}` : HIDDEN;
}

export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1 || at === email.length - 1) return HIDDEN;
  return `${email[0]}${HIDDEN}${email.slice(at)}`;
}

/** http or https only: anything else (javascript:, a bare domain) is never shown as a link. */
export function isWebAddress(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function siteName(value: string): string | null {
  if (!isWebAddress(value)) return null;
  try {
    // The last two labels only: a subdomain can be the pseudo (lea.tumblr.com).
    // shortcut: "x.co.uk" gives "co.uk"; use a public suffix list if such sites show up.
    return new URL(value).hostname.split(".").slice(-2).join(".");
  } catch {
    return null;
  }
}

/** The text shown before the visitor presses the eye. */
export function maskValue(field: FieldCode, value: string): string {
  if (field === "A5") return "Photo cachée";
  // A breach name and its year, or the date of an infection, say nothing about the visitor alone.
  if (field === "H1" || field === "H5") return value;
  if (field === "B1") return maskEmail(value);
  if (field === "B2") return maskPhone(value);
  // Any web address (an account, a page) shows its site only.
  const site = siteName(value);
  if (site) return site;
  if (field === "A1" || field === "J1") {
    const words = value.trim().split(/\s+/).filter(Boolean);
    return words.length > 0 ? words.map((w) => `${w.charAt(0).toUpperCase()}.`).join(" ") : HIDDEN;
  }
  return HIDDEN;
}
