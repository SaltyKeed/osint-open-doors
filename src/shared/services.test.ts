import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SERVICES } from "./services";

beforeEach(() => {
  vi.resetModules();
  // Invented keys, so that the registry holds the sources that need one.
  vi.stubEnv("TAVILY_API_KEY", "test-key");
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
