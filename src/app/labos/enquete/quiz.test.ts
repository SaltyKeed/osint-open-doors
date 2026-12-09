import { describe, expect, it } from "vitest";
import { QUESTIONS, type Question } from "./profile";
import { highlighted, isRight, score } from "./quiz";

const byId = (id: string): Question => {
  const question = QUESTIONS.find((q) => q.id === id);
  if (!question) throw new Error(id);
  return question;
};

describe("isRight", () => {
  it("accepts only the right choice", () => {
    const password = byId("mot-de-passe");
    expect(isRight(password, "Rocky2006!")).toBe(true);
    expect(isRight(password, "leo_var10")).toBe(false);
  });
});

describe("highlighted", () => {
  it("highlights the posts and the highlights that hold the clues", () => {
    const address = highlighted(byId("adresse"));
    expect([...address.posts]).toEqual([]);
    expect([...address.highlights]).toEqual(["maison"]);

    const password = highlighted(byId("mot-de-passe"));
    expect([...password.posts]).toEqual([]);
    expect([...password.highlights].sort()).toEqual(["anniversaire", "maison", "rocky"]);

    // The mother signs a card in a story and comments a post.
    const mother = highlighted(byId("mere"));
    expect([...mother.posts]).toEqual(["post-but"]);
    expect([...mother.highlights]).toEqual(["anniversaire"]);
  });

  it("highlights nothing without a question", () => {
    const none = highlighted(undefined);
    expect(none.posts.size + none.highlights.size).toBe(0);
  });
});

describe("score", () => {
  it("counts the right answers", () => {
    const answers = QUESTIONS.map((question) => question.answer);
    expect(score(QUESTIONS, answers)).toBe(7);
    expect(score(QUESTIONS, ["", ...answers.slice(1)])).toBe(6);
    expect(score(QUESTIONS, [])).toBe(0);
  });
});
