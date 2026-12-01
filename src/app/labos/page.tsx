import type { Metadata } from "next";
import Link from "next/link";
import { LABOS } from "./labos";

export const metadata: Metadata = { title: "LABOS" };

export default function LabosPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">LABOS</h1>
      {LABOS.length === 0 ? (
        <p>Les labos arrivent bientôt</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {LABOS.map((labo) => (
            <li key={labo.slug}>
              <Link href={`/labos/${labo.slug}`} className="block h-full space-y-2 rounded border border-zinc-400 p-4 hover:underline">
                <h2 className="text-xl font-medium">{labo.title}</h2>
                <p className="text-sm">{labo.minutes} min</p>
                <p>{labo.pitch}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
