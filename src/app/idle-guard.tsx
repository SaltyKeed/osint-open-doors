"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { hasVisitorData, idleStep } from "./_search/idle";
import { useSearch } from "./_search/search-provider";
import { eraseAll } from "./site-header";

const TICK_MS = 1000;

/**
 * Erases everything after a long time without activity, with a warning first (T20, lot 4). It sits in the
 * menu, which stays mounted in the layout: one timer for the whole site, labs included.
 */
export function IdleGuard(): ReactNode {
  const pathname = usePathname();
  const { draft, events } = useSearch();
  const dialog = useRef<HTMLDialogElement>(null);
  const lastActivity = useRef(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  // Read by the interval and the listeners, which are set up once.
  const hasData = useRef(false);
  const warning = useRef(false);
  const visitedLab = useRef(false);

  useEffect(() => {
    visitedLab.current ||= pathname.startsWith("/labos/");
    hasData.current = hasVisitorData(pathname, draft, events.length, visitedLab.current);
  }, [pathname, draft, events.length]);

  // Uses only refs and a state setter: the listeners set up once can keep the first version.
  function stillHere() {
    // Woken up after the deadline (sleep, throttled tab): the first touch must not save the previous visitor's data.
    if (hasData.current && idleStep(Date.now(), lastActivity.current).state === "erase") {
      eraseAll();
      return;
    }
    lastActivity.current = Date.now();
    if (warning.current) {
      warning.current = false;
      setSecondsLeft(null);
      dialog.current?.close();
    }
  }

  useEffect(() => {
    lastActivity.current = Date.now();
    // During the warning, only a click or a key answers: a passer-by brushing the mouse keeps nothing open.
    const moved = () => {
      if (!warning.current) stillHere();
    };
    const answers = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    for (const type of answers) window.addEventListener(type, stillHere, { passive: true });
    window.addEventListener("pointermove", moved, { passive: true });

    let erased = false;
    const timer = window.setInterval(() => {
      const now = Date.now();
      // A clock set back would leave lastActivity in the future and stop the timer for the size of the jump.
      if (now < lastActivity.current) lastActivity.current = now;
      // Nothing to erase: the timer starts again from zero, so an empty page is never "erased".
      if (!hasData.current) {
        lastActivity.current = now;
        return;
      }
      const step = idleStep(now, lastActivity.current);
      if (step.state === "erase" && !erased) {
        erased = true;
        eraseAll();
      } else if (step.state === "warning") {
        if (!warning.current) {
          warning.current = true;
          dialog.current?.showModal();
        }
        setSecondsLeft(step.secondsLeft);
      }
    }, TICK_MS);

    return () => {
      window.clearInterval(timer);
      for (const type of answers) window.removeEventListener(type, stillHere);
      window.removeEventListener("pointermove", moved);
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="idle-title"
      aria-describedby="idle-timer"
      // Escape, or a close request without a key (back gesture), counts as an answer.
      onCancel={stillHere}
      className="m-auto max-w-sm rounded border border-zinc-400 bg-white p-6 text-zinc-900 backdrop:bg-black/50 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <p id="idle-title" className="mb-2 font-semibold">
        Tu es encore là ?
      </p>
      <p id="idle-timer" role="timer" className="mb-4">
        Tes données seront effacées dans {secondsLeft ?? 0} secondes.
      </p>
      {/* onClick too: a screen reader can send a click without a pointer or key event. */}
      <button type="button" autoFocus onClick={stillHere} className="rounded bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900">
        Je suis encore là
      </button>
    </dialog>
  );
}
