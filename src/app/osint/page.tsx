import type { Metadata } from "next";
import { PageShell } from "@/components/site/page-shell";
import { SearchForm } from "./search-form";
import { TrailView } from "./trail-view";

export const metadata: Metadata = { title: "OSINT" };

export default function OsintPage() {
  return (
    <PageShell
      title="Ta piste détaillée"
      intro="Chaque information trouvée, la source qui l'a donnée et ce que tu peux faire pour la retirer."
    >
      <div className="flex flex-col gap-8">
        <SearchForm />
        <TrailView />
      </div>
    </PageShell>
  );
}
