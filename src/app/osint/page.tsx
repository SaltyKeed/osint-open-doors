import type { Metadata } from "next";
import { SearchForm } from "./search-form";
import { TrailView } from "./trail-view";

export const metadata: Metadata = { title: "OSINT" };

export default function OsintPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">OSINT</h1>
      <SearchForm />
      <TrailView />
    </main>
  );
}
