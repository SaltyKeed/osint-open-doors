import { afterEach, describe, expect, it, vi } from "vitest";
import found from "@/tests/fixtures/leakcheck/found.json";
import notFound from "@/tests/fixtures/leakcheck/not-found.json";
import type { Identifier } from "@/server/domain/identifier";
import { SourceQuotaError } from "@/server/domain/source";
import { leakCheck } from "./index";

// All values below are invented test data.
const email: Identifier = { type: "EMAIL", value: "lea.martin@exemple.ch" };
const pseudo: Identifier = { type: "PSEUDO", value: "lmartin_06" };
const signal = () => new AbortController().signal;

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("leakCheck source", () => {
  it("only says that breaches exist, for an email or a pseudo", () => {
    expect(leakCheck).toMatchObject({ id: "leakcheck", accepts: ["EMAIL", "PSEUDO"], existenceOnly: true });
  });

  it("sends the SHA-256 of the email, cut to 24 characters, never the email itself", async () => {
    const fetchMock = stubFetch(200, found);
    await leakCheck.investigate(email, signal());
    const url = String(fetchMock.mock.calls[0]![0]);
    expect(url).toMatch(/^https:\/\/leakcheck\.io\/api\/public\?check=[0-9a-f]{24}$/);
    expect(url).not.toContain("exemple");
  });

  it("sends the pseudo as it is", async () => {
    const fetchMock = stubFetch(200, found);
    await leakCheck.investigate(pseudo, signal());
    expect(String(fetchMock.mock.calls[0]![0])).toBe("https://leakcheck.io/api/public?check=lmartin_06");
  });

  it("returns one H1 per breach: name, year and domain, no data types", async () => {
    stubFetch(200, found);
    const records = await leakCheck.investigate(email, signal());
    expect(records.map((r) => r.fields)).toEqual([
      [{ field: "H1", value: "ExampleShop.com", breach: { domain: "exampleshop.com", year: 2019, dataTypes: [], records: null, verified: false } }],
      [{ field: "H1", value: "Forum Exemple (2021)", breach: { domain: null, year: 2020, dataTypes: [], records: null, verified: false } }],
      [{ field: "H1", value: "Jeux Exemple", breach: { domain: null, year: null, dataTypes: [], records: null, verified: false } }],
    ]);
    expect(records.every((r) => r.about === "subject" && r.identifiers.length === 0)).toBe(true);
  });

  it("keeps neither the count of records nor the categories of exposed data", async () => {
    stubFetch(200, found);
    const { parsed } = await leakCheck.inspect(email, signal());
    expect(JSON.stringify(parsed)).not.toContain("password");
  });

  it("returns [] for « Not found », which LeakCheck sends with HTTP 200", async () => {
    stubFetch(200, notFound);
    expect(await leakCheck.investigate(email, signal())).toEqual([]);
  });

  it("throws a fixed message for another error, without the input", async () => {
    stubFetch(200, { success: false, error: "Invalid lea.martin@exemple.ch" });
    await expect(leakCheck.investigate(email, signal())).rejects.toThrow(/^leakcheck: API error$/);
  });

  it("stops on HTTP 429", async () => {
    stubFetch(429, { success: false, error: "Too many requests" });
    await expect(leakCheck.investigate(email, signal())).rejects.toBeInstanceOf(SourceQuotaError);
  });

  it("does not call the API for a pseudo shorter than 3 characters", async () => {
    const fetchMock = stubFetch(200, found);
    expect(await leakCheck.investigate({ type: "PSEUDO", value: "lm" }, signal())).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("waits one second between two calls: the public API allows one request per second", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    const fetchMock = stubFetch(200, notFound);
    await vi.advanceTimersByTimeAsync(2000); // A call of an earlier test is far behind.
    const first = leakCheck.investigate(email, signal());
    const second = leakCheck.investigate(pseudo, signal());
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1100);
    await Promise.all([first, second]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
