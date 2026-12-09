"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Logo, MainNav, type Section } from "@/components/site/brand";
import { EraseButton } from "./erase-dialog";
import { IdleGuard } from "./idle-guard";

// "/" is the OSINT welcome screen (handoff); /osint, the detailed trail, belongs to the OSINT part too.
function sectionOf(pathname: string): Section | null {
  if (pathname.startsWith("/labos")) return "labos";
  if (pathname === "/" || pathname.startsWith("/osint")) return "osint";
  return null;
}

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
    <>
      {/* The welcome screen has its own header and its own "Effacer et terminer". */}
      {pathname !== "/" && (
        <header className="flex flex-wrap items-center justify-between gap-6 px-6 pt-[31px] md:px-12 xl:px-24">
          <Logo href="/" />
          <div className="flex items-center gap-4 md:gap-6">
            <MainNav current={sectionOf(pathname)} />
            <EraseButton />
          </div>
        </header>
      )}
      {/* Always at the same place in the tree: React keeps its state (visited lab, timer) from page to page. */}
      <IdleGuard />
    </>
  );
}
