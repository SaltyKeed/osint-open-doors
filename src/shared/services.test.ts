import { afterEach, beforeEach, expect, it, vi } from "vitest";
import maigretList from "../../maigret/sites.json";
import { SERVICES } from "./services";

beforeEach(() => {
  vi.resetModules();
  // Invented keys, so that the registry holds the sources that need one.
  vi.stubEnv("TAVILY_API_KEY", "test-key");
  vi.stubEnv("SERPER_API_KEY", "test-key");
  vi.stubEnv("SEARCH_CH_API_KEY", "test-key");
  vi.stubEnv("MAIGRET_URL", "http://maigret:8000");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("lists exactly the sources of the registry: the visitor agrees to each of them", async () => {
  const { SOURCES } = await import("@/server/providers/registry");
  expect(Object.keys(SERVICES).sort()).toEqual(SOURCES.map((s) => s.id).sort());
});

it("gives the real number of sites of the WhatsMyName list", async () => {
  const { WMN_SITES } = await import("@/server/providers/whatsmyname");
  expect(SERVICES.whatsmyname?.name).toContain(String(WMN_SITES.length));
});

it("gives each service a short name for the trail", () => {
  for (const service of Object.values(SERVICES)) {
    expect(service.short.length).toBeGreaterThan(0);
    expect(service.short.length).toBeLessThanOrEqual(20);
  }
});

it("gives the real number of sites of the Maigret list", async () => {
  const { MAIGRET_SITE_COUNT } = await import("@/server/providers/maigret");
  expect(SERVICES.maigret?.name).toContain(String(MAIGRET_SITE_COUNT));
});

it("lists in `takes` at least the identifiers each source accepts", async () => {
  const { SOURCES } = await import("@/server/providers/registry");
  const asField = { EMAIL: "email", TEL: "tel", PSEUDO: "pseudo", NOM: "nom" } as const;
  for (const source of SOURCES) {
    const accepted = source.accepts.flatMap((type) => (type in asField ? [asField[type as keyof typeof asField]] : []));
    expect(SERVICES[source.id]?.takes).toEqual(expect.arrayContaining(accepted));
  }
});

it("places each service and each of its sites on the globe with a real latitude and longitude", () => {
  for (const service of Object.values(SERVICES)) {
    for (const place of [service.place, ...(service.sites ?? []).map((site) => site.place)]) {
      if (!place) continue;
      expect(Math.abs(place.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(place.lon)).toBeLessThanOrEqual(180);
    }
  }
});

it("draws arcs only to sites that Maigret really checks", () => {
  const checked = Object.keys((maigretList as { sites: Record<string, unknown> }).sites);
  const drawn = (SERVICES.maigret?.sites ?? []).map((site) => site.name);
  expect(drawn.length).toBeGreaterThan(0);
  expect(checked).toEqual(expect.arrayContaining(drawn));
});

it("tells the visitor in `receives` each field the arcs show in `takes`", () => {
  const word = { email: "email", tel: "téléphone", pseudo: "pseudo", nom: "nom" } as const;
  for (const service of Object.values(SERVICES)) {
    const words = service.receives.flatMap((text) => text.split(/[\s,']+/));
    for (const field of service.takes) expect(words, `${service.name} : ${field}`).toContain(word[field]);
  }
});
