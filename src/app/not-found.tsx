import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageShell } from "@/components/site/page-shell";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page introuvable" };

/** Shown for an unknown address, and for /dev in a production build (D18). */
export default function NotFound() {
  return (
    <PageShell title="Page introuvable" intro="Cette adresse ne mène nulle part. Reviens à l'accueil pour lancer ta recherche ou faire un labo.">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "md" })}>
        <ArrowLeft aria-hidden="true" className="size-5" />
        Retour à l&apos;accueil
      </Link>
    </PageShell>
  );
}
