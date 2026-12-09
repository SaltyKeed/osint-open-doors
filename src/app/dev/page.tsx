import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isDevConsoleEnabled } from "@/server/dev/inspect-sources";
import { SOURCES } from "@/server/providers/registry";
import { DevConsole } from "./dev-console";
import { InvestigationConsole } from "./investigation-console";

export const metadata: Metadata = { title: "Console de test des sources" };

// Dev console (D18): 404 in a production build, so it never reaches the kiosk.
export default function DevPage() {
  if (!isDevConsoleEnabled()) notFound();
  const sources = SOURCES.map((s) => ({ id: s.id, accepts: [...s.accepts] }));
  return (
    <main className="mx-auto w-full max-w-[1240px] space-y-10 px-6 pt-14 pb-24 text-[15px] md:px-12">
      <h1 className="font-display text-[44px] leading-[1.02] font-semibold tracking-[-0.03em]">Console de test</h1>
      <DevConsole sources={sources} />
      <section className="space-y-4">
        <h2 className="font-display text-[28px] font-semibold">Enquête complète</h2>
        <p className="text-label">
          Appelle <code>/api/search</code> comme le formulaire du visiteur et affiche les événements du
          moteur, sans la réponse brute.
        </p>
        <InvestigationConsole />
      </section>
    </main>
  );
}
