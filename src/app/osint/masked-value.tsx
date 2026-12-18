"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Finding } from "@/server/domain/finding";
import { FIELD_LABELS } from "@/shared/fiche-fields";
import { isWebAddress, maskValue } from "@/shared/masking";
import { Button } from "@/components/ui/button";
import { textLink } from "@/components/ui/styles";
import { cn } from "@/lib/utils";

/** One value, masked until the visitor presses the eye. A photo (A5) is loaded only once revealed. */
export function MaskedValue({ finding }: { finding: Finding }): ReactNode {
  const [shown, setShown] = useState(false);
  const { field, value } = finding;

  const masked = maskValue(field, value);
  let content: ReactNode = masked;
  if (shown && field === "A5" && isWebAddress(value)) {
    content = (
      // A plain <img>, as in the cards: the photo comes from a site we do not know in advance (T10).
      // eslint-disable-next-line @next/next/no-img-element
      <img src={value} alt="Ta photo de profil" width={48} height={48} referrerPolicy="no-referrer" className="h-12 w-12 rounded-lg border border-line object-cover" />
    );
  } else if (shown && isWebAddress(value)) {
    content = (
      <a href={value} target="_blank" rel="noreferrer" className={cn(textLink, "break-all")}>
        {value}
      </a>
    );
  } else if (shown) {
    content = value;
  }

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-2">
      <span className="break-all">{content}</span>
      {finding.confidence === "probable" && <span className="rounded-full border border-line-strong px-2 py-0.5 font-sans text-[13px] text-label">probable</span>}
      {/* Nothing to reveal when the value is never masked (a breach name, an infection date). */}
      {masked !== value && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-pressed={shown}
          // The field in the name: a page with twenty "Montrer" buttons is useless with a screen reader.
          aria-label={`${shown ? "Cacher" : "Montrer"} : ${FIELD_LABELS[field].toLowerCase()}`}
          onClick={() => setShown(!shown)}
          className="h-8 font-sans"
        >
          {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {shown ? "cacher" : "voir"}
        </Button>
      )}
    </span>
  );
}
