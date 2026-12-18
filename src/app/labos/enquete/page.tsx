import type { Metadata } from "next";
import { PageShell } from "@/components/site/page-shell";
import { InvestigationLab } from "./investigation-lab";

export const metadata: Metadata = { title: "Enquête sur Léo" };

export default function InvestigationLabPage() {
  return (
    <PageShell
      title="Enquête sur Léo"
      intro="Léo a un compte public. Fouille ses publications et ses stories à la une, puis réponds aux questions. Léo n'existe pas : tout est inventé."
    >
      <InvestigationLab />
    </PageShell>
  );
}
