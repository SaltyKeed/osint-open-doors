/** A service that receives information of the visitor: shown before the consent. */
export interface Service {
  name: string;
  receives: readonly string[];
}

/**
 * One entry per source, by source id. The list is fixed: a source whose key is not set is listed too, so that
 * the visitor is told about more than what is sent, never less.
 */
export const SERVICES: Readonly<Record<string, Service>> = {
  xposedornot: { name: "XposedOrNot", receives: ["email"] },
  gravatar: { name: "Gravatar", receives: ["empreinte de l'email"] },
  hudsonrock: { name: "Hudson Rock", receives: ["email", "pseudo"] },
  github: { name: "GitHub", receives: ["email", "pseudo"] },
  whatsmyname: { name: "569 sites de la liste WhatsMyName", receives: ["pseudo"] },
  "profile-page": { name: "Sites des comptes trouvés", receives: ["adresse du compte"] },
  tavily: { name: "Tavily", receives: ["email", "téléphone", "nom", "pseudo", "ville, employeur ou école trouvés"] },
  searchch: { name: "search.ch", receives: ["téléphone", "nom"] },
};
