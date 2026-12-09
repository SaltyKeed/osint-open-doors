"use client";

import { useMemo, useState } from "react";
import { PostDialog } from "./post-dialog";
import { HIGHLIGHTS, POSTS, QUESTIONS, type Clue } from "./profile";
import { ProfileView } from "./profile-view";
import { QuizPanel } from "./quiz-panel";
import { highlighted } from "./quiz";
import { StoryDialog } from "./story-dialog";

type Opened = { kind: "post"; id: string } | { kind: "highlight"; id: string; start: number } | null;

/**
 * The state of the lab, in memory only (guide 07): the question, the choice, the answers and what is open.
 * Leaving the page or "Effacer et terminer" forgets it all.
 */
export function InvestigationLab() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [validated, setValidated] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [opened, setOpened] = useState<Opened>(null);
  const [round, setRound] = useState(0);

  // Clues are shown only for the question just answered; at the end, none.
  const answered = validated ? QUESTIONS[index] : undefined;
  const marks = useMemo(() => highlighted(answered), [answered]);
  const clueDetails = useMemo(() => new Map(answered?.clues.map((clue) => [clue.target, clue.detail])), [answered]);

  function validate() {
    if (choice === null) return;
    setAnswers((previous) => [...previous, choice]);
    setValidated(true);
  }

  function next() {
    setIndex(index + 1);
    setChoice(null);
    setValidated(false);
  }

  function restart() {
    setIndex(0);
    setChoice(null);
    setValidated(false);
    setAnswers([]);
    setRound(round + 1);
  }

  function openClue(clue: Clue) {
    const highlight = HIGHLIGHTS.find((h) => h.stories.some((story) => story.id === clue.target));
    if (highlight) setOpened({ kind: "highlight", id: highlight.id, start: highlight.stories.findIndex((s) => s.id === clue.target) });
    else setOpened({ kind: "post", id: clue.target });
  }

  const post = opened?.kind === "post" ? POSTS.find((p) => p.id === opened.id) : undefined;
  const highlight = opened?.kind === "highlight" ? HIGHLIGHTS.find((h) => h.id === opened.id) : undefined;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
      <ProfileView
        posts={marks.posts}
        highlights={marks.highlights}
        onOpenPost={(id) => setOpened({ kind: "post", id })}
        onOpenHighlight={(id) => setOpened({ kind: "highlight", id, start: 0 })}
      />
      <div className="lg:sticky lg:top-8">
        <QuizPanel
          index={index}
          round={round}
          choice={choice}
          validated={validated}
          answers={answers}
          onChoose={setChoice}
          onValidate={validate}
          onNext={next}
          onRestart={restart}
          onOpenClue={openClue}
        />
      </div>
      <PostDialog post={post} clue={post && clueDetails.get(post.id)} onClose={() => setOpened(null)} />
      <StoryDialog
        highlight={highlight}
        start={opened?.kind === "highlight" ? opened.start : 0}
        clues={clueDetails}
        onClose={() => setOpened(null)}
      />
    </div>
  );
}
