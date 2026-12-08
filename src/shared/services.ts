/** A service that receives information of the visitor: shown before the consent. */
export interface Service {
  name: string;
  /** Name on a branch of the trail. */
  short: string;
  receives: readonly string[];
}

/**
 * One entry per source, by source id. The list is fixed: a source whose key is not set is listed too, so that
 * the visitor is told about more than what is sent, never less.
 */
export const SERVICES: Readonly<Record<string, Service>> = {
  xposedornot: { name: "XposedOrNot", short: "XposedOrNot", receives: ["email"] },
  gravatar: { name: "Gravatar", short: "Gravatar", receives: ["empreinte de l'email"] },
  hudsonrock: { name: "Hudson Rock", short: "Hudson Rock", receives: ["email", "pseudo"] },
  github: { name: "GitHub", short: "GitHub", receives: ["email", "pseudo"] },
  whatsmyname: { name: "569 sites de la liste WhatsMyName", short: "WhatsMyName", receives: ["pseudo"] },
  "profile-page": { name: "Sites des comptes trouvés", short: "Page de profil", receives: ["adresse du compte"] },
  tavily: { name: "Tavily", short: "Recherche web", receives: ["email", "téléphone", "nom", "pseudo", "ville, employeur ou école trouvés"] },
  searchch: { name: "search.ch", short: "search.ch", receives: ["téléphone", "nom"] },
  maigret: { name: "Maigret, 1876 sites", short: "Maigret", receives: ["pseudo", "adresse d'un compte que tu as coché"] },
};
