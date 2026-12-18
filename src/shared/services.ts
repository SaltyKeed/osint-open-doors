/** A field of the visitor that a service can receive (welcome screen and /osint). */
export type SentField = "email" | "tel" | "pseudo" | "nom";

/** Where a service is based: the end of its arc on the globe of the welcome screen. Sources in SOURCES.md. */
export interface Place {
  city: string;
  lat: number;
  lon: number;
}

/** A big site of a multi-site source, with its own arc: the name is its key in the source's list (a test checks it). */
export interface Site {
  name: string;
  place: Place;
}

/** A service that receives information of the visitor: shown before the consent. */
export interface Service {
  name: string;
  /** Name on a branch of the trail. */
  short: string;
  receives: readonly string[];
  /**
   * The visitor's fields it receives, for the arcs of the globe. At least the identifiers its source accepts
   * (a test checks it); more when it gets a field another way, as the dorks of Tavily with the name.
   */
  takes: readonly SentField[];
  /** Absent when there is no single place: many sites, or no reliable source for it. */
  place?: Place;
  /** For a source that checks many sites: a few of the best known, drawn as arcs that follow the source. */
  sites?: readonly Site[];
}

const SAN_FRANCISCO: Place = { city: "San Francisco", lat: 37.77, lon: -122.42 };

/**
 * One entry per source, by source id. The list is fixed: a source whose key is not set is listed too, so that
 * the visitor is told about more than what is sent, never less.
 */
export const SERVICES: Readonly<Record<string, Service>> = {
  xposedornot: { name: "XposedOrNot", short: "XposedOrNot", receives: ["email"], takes: ["email"] },
  // No arc: no reliable source found for its headquarters (SOURCES.md, section 12).
  leakcheck: { name: "LeakCheck", short: "LeakCheck", receives: ["empreinte de l'email", "pseudo"], takes: ["email", "pseudo"] },
  gravatar: {
    name: "Gravatar",
    short: "Gravatar",
    receives: ["empreinte de l'email"],
    takes: ["email"],
    place: SAN_FRANCISCO,
  },
  hudsonrock: {
    name: "Hudson Rock",
    short: "Hudson Rock",
    receives: ["email", "pseudo"],
    takes: ["email", "pseudo"],
    place: { city: "Tel Aviv", lat: 32.08, lon: 34.78 },
  },
  github: { name: "GitHub", short: "GitHub", receives: ["email", "pseudo"], takes: ["email", "pseudo"], place: SAN_FRANCISCO },
  whatsmyname: { name: "569 sites de la liste WhatsMyName", short: "WhatsMyName", receives: ["pseudo"], takes: ["pseudo"] },
  "profile-page": { name: "Sites des comptes trouvés", short: "Page de profil", receives: ["adresse du compte"], takes: [] },
  tavily: {
    name: "Tavily",
    short: "Recherche web",
    receives: ["email", "téléphone", "nom", "pseudo", "ville, employeur ou école trouvés"],
    takes: ["email", "tel", "nom", "pseudo"],
    place: { city: "New York", lat: 40.71, lon: -74.01 },
  },
  // No arc: no reliable source found for its headquarters.
  serper: {
    name: "Serper (recherche Google)",
    short: "Serper",
    receives: ["email", "téléphone", "nom", "pseudo"],
    takes: ["email", "tel", "nom", "pseudo"],
  },
  searchch: {
    name: "search.ch",
    short: "search.ch",
    receives: ["téléphone", "nom"],
    takes: ["tel", "nom"],
    place: { city: "Zurich", lat: 47.38, lon: 8.54 },
  },
  maigret: {
    name: "Maigret, 1876 sites",
    short: "Maigret",
    receives: ["pseudo", "adresse d'un compte que tu as coché"],
    takes: ["pseudo"],
    // The big social networks kept in maigret/sites.json after a real check (CHECKED_SOCIAL in build_sites.py),
    // except TikTok: no single headquarters (SOURCES.md, section 12).
    sites: [
      { name: "Facebook", place: { city: "Menlo Park", lat: 37.48, lon: -122.15 } },
      { name: "YouTube", place: { city: "San Bruno", lat: 37.63, lon: -122.41 } },
      { name: "Twitter", place: { city: "Bastrop", lat: 30.11, lon: -97.32 } },
      { name: "Pinterest", place: SAN_FRANCISCO },
      { name: "Snapchat", place: { city: "Santa Monica", lat: 34.02, lon: -118.49 } },
      { name: "Telegram", place: { city: "Dubaï", lat: 25.2, lon: 55.27 } },
    ],
  },
};
