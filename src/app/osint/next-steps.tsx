import Link from "next/link";
import type { ReactNode } from "react";
import { LABOS } from "@/app/labos/labos";
import { Panel, PanelTitle } from "@/components/site/panel";
import { textLink } from "@/components/ui/styles";
import { nowActions, type Summary } from "@/shared/summary";

/** Link to the lab that trains a gesture, only if that lab exists. No data of the visitor goes to the lab. */
export function LabLink({ slug }: { slug: string | undefined }): ReactNode {
  const labo = LABOS.find((l) => l.slug === slug);
  if (!labo) return null;
  return (
    <Link href={`/labos/${labo.slug}`} className={textLink}>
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
      <Panel aria-labelledby="now-title" className="flex flex-col gap-6">
        <PanelTitle id="now-title">Maintenant : tes 3 gestes les plus urgents</PanelTitle>
        {few && complete && (
          <p className="text-[18px] text-text-2">
            On a trouvé peu de choses avec ces sources. C&apos;est bon signe, mais d&apos;autres traces peuvent exister.
          </p>
        )}
        <ol className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {gestures.map((gesture, index) => (
            <li key={gesture.id} className="flex flex-col gap-3 rounded-xl border border-line bg-[#0a0b0f] p-6">
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-accent font-display text-[18px] font-bold text-white"
              >
                {index + 1}
              </span>
              <p className="font-display text-[20px] leading-[1.25] font-semibold">{gesture.title}.</p>
              <p className="text-[16px] leading-[1.5] text-text-2">{gesture.detail}</p>
              <LabLink slug={gesture.lab} />
            </li>
          ))}
        </ol>
      </Panel>
      <Panel aria-labelledby="beyond-title" className="flex flex-col gap-6">
        <PanelTitle id="beyond-title">Ce qu&apos;un attaquant ferait de plus</PanelTitle>
        <ul className="flex flex-col gap-4">
          {summary.beyond.map((item) => (
            <li key={item.title} className="flex gap-3 text-[17px] leading-[1.5] text-text-2">
              <span aria-hidden="true" className="mt-[10px] size-1.5 shrink-0 rounded-full bg-danger" />
              <span>
                <span className="font-semibold text-text">{item.title}.</span> {item.detail}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
