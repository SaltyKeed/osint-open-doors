import { describe, expect, it } from "vitest";
import type { DorkContext } from "@/server/domain/source";
import { buildDorks, keepsPage, PRESS_DOMAINS, SPORT_DOMAINS } from "./dorks";

// All values below are invented test data.
const ctx: DorkContext = {
  name: "Léa Martin",
  reversedName: "Martin Léa",
  values: { C1: ["Neuchâtel"], E1: ["Exemple SA", "Développeuse, Exemple SA"] },
  pseudo: { value: "lmartin_06", rare: true },
  onlyValues: false,
};

const dorks = buildDorks(ctx);
const find = (kind: string, field: string) => dorks.find((d) => d.kind === kind && d.field === field)!;
const keywordDork = (field: string, site: string) => dorks.find((d) => d.kind === "keyword" && d.field === field && d.site?.includes(site))!;

describe("buildDorks", () => {
  it("dork 1: name and confirmed city", () => {
    expect(dorks[0]).toMatchObject({ kind: "value", field: "I1", query: '"Léa Martin" "Neuchâtel"', second: ["Neuchâtel"], romandie: false });
  });

  it("dork 1: a quote in the city, which comes from the browser (T20), cannot change the query", () => {
    const [dork] = buildDorks({ name: "Léa Martin", values: { C1: ['Neuchâtel" OR "x'] }, onlyValues: true });
    expect(dork?.query).toBe('"Léa Martin" "Neuchâtel OR x"');
  });

  it("dork 2: name and the shortest employer value", () => {
    expect(dorks[1]).toMatchObject({ kind: "value", field: "E1", query: '"Léa Martin" "Exemple SA"', romandie: false });
  });

  it("dork 3: name and a school or organisation", () => {
    const [dork] = buildDorks({ name: "Léa Martin", values: { ORGA: ["Exemple SA"] }, onlyValues: false });
    expect(dork).toMatchObject({ kind: "value", field: "D1", query: '"Léa Martin" "Exemple SA"' });
  });

  it("dork 4: pseudo on seven platforms, without cantons", () => {
    const platforms = ["instagram.com", "tiktok.com", "facebook.com", "strava.com", "twitch.tv", "youtube.com", "reddit.com"];
    expect(find("pseudo", "F2")).toMatchObject({
      query: `"lmartin_06" ${platforms.map((d) => `site:${d}`).join(" OR ")}`,
      site: platforms,
      romandie: false,
    });
  });

  it("dork 5: a rare pseudo alone, on any site (T34)", () => {
    expect(find("pseudo", "I1")).toMatchObject({ query: '"lmartin_06"', second: ["lmartin_06"], romandie: false });
    expect(find("pseudo", "I1").site).toBeUndefined();
    const common = buildDorks({ ...ctx, pseudo: { value: "lea", rare: false } });
    expect(common.filter((d) => d.kind === "pseudo").map((d) => d.field)).toEqual(["F2"]);
  });

  it("keywords: documents first, the name last name first, LinkedIn, sport, press, social networks (T34)", () => {
    const keywords = dorks.filter((d) => d.kind === "keyword");
    expect(keywords.map((d) => [d.field, d.query, d.romandie])).toEqual([
      ["I3", '"Léa Martin" filetype:pdf', true],
      ["I1", '"Martin Léa"', true],
      ["F2", '"Léa Martin" site:linkedin.com/in', true],
      ["G1", '"Léa Martin"', false],
      ["G3", '"Léa Martin"', false],
      ["F2", '"Léa Martin" site:instagram.com OR site:tiktok.com OR site:facebook.com', false],
    ]);
    expect(keywords[2]!.site).toEqual(["linkedin.com"]);
    expect(keywords[3]!.includeDomains).toEqual(SPORT_DOMAINS);
    expect(keywords[4]!.includeDomains).toEqual(PRESS_DOMAINS);
    expect(PRESS_DOMAINS).toEqual(expect.arrayContaining(["rfj.ch", "lqj.ch", "journaldujura.ch", "rtn.ch"]));
    expect(keywords[5]!.site).toEqual(["instagram.com", "tiktok.com", "facebook.com"]);
  });

  it("the name last name first: the field follows the site or the kind of file", () => {
    const reversed = dorks.find((d) => d.query === '"Martin Léa"')!;
    expect(reversed.fieldFor?.("https://results.datasport.com/x")).toBe("G1");
    expect(reversed.fieldFor?.("https://www.rfj.ch/article")).toBe("G3");
    expect(reversed.fieldFor?.("https://ecole.example/liste.PDF")).toBe("I3");
    expect(reversed.fieldFor?.("https://club.example/membres")).toBe("I1");
    expect(buildDorks({ ...ctx, reversedName: undefined }).some((d) => d.query === '"Martin Léa"')).toBe(false);
  });

  it("without a name, only the pseudo dorks; without a pseudo either, nothing", () => {
    expect(buildDorks({ ...ctx, name: undefined }).map((d) => d.kind)).toEqual(["pseudo", "pseudo"]);
    expect(buildDorks({ values: {}, onlyValues: false })).toEqual([]);
  });

  it("second round: value dorks only", () => {
    expect(buildDorks({ ...ctx, onlyValues: true }).every((d) => d.kind === "value")).toBe(true);
  });

  it("removes double quotes from the name and the values", () => {
    const [dork] = buildDorks({ name: 'Léa "Lily" Martin', values: { C1: ['Neu"châtel'] }, onlyValues: true });
    expect(dork!.query).toBe('"Léa Lily Martin" "Neuchâtel"');
  });
});

describe("keepsPage", () => {
  const url = "https://exemple.ch/page";

  it("keeps an inverted name with the city", () => {
    expect(keepsPage(dorks[0]!, ctx.name, { url, title: "Martin Léa - Neuchâtel" })).toBe(true);
  });

  it("drops another name, and a missing city", () => {
    expect(keepsPage(dorks[0]!, ctx.name, { url, title: "Léa Martinez - Neuchâtel" })).toBe(false);
    expect(keepsPage(dorks[0]!, ctx.name, { url, title: "Léa Martin - Lausanne" })).toBe(false);
  });

  it("does not join the end of the title to the start of the extract", () => {
    expect(keepsPage(dorks[0]!, ctx.name, { url, title: "Neuchâtel : liste Léa", content: "Martin Paul" })).toBe(false);
  });

  it("drops a list where the first and last names belong to two people", () => {
    const pdf = buildDorks(ctx).find((d) => d.field === "I3")!;
    expect(keepsPage(pdf, ctx.name, { url, title: "Liste des membres", content: "Léa Dupont, Paul Martin" })).toBe(false);
  });

  it("pseudo dork: platform address and pseudo, name not required", () => {
    const dork = find("pseudo", "F2");
    const page = { url: "https://www.instagram.com/lmartin_06/", title: "lmartin_06 • Instagram" };
    expect(keepsPage(dork, undefined, page)).toBe(true);
    expect(keepsPage(dork, undefined, { ...page, url: "https://exemple.ch/lmartin_06" })).toBe(false);
  });

  it("press dork: address on a press domain and the name", () => {
    const dork = find("keyword", "G3");
    const page = `https://www.${PRESS_DOMAINS[0]!}/a`;
    expect(keepsPage(dork, ctx.name, { url: page, title: "Léa Martin sacrée championne" })).toBe(true);
    expect(keepsPage(dork, ctx.name, { url, title: "Léa Martin sacrée championne" })).toBe(false);
  });

  it("sport dork: a results site page, as on Datasport (last name first)", () => {
    const dork = find("keyword", "G1");
    const page = "https://results.datasport.com/2025/x";
    const title = "Martin Léa - Course de Noël 2025";
    expect(keepsPage(dork, ctx.name, { url: page, title })).toBe(true);
    expect(keepsPage(dork, ctx.name, { url, title })).toBe(false);
  });

  it("drops a list of people of a network: it shows strangers who share the name (T37)", () => {
    const social = keywordDork("F2", "instagram.com");
    const title = "Léa Martin profiles | Facebook";
    expect(keepsPage(social, ctx.name, { url: "https://www.facebook.com/public/Léa-Martin", title })).toBe(false);
    expect(keepsPage(social, ctx.name, { url: "https://fr-fr.facebook.com/directory/people/L", title })).toBe(false);
    expect(keepsPage(social, ctx.name, { url: "https://www.instagram.com/explore/search/keyword/?q=lea", title })).toBe(false);
    expect(keepsPage(social, ctx.name, { url: "https://www.tiktok.com/discover/lea-martin", title })).toBe(false);
    const linkedIn = dorks.find((d) => d.site?.includes("linkedin.com"))!;
    expect(keepsPage(linkedIn, ctx.name, { url: "https://ch.linkedin.com/pub/dir/Léa/Martin", title: "Léa Martin - LinkedIn" })).toBe(false);
    // A profile of one person stays.
    expect(keepsPage(social, ctx.name, { url: "https://www.facebook.com/lea.martin.42", title: "Léa Martin | Facebook" })).toBe(true);
    expect(keepsPage(linkedIn, ctx.name, { url: "https://ch.linkedin.com/in/lea-martin", title: "Léa Martin - LinkedIn" })).toBe(true);
  });

  it("rare pseudo dork: any site, the pseudo in the address or the text", () => {
    const dork = find("pseudo", "I1");
    expect(keepsPage(dork, undefined, { url: "https://forum.example/u/42", title: "Profil de lmartin_06" })).toBe(true);
    expect(keepsPage(dork, undefined, { url: "https://forum.example/u/43", title: "Profil de quelqu'un" })).toBe(false);
  });

  it("pseudo dork: a YouTube address on a subdomain is a platform address", () => {
    const page = { url: "https://m.youtube.com/@lmartin_06", title: "lmartin_06 - YouTube" };
    expect(keepsPage(find("pseudo", "F2"), undefined, page)).toBe(true);
  });
});
