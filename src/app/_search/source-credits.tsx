import type { ReactNode } from "react";
import type { Finding } from "@/server/domain/finding";
import { textLink } from "@/components/ui/styles";

/**
 * The credits the terms of use ask for, shown only when the source gave something: search.ch (T13) and a
 * « Powered by LeakCheck » link (T29).
 */
export function SourceCredits({ findings, className }: { findings: readonly Finding[]; className?: string }): ReactNode {
  const from = (id: string) => findings.some((f) => f.sources.includes(id));
  return (
    <>
      {from("searchch") && <p className={className}>Données d’annuaire : search.ch, Swisscom Directories AG</p>}
      {from("leakcheck") && (
        <p className={className}>
          Fuites :{" "}
          <a href="https://leakcheck.io" target="_blank" rel="noreferrer" className={textLink}>
            Powered by LeakCheck
          </a>
        </p>
      )}
    </>
  );
}
