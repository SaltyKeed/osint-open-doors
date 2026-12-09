// Rules of the quiz, apart from the screen so that they are tested on their own (guide 07).
import { HIGHLIGHTS, type Question } from "./profile";

export function isRight(question: Question, choice: string): boolean {
  return choice === question.answer;
}

/**
 * What to outline in the profile once a question is answered: the posts it points to, and the highlights that
 * hold a story it points to (a story itself is only seen once its highlight is opened). Nothing without a question.
 */
export function highlighted(question: Question | undefined): { posts: Set<string>; highlights: Set<string> } {
  const posts = new Set<string>();
  const highlights = new Set<string>();
  for (const { target } of question?.clues ?? []) {
    const highlight = HIGHLIGHTS.find((h) => h.stories.some((story) => story.id === target));
    if (highlight) highlights.add(highlight.id);
    else posts.add(target);
  }
  return { posts, highlights };
}

/** Number of right answers; answers[i] is the choice for questions[i], missing when not answered. */
export function score(questions: readonly Question[], answers: readonly string[]): number {
  return questions.filter((question, i) => answers[i] !== undefined && isRight(question, answers[i])).length;
}
