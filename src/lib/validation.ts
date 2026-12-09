// Validation des champs de l'écran d'accueil OSINT Open Doors.
// Tout reste en mémoire : ces fonctions ne font aucun appel réseau.

export type FieldId = "email" | "tel" | "pseudo" | "nom" | "lieu" | "date";

export const START_FIELDS: FieldId[] = ["email", "tel", "pseudo", "nom"];
export const FILTER_FIELDS: FieldId[] = ["lieu", "date"];
export const ALL_FIELDS: FieldId[] = [...START_FIELDS, ...FILTER_FIELDS];

export type FieldValues = Record<FieldId, string>;
export type Touched = Partial<Record<FieldId, boolean>>;

export const EMPTY_VALUES: FieldValues = {
  email: "", tel: "", pseudo: "", nom: "", lieu: "", date: "",
};

export type FieldCheck = {
  empty: boolean;
  ok: boolean;
  /** Message d'erreur (affiché seulement après blur). */
  err: string;
  /** Message de confirmation quand la valeur est valide. */
  good: string;
};

export const FIELD_META: Record<FieldId, {
  label: string;
  placeholder: string;
  inputMode: "email" | "tel" | "text" | "numeric";
  maxLength: number;
}> = {
  email: { label: "Email", placeholder: "prenom@exemple.ch", inputMode: "email", maxLength: 80 },
  tel: { label: "Téléphone", placeholder: "079 123 45 67", inputMode: "tel", maxLength: 20 },
  pseudo: { label: "Pseudo", placeholder: "ton_pseudo", inputMode: "text", maxLength: 40 },
  nom: { label: "Prénom et nom", placeholder: "Prénom Nom", inputMode: "text", maxLength: 60 },
  lieu: { label: "Localité", placeholder: "Commune", inputMode: "text", maxLength: 40 },
  date: { label: "Date de naissance", placeholder: "JJ.MM.AAAA", inputMode: "numeric", maxLength: 10 },
};

const EMPTY: FieldCheck = { empty: true, ok: false, err: "", good: "" };

export function checkField(id: FieldId, raw: string): FieldCheck {
  const v = (raw ?? "").trim();
  if (!v) return EMPTY;

  switch (id) {
    case "email": {
      const ok = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v);
      const err = v.includes("@")
        ? "Adresse incomplète, par exemple prenom@exemple.ch"
        : "Il manque le @, par exemple prenom@exemple.ch";
      return { empty: false, ok, err: ok ? "" : err, good: "Adresse email reconnue." };
    }
    case "tel": {
      const n = v.replace(/[\s.\-/()]/g, "");
      if (/^(\+|00)/.test(n) && !/^(\+41|0041)/.test(n)) {
        return {
          empty: false, ok: false, good: "",
          err: "Seuls les numéros suisses (+41) sont pris en charge.",
        };
      }
      const ok = /^(\+41|0041|0)[1-9]\d{8}$/.test(n);
      const mobile = /^(\+417|00417|07)/.test(n);
      return {
        empty: false, ok,
        err: ok ? "" : "Numéro incomplet, par exemple 079 123 45 67",
        good: mobile ? "Numéro mobile suisse reconnu." : "Numéro suisse reconnu.",
      };
    }
    case "pseudo": {
      const ok = !/\s/.test(v);
      return {
        empty: false, ok,
        err: ok ? "" : "Un pseudo s’écrit sans espace.",
        good: "Pseudo reconnu.",
      };
    }
    case "nom": {
      const full = v.split(/\s+/).length > 1;
      return {
        empty: false, ok: true, err: "",
        good: full ? "Prénom et nom reconnus." : "Ajoute le nom de famille pour plus de résultats.",
      };
    }
    case "date": {
      const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(v);
      let ok = false;
      if (m) {
        const d = +m[1]!, mo = +m[2]!, y = +m[3]!;
        const dt = new Date(y, mo - 1, d);
        ok = dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d
          && y >= 1900 && dt <= new Date();
      }
      return {
        empty: false, ok,
        err: ok ? "" : "Format attendu : JJ.MM.AAAA",
        good: "Sert à trier les homonymes.",
      };
    }
    case "lieu":
      return { empty: false, ok: true, err: "", good: "Sert à trier les homonymes." };
  }
}

/** Ajoute les points pendant la frappe : 14032009 -> 14.03.2009. */
export function maskDate(next: string, prev: string): string {
  if (next.length < (prev ?? "").length) return next; // effacement : ne rien forcer
  const dg = next.replace(/\D/g, "").slice(0, 8);
  let out = dg.slice(0, 2);
  if (dg.length >= 2 && (dg.length > 2 || next.length > 2)) out += ".";
  if (dg.length > 2) out += dg.slice(2, 4);
  if (dg.length >= 4 && (dg.length > 4 || next.length > 5)) out += ".";
  if (dg.length > 4) out += dg.slice(4);
  return out;
}

/** Texte de l'étiquette de type affichée dans le champ. */
export function chipLabel(id: FieldId, value: string): string {
  if (id === "nom") return value.trim().split(/\s+/).length > 1 ? "IDENTITÉ" : "NOM";
  return { email: "EMAIL", tel: "TEL", pseudo: "PSEUDO", lieu: "COMMUNE", date: "DATE" }[id];
}

export type FieldView = "empty" | "pending" | "valid" | "error";

/** État visuel d'un champ. L'erreur n'apparaît qu'une fois le champ quitté. */
export function fieldView(id: FieldId, value: string, touched: boolean): FieldView {
  const c = checkField(id, value);
  if (c.empty) return "empty";
  if (c.ok) return "valid";
  return touched ? "error" : "pending";
}

export type Readiness = {
  ready: boolean;
  startCount: number;
  /** Nombre de champs valides, pilote le nombre d'arcs sur le globe. */
  validCount: number;
  helper: string;
};

export function getReadiness(values: FieldValues, touched: Touched, consent: boolean): Readiness {
  const isValid = (id: FieldId) => {
    const c = checkField(id, values[id]);
    return !c.empty && c.ok;
  };
  const startCount = START_FIELDS.filter(isValid).length;
  const validCount = ALL_FIELDS.filter(isValid).length;
  const bad = ALL_FIELDS.filter((id) => {
    const c = checkField(id, values[id]);
    return !c.empty && !c.ok;
  });
  const shown = bad.filter((id) => touched[id]).length;

  let helper: string;
  let ready = false;
  if (bad.length && shown) {
    helper = shown > 1 ? `Corrige les ${shown} champs signalés.` : "Corrige le champ signalé.";
  } else if (bad.length) {
    helper = "Termine le champ en cours.";
  } else if (!startCount) {
    helper = "Remplis au moins un point de départ.";
  } else if (!consent) {
    helper = "Coche la case pour continuer.";
  } else {
    helper = "Tout est prêt. Entrée pour lancer.";
    ready = true;
  }
  return { ready, startCount, validCount, helper };
}

export function legendText(validCount: number): string {
  if (!validCount) return "Chaque info que tu donnes trace une piste sur le globe.";
  return validCount > 1
    ? `${validCount} pistes tracées depuis Neuchâtel.`
    : "1 piste tracée depuis Neuchâtel.";
}
