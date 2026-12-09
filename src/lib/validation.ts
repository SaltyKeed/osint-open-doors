// Validation des champs de l'écran d'accueil OSINT Open Doors.
// Tout reste en mémoire : ces fonctions ne font aucun appel réseau.

// Seulement ce que le moteur utilise : pas de localité ni de date de naissance (collecter le minimum, revue de #128).
export type FieldId = "email" | "tel" | "pseudo" | "prenom" | "nom";

export const FIELDS: FieldId[] = ["email", "tel", "pseudo", "prenom", "nom"];

export type FieldValues = Record<FieldId, string>;
export type Touched = Partial<Record<FieldId, boolean>>;

export const EMPTY_VALUES: FieldValues = {
  email: "", tel: "", pseudo: "", prenom: "", nom: "",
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
  prenom: { label: "Prénom", placeholder: "Prénom", inputMode: "text", maxLength: 40 },
  nom: { label: "Nom", placeholder: "Nom", inputMode: "text", maxLength: 60 },
};

const EMPTY: FieldCheck = { empty: true, ok: false, err: "", good: "" };

/** Le prénom et le nom vont ensemble, comme sur /osint : le moteur cherche les deux à la fois. */
const PARTNER: Partial<Record<FieldId, FieldId>> = { prenom: "nom", nom: "prenom" };

/** Vérifie un champ. Toutes les valeurs sont passées : le prénom et le nom se vérifient l'un avec l'autre. */
export function checkField(id: FieldId, values: FieldValues): FieldCheck {
  const v = (values[id] ?? "").trim();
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
    case "prenom":
    case "nom": {
      const partner = PARTNER[id]!;
      const ok = (values[partner] ?? "").trim() !== "";
      const missing = partner === "nom" ? "ton nom" : "ton prénom";
      return {
        empty: false, ok,
        err: ok ? "" : `Ajoute aussi ${missing} : le prénom et le nom vont ensemble.`,
        good: id === "prenom" ? "Prénom reconnu." : "Nom reconnu.",
      };
    }
  }
}

/** Texte de l'étiquette de type affichée dans le champ. */
export function chipLabel(id: FieldId): string {
  return { email: "EMAIL", tel: "TEL", pseudo: "PSEUDO", prenom: "PRÉNOM", nom: "NOM" }[id];
}

export type FieldView = "empty" | "pending" | "valid" | "error";

/**
 * Le champ a-t-il été quitté ? Pour le prénom et le nom, il faut avoir quitté les deux : sinon « Ajoute aussi
 * ton nom » s'afficherait pendant que le visiteur passe au champ du nom pour le taper.
 */
export function isTouched(id: FieldId, touched: Touched): boolean {
  const partner = PARTNER[id];
  return !!touched[id] && (partner === undefined || !!touched[partner]);
}

/** État visuel d'un champ. L'erreur n'apparaît qu'une fois le champ quitté. */
export function fieldView(id: FieldId, values: FieldValues, touched: boolean): FieldView {
  const c = checkField(id, values);
  if (c.empty) return "empty";
  if (c.ok) return "valid";
  return touched ? "error" : "pending";
}

export type Readiness = {
  ready: boolean;
  startCount: number;
  helper: string;
};

export function getReadiness(values: FieldValues, touched: Touched, consent: boolean): Readiness {
  const isValid = (id: FieldId) => {
    const c = checkField(id, values);
    return !c.empty && c.ok;
  };
  const startCount = FIELDS.filter(isValid).length;
  const bad = FIELDS.filter((id) => {
    const c = checkField(id, values);
    return !c.empty && !c.ok;
  });
  const shown = bad.filter((id) => isTouched(id, touched)).length;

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
  return { ready, startCount, helper };
}

/** Légende du globe : un arc par service qui recevra les infos, vers son siège (services.ts). */
export function legendText(arcs: number): string {
  if (!arcs) return "Chaque info que tu donnes trace une piste vers les services qui la reçoivent.";
  return arcs > 1
    ? `${arcs} pistes vers le siège des services qui recevront tes infos.`
    : "1 piste vers le siège du service qui recevra tes infos.";
}
