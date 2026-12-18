import { afterEach, describe, expect, it, vi } from "vitest";
import type { Identifier } from "@/server/domain/identifier";
import type { DorkContext } from "@/server/domain/source";
import emailFound from "@/tests/fixtures/serper/email-found.json";
import found from "@/tests/fixtures/serper/found.json";
import { ROMANDIE } from "../dorks";
import { serper } from "./index";

// All values below are invented test data.
const signal = new AbortController().signal;
const context: DorkContext = {
  name: "Léa Martin",
  reversedName: "Martin Léa",
  values: { C1: ["Neuchâtel"] },
  pseudo: { value: "lmartin_06", rare: true },
  onlyValues: false,
};

function stubFetch(status: number, body: unknown = {}) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const bodies = (fetchMock: ReturnType<typeof stubFetch>) =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse((init as RequestInit).body as string));

afterEach(() => vi.unstubAllGlobals());

describe("serper", () => {
  it("searches an email or a phone on Google too, 16 searches at most (T34)", async () => {
    const fetchMock = stubFetch(200, emailFound);
    const source = serper("serper-exemple");
    expect(source.accepts).toEqual(["EMAIL", "TEL"]);
    expect(source.maxCallsPerInvestigation).toBe(16);
    const email: Identifier = { type: "EMAIL", value: "lea.martin@exemple.ch" };
    expect(await source.investigate(email, signal)).toEqual([
      {
        about: "subject",
        fields: [{ field: "I1", value: "https://club.example/contact", page: { title: "Contact du club" } }],
        identifiers: [],
      },
    ]);
    expect(bodies(fetchMock)[0]!.q).toBe('"lea.martin@exemple.ch"');
    const tel: Identifier = { type: "TEL", value: "+41791234567" };
    await source.investigate(tel, signal);
    expect(bodies(fetchMock)[1]!.q).toBe('"+41791234567" OR "0791234567" OR "079 123 45 67"');
  });

  it("does not search a pseudo by itself: the pseudo dorks do", async () => {
    const fetchMock = stubFetch(200, found);
    expect(await serper("serper-exemple").investigate({ type: "PSEUDO", value: "lmartin_06" }, signal)).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the pseudo and name dorks to Google in Switzerland, never a value dork", async () => {
    const fetchMock = stubFetch(200, { organic: [] });
    const result = await serper("serper-exemple").dork!(context, 20, signal);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://google.serper.dev/search");
    expect((init as RequestInit).headers).toMatchObject({ "X-API-KEY": "serper-exemple" });
    const sent = bodies(fetchMock);
    expect(sent.every((b) => b.gl === "ch" && b.hl === "fr")).toBe(true);
    expect(sent.map((b) => b.q)).toEqual([
      '"lmartin_06" site:instagram.com OR site:tiktok.com OR site:facebook.com OR site:strava.com OR site:twitch.tv OR site:youtube.com OR site:reddit.com',
      '"lmartin_06"',
      `"Léa Martin" filetype:pdf ${ROMANDIE}`,
      `"Martin Léa" ${ROMANDIE}`,
      `"Léa Martin" site:linkedin.com/in ${ROMANDIE}`,
      // Google has no list of domains: the sport and press sites become site: operators.
      expect.stringMatching(/^"Léa Martin" \(site:datasport\.com OR .* OR site:swimrankings\.net\)$/),
      expect.stringMatching(/^"Léa Martin" \(site:arcinfo\.ch OR .* OR site:rtn\.ch\)$/),
      '"Léa Martin" site:instagram.com OR site:tiktok.com OR site:facebook.com',
      '"Léa Martin" filetype:pdf',
      '"Martin Léa"',
      '"Léa Martin" site:linkedin.com/in',
    ]);
    expect(result.calls).toBe(11);
  });

  it("keeps a page that cites the name, with its address and title only", async () => {
    stubFetch(200, found);
    const result = await serper("serper-exemple").dork!({ name: "Léa Martin", values: {}, onlyValues: false }, 1, signal);
    expect(result.records).toEqual([
      {
        about: "subject",
        dork: "keyword",
        fields: [{ field: "I3", value: "https://ecole.example/diplomes-2025.pdf", page: { title: "Diplômés 2025 - École exemple" } }],
        identifiers: [],
      },
    ]);
  });

  it("drops a result with a google.com/goto link: its address cannot be read (T35)", async () => {
    const redirect = { title: "Martin Léa - liste", link: "https://www.google.com/goto?url=CAESexemple", snippet: "Martin Léa, Neuchâtel." };
    stubFetch(200, { organic: [redirect, ...found.organic] });
    const result = await serper("serper-exemple").dork!({ name: "Léa Martin", values: {}, onlyValues: false }, 1, signal);
    expect(result.records.map((r) => r.fields[0]!.value)).toEqual(["https://ecole.example/diplomes-2025.pdf"]);
  });

  it("stops at a quota answer, goes on after an invalid response (T36)", async () => {
    stubFetch(429);
    expect(await serper("serper-exemple").dork!(context, 6, signal)).toEqual({ calls: 1, records: [], failed: "quota" });
    stubFetch(200, { organic: "oops" });
    expect(await serper("serper-exemple").dork!(context, 6, signal)).toMatchObject({ calls: 6, failed: "error" });
  });

  it("sends a pseudo that looks like a domain without quotes: the free plan refuses it quoted (T36)", async () => {
    const fetchMock = stubFetch(200, { organic: [] });
    await serper("serper-exemple").dork!({ values: {}, pseudo: { value: "lea.martin", rare: true }, onlyValues: false }, 2, signal);
    expect(bodies(fetchMock).map((b) => b.q)).toEqual([
      "lea.martin site:instagram.com OR site:tiktok.com OR site:facebook.com OR site:strava.com OR site:twitch.tv OR site:youtube.com OR site:reddit.com",
      "lea.martin",
    ]);
  });
});
