import type { Metadata } from "next";
import { PageShell } from "@/components/site/page-shell";
import { PasswordLab } from "./password-lab";

export const metadata: Metadata = { title: "Forge ton mot de passe" };

export default function PasswordLabPage() {
  return (
    <PageShell title="Forge ton mot de passe" width="narrow">
      <PasswordLab />
    </PageShell>
  );
}
