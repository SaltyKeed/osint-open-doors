"use client";

import { Trash2 } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { eraseAll } from "./site-header";

/** Same look as the idle warning: one style for every dialog of the site. */
export const dialogClass =
  "m-auto w-[min(92vw,480px)] rounded-panel border border-line bg-panel p-8 text-text shadow-[var(--shadow-panel)] backdrop:bg-black/75 backdrop:backdrop-blur-sm";

/**
 * The "Effacer et terminer" button and its confirmation. A <dialog> and not window.confirm: a browser can
 * block confirmations, and the button would then erase nothing (T20, lot 4).
 */
export function EraseButton(): ReactNode {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button type="button" variant="ghost" size="sm" className="h-11 px-4" onClick={() => dialog.current?.showModal()}>
        <Trash2 aria-hidden="true" />
        Effacer et terminer
      </Button>
      {/* Escape closes it without erasing (native behavior of a modal dialog). */}
      <dialog ref={dialog} aria-labelledby="erase-title" aria-describedby="erase-text" className={dialogClass}>
        <p id="erase-title" className="mb-2 font-display text-[28px] font-semibold tracking-[-0.015em]">
          Tout effacer ?
        </p>
        <p id="erase-text" className="mb-6 text-[18px] text-text-2">
          Tes données sont effacées et tu reviens à l&apos;accueil.
        </p>
        <div className="flex flex-wrap justify-end gap-3">
          {/* The focus starts on "Annuler": Enter pressed by mistake erases nothing. */}
          <Button type="button" variant="ghost" autoFocus onClick={() => dialog.current?.close()}>
            Annuler
          </Button>
          <Button type="button" onClick={eraseAll}>
            Effacer
          </Button>
        </div>
      </dialog>
    </>
  );
}
