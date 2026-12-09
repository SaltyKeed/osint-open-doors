import Link from "next/link";
import type { ReactNode } from "react";
import { LABOS } from "@/app/labos/labos";
import { textLink } from "@/components/ui/styles";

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
