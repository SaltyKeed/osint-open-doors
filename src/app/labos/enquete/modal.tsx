"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}

/**
 * A native modal <dialog>, as the other dialogs of the site (erase-dialog.tsx): the browser traps the focus,
 * closes it with Escape and gives the focus back to the button that opened it.
 */
export function Modal({ open, onClose, labelledBy, className, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      onClose={onClose}
      // A click on the dark backdrop (the dialog itself, outside its content) closes it, as on a real network.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "m-auto overflow-visible bg-transparent p-0 text-text backdrop:bg-black/85 backdrop:backdrop-blur-sm",
        className,
      )}
    >
      {open && children}
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className="fixed top-5 right-5 grid size-12 place-items-center rounded-full bg-white/10 text-white outline-none hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-text"
      >
        <X aria-hidden="true" className="size-6" />
      </button>
    </dialog>
  );
}

/** The blue box that tells, inside an opened post or story, which detail gives the answer away. */
export function ClueNote({ detail }: { detail: string }) {
  return (
    <p className="rounded-xl border border-accent/60 bg-accent/15 px-4 py-3 text-[16px] leading-snug text-text">
      <span className="font-semibold text-accent-soft">Indice : </span>
      {detail}
    </p>
  );
}
