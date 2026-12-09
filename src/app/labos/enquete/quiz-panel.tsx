"use client";

import Link from "next/link";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Panel } from "@/components/site/panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { QUESTIONS, TAKEAWAY, type Clue } from "./profile";
import { isRight, score } from "./quiz";

const eyebrow = "font-mono text-[14px] font-medium tracking-[0.12em] text-accent-text uppercase";
const title = "font-display text-[28px] leading-[1.15] font-semibold tracking-[-0.015em] outline-none md:text-[30px]";

interface Props {
  /** Index of the question; QUESTIONS.length once all are answered. */
  index: number;
  /** Goes up at each restart, so that the focus goes back to question 1. */
  round: number;
  choice: string | null;
  validated: boolean;
  answers: readonly string[];
  onChoose: (choice: string) => void;
  onValidate: () => void;
  onNext: () => void;
  onRestart: () => void;
  onOpenClue: (clue: Clue) => void;
}

/** One question at a time; once validated, the answer and the posts that gave it away; at the end, the summary. */
export function QuizPanel(props: Props) {
  const { index, round, choice, validated, answers, onChoose, onValidate, onNext, onRestart, onOpenClue } = props;
  const heading = useRef<HTMLHeadingElement>(null);
  const question = QUESTIONS[index];

  // The focus follows the step, so a keyboard visitor starts reading the new question or the summary. Not when
  // the page opens: its title comes first. Restarting moves it back to question 1.
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) heading.current?.focus();
    mounted.current = true;
  }, [index, round]);

  // "Valider" disappears once pressed: the focus goes to the result, which is read first.
  const result = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (validated) result.current?.focus();
  }, [validated]);

  if (!question) {
    const right = score(QUESTIONS, answers);
    return (
      <Panel className="flex flex-col gap-6">
        <span className={eyebrow}>Bilan</span>
        <h2 ref={heading} tabIndex={-1} className={title}>
          {right} bonne{right > 1 ? "s" : ""} réponse{right > 1 ? "s" : ""} sur {QUESTIONS.length}
        </h2>
        <div className="flex flex-col gap-3">
          <p className="text-[18px] text-text-2">Avec un seul compte public, un inconnu sait maintenant :</p>
          <ul className="flex flex-col gap-2 text-[18px]">
            {QUESTIONS.map((q) => (
              <li key={q.id} className="flex gap-3">
                <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-accent-text" />
                {q.learned}
              </li>
            ))}
          </ul>
        </div>
        <p className="rounded-xl border border-accent/50 bg-accent/10 px-5 py-4 font-display text-[22px] leading-snug font-semibold">
          {TAKEAWAY}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" size="md" onClick={onRestart}>
            <RotateCcw aria-hidden="true" />
            Recommencer
          </Button>
          <Link href="/labos/mot-de-passe" className={buttonVariants({ size: "md" })}>
            Labo : forge ton mot de passe
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </Panel>
    );
  }

  const right = validated && choice !== null && isRight(question, choice);

  return (
    <Panel className="flex flex-col gap-6">
      <span className={eyebrow}>
        Question {index + 1} sur {QUESTIONS.length}
      </span>
      <h2 ref={heading} tabIndex={-1} id="quiz-question" className={title}>
        {question.prompt}
      </h2>

      {/* Native radios: the arrow keys move between the choices, as in any form. */}
      <fieldset aria-labelledby="quiz-question" disabled={validated} className="flex flex-col gap-2.5">
        {question.choices.map((option) => {
          const good = validated && option === question.answer;
          const wrong = validated && option === choice && !good;
          return (
            <label
              key={option}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border border-line-strong bg-input px-4 py-3.5 text-[18px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text has-[:focus-visible]:outline-solid",
                option === choice && !validated && "border-accent",
                good && "border-accent bg-accent/15",
                wrong && "border-danger/70",
                validated && "cursor-default",
              )}
            >
              <input
                type="radio"
                name={question.id}
                value={option}
                checked={option === choice}
                onChange={() => onChoose(option)}
                className="size-5 accent-accent"
              />
              <span className="flex-1">{option}</span>
              {good && <Check aria-label="bonne réponse" className="size-5 text-accent-text" />}
              {wrong && <X aria-label="ta réponse" className="size-5 text-danger" />}
            </label>
          );
        })}
      </fieldset>

      {!validated ? (
        <Button type="button" size="md" className="self-start" disabled={choice === null} onClick={onValidate}>
          Valider
        </Button>
      ) : (
        <div className="flex flex-col gap-4" role="status">
          <p ref={result} tabIndex={-1} className="text-[20px] font-semibold outline-none">
            {right ? "Bien vu !" : `Pas tout à fait : la réponse est « ${question.answer} ».`}
          </p>
          <div className="flex flex-col gap-2">
            <p className="text-[17px] text-text-2">Ce qui l&apos;a trahi, surligné dans son profil :</p>
            <ul className="flex flex-col gap-2">
              {question.clues.map((clue) => (
                <li key={clue.target}>
                  <button
                    type="button"
                    onClick={() => onOpenClue(clue)}
                    className="w-full rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-left text-[17px] leading-snug outline-none hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-text"
                  >
                    {clue.detail} <span className="font-semibold whitespace-nowrap text-accent-soft">Voir</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Button type="button" size="md" className="self-start" onClick={onNext}>
            {index + 1 < QUESTIONS.length ? "Question suivante" : "Voir le bilan"}
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      )}
    </Panel>
  );
}
