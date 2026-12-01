"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/osint", label: "OSINT" },
  { href: "/labos", label: "LABOS" },
];

/** Forgets the visitor: a full page load also drops the pages Next.js keeps hidden with their state (cacheComponents). */
export function eraseAll(): void {
  window.location.replace("/");
}

export function SiteHeader() {
  const pathname = usePathname();

  useEffect(() => {
    // The "back" button can bring back a page the browser kept in memory, with the previous visitor's data.
    function reloadRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", reloadRestoredPage);
    return () => window.removeEventListener("pageshow", reloadRestoredPage);
  }, []);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-400 p-4">
      <nav aria-label="Menu principal" className="flex flex-wrap gap-x-6 gap-y-2">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? "page" : undefined}
            className="hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        onClick={() => {
          if (window.confirm("Effacer tes données et revenir à l'accueil ?")) eraseAll();
        }}
        className="rounded bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
      >
        Effacer et terminer
      </button>
    </header>
  );
}
