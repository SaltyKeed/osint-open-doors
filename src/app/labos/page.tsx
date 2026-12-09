import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { PageShell } from "@/components/site/page-shell";
import { LABOS } from "./labos";

export const metadata: Metadata = { title: "LABOS" };

export default function LabosPage() {
  return (
    <PageShell title="LABOS" intro="Des exercices courts pour protéger tes données. Choisis-en un, ils sont indépendants.">
      {LABOS.length === 0 ? (
        <p className="text-[20px] text-text-2">Les labos arrivent bientôt</p>
      ) : (
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {LABOS.map((labo) => (
            <li key={labo.slug}>
              {/* The whole card is the link: one Tab stop per lab, and a big target for the mouse. */}
              <Link
                href={`/labos/${labo.slug}`}
                className="group relative flex h-full flex-col gap-4 rounded-panel border border-line bg-panel p-8 shadow-[var(--shadow-panel)] outline-none transition-colors hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-accent-text"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 -top-px h-px bg-[linear-gradient(90deg,transparent,#2b6fd1,transparent)]"
                />
                <span className="flex w-fit items-center gap-2 rounded-full border border-line-strong px-3 py-1 text-[14px] font-semibold text-label">
                  <Clock aria-hidden="true" className="size-4" />
                  {labo.minutes} min
                </span>
                <h2 className="font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.015em]">{labo.title}</h2>
                <p className="text-[18px] text-text-2">{labo.pitch}</p>
                <span className="mt-auto flex items-center gap-2 pt-2 text-[17px] font-semibold text-accent-text">
                  Commencer
                  <ArrowRight aria-hidden="true" className="size-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
