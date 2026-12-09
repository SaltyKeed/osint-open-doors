import Link from "next/link";
import { cn } from "@/lib/utils";

/** Logo and name of the site, as in the handoff. A link to the welcome screen when `href` is given. */
export function Logo({ href }: { href?: string }) {
  const content = (
    <>
      <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4d9dff" strokeWidth="1.6">
        <circle cx="12" cy="12" r="10" />
        <ellipse cx="12" cy="12" rx="4.5" ry="10" />
        <path d="M2.5 9h19M2.5 15h19" />
        <circle cx="14.5" cy="8" r="1.8" fill="#ff073a" stroke="none" />
      </svg>
      <span className="font-display text-[20px] font-semibold tracking-[-0.01em]">OSINT Open Doors</span>
    </>
  );
  if (!href) return <div className="flex items-center gap-3">{content}</div>;
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid focus-visible:outline-accent-text"
    >
      {content}
    </Link>
  );
}

const SECTIONS = [
  { key: "osint", href: "/", label: "OSINT" },
  { key: "labos", href: "/labos", label: "LABOS" },
] as const;

export type Section = (typeof SECTIONS)[number]["key"];

/** The two parts of the site (T19), the same pill on every page. */
export function MainNav({ current }: { current: Section | null }) {
  return (
    <nav aria-label="Menu principal" className="flex items-center gap-1 rounded-full border border-line bg-black/72 p-1">
      {SECTIONS.map((section) => {
        const active = section.key === current;
        return (
          <Link
            key={section.key}
            href={section.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-9 items-center rounded-full px-5 text-[16px] font-semibold outline-none transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-solid focus-visible:outline-accent-text",
              active ? "bg-accent text-white" : "text-label hover:bg-surface-2 hover:text-text",
            )}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
