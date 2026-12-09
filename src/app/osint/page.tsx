import type { Metadata } from "next";
import { PageShell } from "@/components/site/page-shell";
import { ResultsView } from "./results-view";

export const metadata: Metadata = { title: "OSINT" };

/** Read only (T24): the search runs on the welcome screen; this page shows what it found and what to do. */
export default function OsintPage() {
  return (
    <PageShell
      title="Tes résultats"
      intro="Ce qu'on a trouvé de public sur toi, d'où ça vient et ce que tu peux faire pour le retirer."
      width="full"
    >
      <ResultsView />
    </PageShell>
  );
}
