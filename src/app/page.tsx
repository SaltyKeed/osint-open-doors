import Link from "next/link";

const ENTRIES = [
  { href: "/osint", title: "OSINT", text: "Cherche ce qu'internet sait de toi et découvre ta fiche." },
  { href: "/labos", title: "LABOS", text: "Apprends à te protéger avec des exercices de quelques minutes." },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">OSINT Open Doors</h1>
      <p>Découvre ce qu&apos;internet sait de toi et apprends à te protéger.</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {ENTRIES.map((entry) => (
          <li key={entry.href}>
            <Link href={entry.href} className="block h-full space-y-2 rounded border border-zinc-400 p-6 hover:underline">
              <h2 className="text-xl font-medium">{entry.title}</h2>
              <p>{entry.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
