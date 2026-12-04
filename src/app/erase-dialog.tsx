"use client";

import { useRef, type ReactNode } from "react";
import { eraseAll } from "./site-header";

/**
 * The "Effacer et terminer" button and its confirmation. A <dialog> and not window.confirm: a browser can
 * block confirmations, and the button would then erase nothing (T20, lot 4).
 */
export function EraseButton(): ReactNode {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="rounded bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
      >
        Effacer et terminer
      </button>
      {/* Escape closes it without erasing (native behavior of a modal dialog). */}
      <dialog
        ref={dialog}
        aria-labelledby="erase-title"
        className="m-auto max-w-sm rounded border border-zinc-400 bg-white p-6 text-zinc-900 backdrop:bg-black/50 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <p id="erase-title" className="mb-4">
          Effacer tes données et revenir à l&apos;accueil ?
        </p>
        <div className="flex flex-wrap justify-end gap-3">
          {/* The focus starts on "Annuler": Enter pressed by mistake erases nothing. */}
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className="rounded border border-zinc-400 px-4 py-2">
            Annuler
          </button>
          <button type="button" onClick={eraseAll} className="rounded bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900">
            Effacer
          </button>
        </div>
      </dialog>
    </>
  );
}
