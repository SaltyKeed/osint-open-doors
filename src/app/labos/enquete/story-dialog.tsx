"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { ClueNote, Modal } from "./modal";
import { PROFILE, type Highlight } from "./profile";

interface Props {
  highlight: Highlight | undefined;
  /** Story shown first, when the quiz opens the very story that is a clue. */
  start: number;
  /** Clue detail by story id, for the question just answered. */
  clues: ReadonlyMap<string, string>;
  onClose: () => void;
}

const navButton =
  "absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white outline-none hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-text";

/**
 * The stories of a highlight, one at a time, in a vertical frame. They move on with a click or an arrow key,
 * never on a timer: the visitor reads at their pace, and nothing moves with prefers-reduced-motion.
 */
export function StoryDialog({ highlight, start, clues, onClose }: Props) {
  return (
    <Modal open={highlight !== undefined} onClose={onClose} labelledBy="story-title" className="w-auto">
      {highlight && <Stories key={`${highlight.id}-${start}`} highlight={highlight} start={start} clues={clues} onClose={onClose} />}
    </Modal>
  );
}

function Stories({ highlight, start, clues, onClose }: Required<Props> & { highlight: Highlight }) {
  const [index, setIndex] = useState(start);
  const story = highlight.stories[index];
  if (!story) return null;
  const last = highlight.stories.length - 1;

  // After the last story, the highlight closes, as on a real network.
  const next = () => (index < last ? setIndex(index + 1) : onClose());
  const previous = () => setIndex(Math.max(0, index - 1));

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") next();
    else if (event.key === "ArrowLeft") previous();
    else return;
    event.preventDefault();
  }

  const clue = clues.get(story.id);

  return (
    <div onKeyDown={onKeyDown} className="flex flex-col items-center gap-4">
      <div className="relative aspect-[9/16] h-[min(80vh,820px)] overflow-hidden rounded-2xl bg-[#0a0a0a]">
        {/* A square image fills the vertical frame with a blurred copy of itself, as a network does. */}
        <Image src={story.image} alt="" fill sizes="460px" unoptimized aria-hidden="true" className="scale-110 object-cover blur-2xl brightness-50" />
        <Image src={story.image} alt={story.alt} fill sizes="460px" unoptimized className="object-contain" />

        <div className="absolute inset-x-3 top-3 flex flex-col gap-3">
          <ol aria-label={`Story ${index + 1} sur ${highlight.stories.length}`} className="flex gap-1">
            {highlight.stories.map((s, i) => (
              <li key={s.id} className={cn("h-[3px] flex-1 rounded-full", i <= index ? "bg-white" : "bg-white/35")} />
            ))}
          </ol>
          <div className="flex items-center gap-2.5 text-white drop-shadow">
            <Image src={PROFILE.avatar} alt="" width={32} height={32} unoptimized className="size-8 rounded-full object-cover" />
            <h2 id="story-title" className="text-[16px] font-semibold">
              {PROFILE.handle} <span className="font-normal text-white/80">· {highlight.title}</span>
            </h2>
            <span className="text-[14px] text-white/75">{story.date}</span>
          </div>
        </div>

        {story.text && (
          <p className="absolute inset-x-6 bottom-[18%] mx-auto w-fit rounded-lg bg-black/65 px-4 py-2 text-center text-[20px] font-semibold text-white">
            {story.text}
          </p>
        )}

        {/* autoFocus: the arrows work at once, and Enter moves on. */}
        <button type="button" onClick={previous} disabled={index === 0} aria-label="Story précédente" className={cn(navButton, "left-3 disabled:invisible")}>
          <ChevronLeft aria-hidden="true" className="size-7" />
        </button>
        <button type="button" onClick={next} autoFocus aria-label={index < last ? "Story suivante" : "Fermer les stories"} className={cn(navButton, "right-3")}>
          <ChevronRight aria-hidden="true" className="size-7" />
        </button>
      </div>
      {clue && (
        <div className="w-[min(90vw,460px)]">
          <ClueNote detail={clue} />
        </div>
      )}
    </div>
  );
}
