import { afterEach, describe, expect, it, vi } from "vitest";
import profile from "@/tests/fixtures/maigret/profile.json";
import search from "@/tests/fixtures/maigret/search.json";
import type { Identifier } from "@/server/domain/identifier";
import { loadEnv } from "@/server/env";
import { isMaigretHost, maigret, MAIGRET_SITE_COUNT } from "./index";

// All values below are invented test data.
const pseudo: Identifier = { type: "PSEUDO", value: "lea_test" };
const account: Identifier = { type: "PROFIL", value: "https://github.com/lea_test" };
const source = maigret("http://maigret:8000");
const signal = () => new AbortController().signal;

function stubFetch(status: number, body: unknown = {}) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(status === 200 ? JSON.stringify(body) : null, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("maigret source", () => {
  it("searches a pseudo and gives one record per account, with the address and the profile details", async () => {
    const fetchMock = stubFetch(200, search);
    const records = await source.investigate(pseudo, signal());
    expect(fetchMock.mock.calls[0]?.[0]).toBe("http://maigret:8000/search");
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body)).toEqual({ pseudo: "lea_test" });
    expect(records).toHaveLength(2);
    expect(records[0]?.fields).toEqual([
      { field: "F2", value: "https://github.com/lea_test", profile: { name: "Léa Exemple", photo: "https://img.exemple.ch/lea.png" } },
      { field: "A1", value: "Léa Exemple" },
      { field: "A5", value: "https://img.exemple.ch/lea.png" },
      { field: "C1", value: "Neuchâtel" },
    ]);
    expect(records[1]?.fields).toEqual([{ field: "F2", value: "https://exemple.ch/u/lea_test" }]);
  });

  it("keeps nothing of a found account beyond the whitelist: no bio, no counter", async () => {
    stubFetch(200, search);
    const text = JSON.stringify(await source.investigate(pseudo, signal()));
    expect(text).not.toContain("follower");
    expect(text).not.toContain("lea@exemple.ch");
    // Nor in what /dev inspects: the bio is dropped by the schema.
    stubFetch(200, search);
    expect(JSON.stringify((await source.inspect(pseudo, signal())).parsed)).not.toContain("lea@exemple.ch");
  });

  it("reads a ticked account: name, photo, city, and what its bio cites as mentioned", async () => {
    const fetchMock = stubFetch(200, profile);
    const records = await source.investigate(account, signal());
    expect(fetchMock.mock.calls[0]?.[0]).toBe("http://maigret:8000/profile");
    expect(records[0]?.fields).toEqual([
      { field: "A1", value: "Léa Exemple" },
      { field: "A5", value: "https://img.exemple.ch/lea.png" },
      { field: "C1", value: "Neuchâtel" },
    ]);
    expect(records[1]).toMatchObject({ mentioned: true, fields: [] });
    expect(records[1]?.identifiers).toEqual([
      { type: "PROFIL", value: "https://lea-exemple.ch" },
      { type: "EMAIL", value: "lea@exemple.ch" },
    ]);
  });

  it("gives nothing for a page Maigret cannot read (404)", async () => {
    stubFetch(404);
    expect(await source.investigate(account, signal())).toEqual([]);
  });

  it("finds nothing, without failing, when /search answers 404", async () => {
    stubFetch(404);
    expect(await source.investigate(pseudo, signal())).toEqual([]);
  });

  it("does not call the service for an account outside its list", async () => {
    const fetchMock = stubFetch(200, profile);
    expect(await source.investigate({ type: "PROFIL", value: "https://exemple.invalid/lea" }, signal())).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails when no site answered (502), so that the trail says unavailable", async () => {
    stubFetch(502);
    await expect(source.investigate(pseudo, signal())).rejects.toThrow();
  });

  it("fails on an invalid answer without quoting it", async () => {
    stubFetch(200, { accounts: [{ site: "X", url: 42, name: "Léa Exemple" }] });
    const error = await source.investigate(pseudo, signal()).catch((e: Error) => e);
    expect(String(error)).not.toContain("Léa");
  });

  it("knows the hosts of its list", () => {
    expect(isMaigretHost("github.com")).toBe(true);
    // A forum run by an engine (XenForo): no "url" of its own, its host comes from urlMain.
    expect(isMaigretHost("0-3.ru")).toBe(true);
    expect(isMaigretHost("exemple.invalid")).toBe(false);
    expect(source.sitesChecked).toBe(MAIGRET_SITE_COUNT);
    expect(MAIGRET_SITE_COUNT).toBe(2000);
  });
});

describe("MAIGRET_URL", () => {
  it("is optional and must be an http address", () => {
    expect(loadEnv({ MAIGRET_URL: "http://maigret:8000" }).MAIGRET_URL).toBe("http://maigret:8000");
    expect(loadEnv({ MAIGRET_URL: "" }).MAIGRET_URL).toBeUndefined();
    expect(() => loadEnv({ MAIGRET_URL: "pas une url" })).toThrow("MAIGRET_URL");
    expect(() => loadEnv({ MAIGRET_URL: "pas une url" })).not.toThrow("pas une url");
  });
});
