import type { Metadata } from "next";
import { PasswordLab } from "./password-lab";

export const metadata: Metadata = { title: "Forge ton mot de passe" };

export default function PasswordLabPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Forge ton mot de passe</h1>
      <PasswordLab />
    </main>
  );
}
