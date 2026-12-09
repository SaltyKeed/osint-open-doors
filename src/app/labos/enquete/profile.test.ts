import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HIGHLIGHTS, POSTS, PROFILE, QUESTIONS } from "./profile";

const storyIds = HIGHLIGHTS.flatMap((highlight) => highlight.stories.map((story) => story.id));

describe("profile of Léo", () => {
  it("keeps few posts and many stories: the clues hide in the highlights", () => {
    expect(POSTS).toHaveLength(6);
    expect(storyIds.length).toBeGreaterThanOrEqual(20);
    expect(QUESTIONS).toHaveLength(7);
  });

  it("gives every post, story and highlight its own id", () => {
    const ids = [...POSTS.map((post) => post.id), ...storyIds, ...HIGHLIGHTS.map((highlight) => highlight.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts the answer of each question among its choices, once", () => {
    for (const question of QUESTIONS) {
      expect(question.choices.filter((choice) => choice === question.answer)).toHaveLength(1);
      expect(new Set(question.choices).size).toBe(question.choices.length);
    }
  });

  it("points every clue to an existing post or story", () => {
    const targets = new Set([...POSTS.map((post) => post.id), ...storyIds]);
    for (const question of QUESTIONS) {
      expect(question.clues.length).toBeGreaterThan(0);
      for (const clue of question.clues) expect(targets, clue.target).toContain(clue.target);
    }
  });

  it("finds every image in public/labos/enquete", () => {
    const images = [PROFILE.avatar, ...POSTS.map((post) => post.image), ...HIGHLIGHTS.flatMap((h) => h.stories.map((s) => s.image))];
    for (const image of images) {
      expect(image).toMatch(/^\/labos\/enquete\/[a-z-]+\.webp$/);
      expect(existsSync(join(process.cwd(), "public", image)), image).toBe(true);
    }
  });

  it("keeps the persona of the spec", () => {
    expect(PROFILE.handle).toBe("leo_var10");
    expect(QUESTIONS.map((question) => question.answer)).toContain("Rocky2006!");
    expect(QUESTIONS.map((question) => question.answer)).toEqual(
      expect.arrayContaining(["Rue des Vergers 12, Montaval", "3 mai 2006", "Sandrine", "Mardi et jeudi"]),
    );
  });
});
