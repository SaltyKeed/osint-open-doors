import type { Finding } from "@/server/domain/finding";
import type { Identifier, IdentifierType } from "@/server/domain/identifier";
import type { FieldCode } from "./fiche-fields";
import { maskValue } from "./masking";
import { SERVICES } from "./services";

// Type imports only from src/server/: the welcome screen and /osint call this in the browser (T12).

export type ThemeId = "where" | "identity" | "accounts" | "breaches" | "web" | "relatives";

/**
 * The results grouped as a visitor thinks of them (T24), not by source. Six themes instead of the ten
 * categories of CADRAGE.md, to stay readable on the stand. Every field is in exactly one theme (a test checks it).
 */
export const THEMES: readonly { id: ThemeId; title: string; fields: readonly FieldCode[] }[] = [
  { id: "where", title: "Où te joindre et te trouver", fields: ["B1", "B2", "B3", "C1", "C2", "C3"] },
  { id: "identity", title: "Qui tu es", fields: ["A1", "A2", "A3", "A4", "A5", "D1", "E1", "E2", "E3"] },
  { id: "accounts", title: "Tes comptes en ligne", fields: ["F1", "F2", "F3", "G2"] },
  { id: "breaches", title: "Tes données dans des fuites", fields: ["H1", "H2", "H3", "H4", "H5"] },
  { id: "web", title: "Ce que le web dit de toi", fields: ["I1", "I2", "I3", "G1", "G3"] },
  { id: "relatives", title: "Tes proches", fields: ["J1"] },
];

/**
 * Fields at least one source can fill. The gauge counts only these: a field no source looks for (or the
 * breach content left out since T14) would make it look emptier than it is.
 * shortcut: written by hand from the mappers and the dorks; update it when a source fills a new field.
 */
const SEARCHABLE: ReadonlySet<FieldCode> = new Set<FieldCode>([
  "A1", "A5", "B1", "B2", "B3", "C1", "C2", "D1", "E1", "E3",
  "F1", "F2", "F3", "G1", "G3", "H1", "H5", "I1", "I3", "J1",
]);

export interface ThemeView {
  id: ThemeId;
  title: string;
  /** Confirmed and probable findings of the theme: what the screen shows. */
  findings: Finding[];
  /** Searchable fields with at least one finding. */
  filled: number;
  searchable: number;
}

export function themeView(findings: readonly Finding[]): ThemeView[] {
  const shown = findings.filter((f) => f.confidence === "confirmed" || f.confidence === "probable");
  return THEMES.map((theme) => {
    const searchable = theme.fields.filter((field) => SEARCHABLE.has(field));
    const mine = shown.filter((f) => theme.fields.includes(f.field));
    return {
      id: theme.id,
      title: theme.title,
      findings: mine,
      filled: searchable.filter((field) => mine.some((f) => f.field === field)).length,
      searchable: searchable.length,
    };
  });
}

const INPUT_NAMES: Partial<Record<IdentifierType, string>> = {
  EMAIL: "ton email",
  TEL: "ton téléphone",
  PSEUDO: "ton pseudo",
  NOM: "ton nom",
};

const FOUND_NAMES: Partial<Record<IdentifierType, string>> = {
  EMAIL: "email trouvé",
  TEL: "téléphone trouvé",
  PSEUDO: "pseudo trouvé",
  NOM: "nom trouvé",
  PROFIL: "compte trouvé",
  DOMAINE: "site trouvé",
};

// The field whose mask fits each kind of identifier.
const MASK_FIELD: Partial<Record<IdentifierType, FieldCode>> = { EMAIL: "B1", TEL: "B2", PSEUDO: "F1", NOM: "A1", PROFIL: "F2" };

const masked = (identifier: Identifier) => maskValue(MASK_FIELD[identifier.type] ?? "J1", identifier.value);

function start(identifier: Identifier): string {
  // An account the visitor ticked is the start of the second round's searches.
  if (identifier.type === "PROFIL") return `un compte reconnu par toi (${masked(identifier)})`;
  return INPUT_NAMES[identifier.type] ?? masked(identifier);
}

/** "ton email → pseudo trouvé (•••) → Page de profil": how a finding was reached, identifiers masked. */
export function foundThrough(finding: Finding): string {
  const [first, ...rest] = finding.path;
  const steps = [
    ...(first ? [start(first)] : []),
    ...rest.map((identifier) => `${FOUND_NAMES[identifier.type] ?? "piste"} (${masked(identifier)})`),
    finding.sources.map((id) => SERVICES[id]?.short ?? id).join(", "),
  ];
  return steps.join(" → ");
}
