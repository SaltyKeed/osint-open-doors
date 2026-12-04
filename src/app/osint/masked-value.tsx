"use client";

import { useState, type ReactNode } from "react";
import type { Finding } from "@/server/domain/finding";
import { isWebAddress, maskValue } from "@/shared/masking";

/** One value, masked until the visitor presses the eye. A photo (A5) is loaded only once revealed. */
export function MaskedValue({ finding }: { finding: Finding }): ReactNode {
  const [shown, setShown] = useState(false);
  const { field, value } = finding;

  let content: ReactNode = maskValue(field, value);
  if (shown && field === "A5" && isWebAddress(value)) {
    content = (
      // A plain <img>, as in the cards: the photo comes from a site we do not know in advance (T10).
      // eslint-disable-next-line @next/next/no-img-element
      <img src={value} alt="Ta photo de profil" width={48} height={48} referrerPolicy="no-referrer" className="h-12 w-12 rounded object-cover" />
    );
  } else if (shown && isWebAddress(value)) {
    content = (
      <a href={value} target="_blank" rel="noreferrer" className="break-all text-blue-800 underline dark:text-blue-300">
        {value}
      </a>
    );
  } else if (shown) {
    content = value;
  }

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-2">
      <span className="break-all">{content}</span>
      {finding.confidence === "probable" && <span className="text-sm text-zinc-600 dark:text-zinc-400">(probable)</span>}
      <button
        type="button"
        aria-pressed={shown}
        aria-label={shown ? "Cacher" : "Montrer"}
        onClick={() => setShown(!shown)}
        className="rounded border border-zinc-400 px-2 text-sm"
      >
        {shown ? "cacher" : "voir"}
      </button>
    </span>
  );
}
