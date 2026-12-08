import { describe, expect, it } from "vitest";
import { checkStrength, ONE_YEAR_SECONDS, phraseAdvice, type Strength } from "./strength";

describe("checkStrength", () => {
  it("finds a first name and a year quickly", () => {
    expect(checkStrength("Marie2008!").seconds).toBeLessThan(ONE_YEAR_SECONDS);
  });

  it("explains a keyboard pattern in French", () => {
    expect(checkStrength("azertyuiop").warning).toMatch(/clavier/i);
  });

  it("rates a long phrase far above a short password", () => {
    expect(checkStrength("ma tortue mange des pneus bleus").seconds).toBeGreaterThan(
      checkStrength("Marie2008!").seconds * 1000,
    );
  });

  it("rates the mix tested at the stand like Bitwarden: days, not a second", () => {
    // Same engine and scenario as the Bitwarden tester (offline slow hashing, 10 000 guesses per second): 12 days
    // with zxcvbn-ts 4.3.0. A range, so that an update of the dictionaries does not break the test.
    const { seconds } = checkStrength("$l0WN!igg@");
    expect(seconds).toBeGreaterThan(86_400);
    expect(seconds).toBeLessThan(ONE_YEAR_SECONDS);
  });

  it("sees English words in disguise", () => {
    const s = checkStrength("$l0wD0nk3y");
    expect(s.seconds).toBeLessThan(ONE_YEAR_SECONDS);
    expect(s.suggestions).toContain("Remplacer « a » par « @ » ne trompe pas un pirate.");
  });

  it.each(["Marie2008!", "P@ssw0rd2008!"])("keeps %s weak: words and a year, under a day", (password) => {
    // A modern site: hours, not less than a second, and not months either.
    const { seconds } = checkStrength(password);
    expect(seconds).toBeGreaterThan(60);
    expect(seconds).toBeLessThan(86_400);
  });

  it("shows 'des siècles' beyond a century", () => {
    expect(checkStrength("ma tortue mange des pneus bleus le mardi").display).toBe("des siècles");
  });

  it("never pushes capitals, the opposite of the lab's idea", () => {
    for (const password of ["Marie2008!", "marie2008", "MARIEDUPONT"]) {
      for (const text of checkStrength(password).suggestions) expect(text).not.toMatch(/Mettez|Utilisez des majuscules/);
    }
  });

  it("speaks to the visitor with tu, like the rest of the screen", () => {
    for (const password of ["Marie2008!", "azertyuiop", "aaaaaa", "abcdef", "01/02/2008", "password", "drowssap"]) {
      const { warning, suggestions } = checkStrength(password);
      for (const text of [warning ?? "", ...suggestions]) expect(text).not.toMatch(/\b(vous|votre|vos)\b|ez\b/i);
    }
  });

  it("gives nothing to show for an empty field", () => {
    expect(checkStrength("")).toEqual({ seconds: 0, display: "", warning: null, suggestions: [] });
  });
});

describe("phraseAdvice", () => {
  const weak: Strength = { seconds: 10, display: "10 secondes", warning: null, suggestions: [] };
  const strong: Strength = { ...weak, seconds: ONE_YEAR_SECONDS };

  it("asks for 4 words", () => {
    expect(phraseAdvice("jaime mon chien", strong)).toBe("Écris au moins 4 mots.");
  });

  it("asks for an unrelated word when 4 words are weak", () => {
    expect(phraseAdvice("je suis le meilleur", weak)).toBe("Ajoute un mot qui n'a rien à voir avec le reste.");
  });

  it("has no advice for a strong phrase", () => {
    expect(phraseAdvice("ma tortue mange des pneus", strong)).toBeNull();
  });

  it("counts words separated by several spaces once", () => {
    expect(phraseAdvice("  un   deux  trois  ", strong)).toBe("Écris au moins 4 mots.");
  });
});
