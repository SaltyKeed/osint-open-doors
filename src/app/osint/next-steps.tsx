import Link from "next/link";
import type { ReactNode } from "react";
import { LABOS } from "@/app/labos/labos";
import { nowActions, type Summary } from "@/shared/summary";

/** Link to the lab that trains a gesture, only if that lab exists. No data of the visitor goes to the lab. */
export function LabLink({ slug }: { slug: string | undefined }): ReactNode {
  const labo = LABOS.find((l) => l.slug === slug);
  if (!labo) return null;
  return (
    <Link href={`/labos/${labo.slug}`} className="text-blue-800 underline dark:text-blue-300">
      Essaie le labo « {labo.title} »
    </Link>
  );
}

/**
 * "Maintenant", the near-empty message, and what an attacker could do beyond this tool. `complete` is false
 * after an interrupted search: "few found" would then be wrong.
 */
export function NextSteps({ summary, complete }: { summary: Summary; complete: boolean }): ReactNode {
  const { gestures, few } = nowActions(summary.actions);
  return (
    <>
      <section className="space-y-2">
        <h2 className="text-xl font-medium">Maintenant : tes 3 gestes les plus urgents</h2>
        {few && complete && <p>On a trouvé peu de choses avec ces sources. C&apos;est bon signe, mais d&apos;autres traces peuvent exister.</p>}
        <ol className="list-inside list-decimal space-y-2">
          {gestures.map((gesture) => (
            <li key={gesture.id}>
              <span className="font-medium">{gesture.title}.</span> {gesture.detail} <LabLink slug={gesture.lab} />
            </li>
          ))}
        </ol>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-medium">Ce qu&apos;un attaquant ferait de plus</h2>
        <ul className="list-inside list-disc space-y-2">
          {summary.beyond.map((item) => (
            <li key={item.title}>
              <span className="font-medium">{item.title}.</span> {item.detail}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
