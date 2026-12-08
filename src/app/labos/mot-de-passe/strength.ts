import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import * as common from "@zxcvbn-ts/language-common";
import * as en from "@zxcvbn-ts/language-en";
import * as fr from "@zxcvbn-ts/language-fr";

// zxcvbn estimates how many guesses a cracker needs, using dictionaries (French and English words, first names) and
// patterns (dates, keyboards, l33t). It runs here, in the browser: the password never leaves the screen (T22).
// The French package says "vous" and asks for capitals; the lab says "tu" and teaches that length beats
// complexity. Same keys as fr.translations, so a missing key is a type error.
const FEEDBACK = {
  ...fr.translations,
  warnings: {
    straightRow: "Une ligne de touches du clavier se devine facilement.",
    keyPattern: "Un petit motif de clavier se devine facilement.",
    simpleRepeat: "Des caractères répétés comme « aaa » se devinent facilement.",
    extendedRepeat: "Des groupes répétés comme « abcabcabc » se devinent facilement.",
    sequences: "Des suites comme « abc » ou « 123 » se devinent facilement.",
    recentYears: "Une année récente se devine facilement.",
    dates: "Une date se devine facilement.",
    topTen: "C'est l'un des mots de passe les plus utilisés.",
    topHundred: "C'est un mot de passe très utilisé.",
    common: "C'est un mot de passe courant.",
    similarToCommon: "Il ressemble à un mot de passe courant.",
    wordByItself: "Un mot seul se devine facilement.",
    namesByThemselves: "Un prénom ou un nom seul se devine facilement.",
    commonNames: "Les prénoms et les noms de famille se devinent facilement.",
    userInputs: "Il contient des informations sur toi.",
    pwned: "Ce mot de passe est déjà apparu dans une fuite.",
  },
  suggestions: {
    l33t: "Remplacer « a » par « @ » ne trompe pas un pirate.",
    reverseWords: "Un mot écrit à l'envers se devine aussi.",
    allUppercase: "Les majuscules ne suffisent pas : ajoute plutôt des mots.",
    capitalization: "Les majuscules ne suffisent pas : ajoute plutôt des mots.",
    dates: "Évite les dates et les années liées à toi, comme ta date de naissance.",
    recentYears: "Évite les années récentes.",
    associatedYears: "Évite les années liées à toi, comme ton année de naissance.",
    sequences: "Évite les suites de caractères comme « abc » ou « 123 ».",
    repeated: "Évite de répéter des mots ou des caractères.",
    longerKeyboardPattern: "Évite les motifs de clavier.",
    anotherWord: "Ajoute un mot moins courant.",
    useWords: "Utilise plusieurs mots, mais pas une phrase connue.",
    noNeed: "Pas besoin de symboles ni de majuscules : la longueur compte plus.",
    pwned: "Si tu l'utilises quelque part, change-le.",
  },
} satisfies typeof fr.translations;

const zxcvbn = new ZxcvbnFactory({
  translations: FEEDBACK,
  graphs: common.adjacencyGraphs,
  // English too: crackers try English words in disguise ("$l0W" for "slow").
  dictionary: { ...common.dictionary, ...fr.dictionary, ...en.dictionary },
});

export const ONE_YEAR_SECONDS = 31_536_000;

export interface Strength {
  /** Time to crack it from the stolen database of a modern site (10 000 guesses per second). */
  seconds: number;
  /** The same time in French words. */
  display: string;
  warning: string | null;
  suggestions: string[];
}

export function checkStrength(password: string): Strength {
  if (password === "") return { seconds: 0, display: "", warning: null, suggestions: [] };
  const result = zxcvbn.check(password);
  // The engine as it is, and the scenario the Bitwarden tester shows (offline_slow_hashing_1e4_per_second):
  // one number only, several would blur the message (spec).
  const time = result.crackTimes.offlineSlowHashingXPerSecond;
  return {
    seconds: time.seconds,
    // Beyond 100 years the French translation gives "siècles" without a number.
    display: time.display === "siècles" ? "des siècles" : time.display,
    warning: result.feedback.warning,
    // "allUppercase" and "capitalization" share one text: show it once.
    suggestions: [...new Set(result.feedback.suggestions)],
  };
}

/** Advice for the passphrase of step 2, or null when it is long and strong enough. */
export function phraseAdvice(phrase: string, strength: Strength): string | null {
  const words = phrase.trim().split(/\s+/).filter(Boolean);
  if (words.length < 4) return "Écris au moins 4 mots.";
  if (strength.seconds < ONE_YEAR_SECONDS) return "Ajoute un mot qui n'a rien à voir avec le reste.";
  return null;
}
