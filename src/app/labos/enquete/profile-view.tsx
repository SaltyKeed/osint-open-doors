"use client";

import Image from "next/image";
import { Grid3x3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { HIGHLIGHTS, POSTS, PROFILE } from "./profile";

// Written by hand and not with toLocaleString: the server and the browser can format it differently, and React
// then rebuilds the page (hydration mismatch). A no-break space between thousands: "1 248".
const count = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

const focusRing =
  "outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-text";

/** The outline of a post or a highlight that gives the answer of the question away. */
const clueRing = "ring-4 ring-accent ring-offset-2 ring-offset-black";

function ClueBadge() {
  return (
    <span className="absolute top-1.5 left-1.5 rounded-md bg-accent px-2 py-0.5 text-[13px] font-bold text-white shadow">
      Indice
    </span>
  );
}

/** Wordmark of Clix, the invented network: not the name nor the logo of a real one. */
function ClixBar() {
  return (
    <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
      <span className="bg-[linear-gradient(90deg,#ff7a59,#ff3d8b,#8a5cff)] bg-clip-text font-display text-[26px] font-bold tracking-[-0.02em] text-transparent">
        Clix
      </span>
      <span className="text-[17px] font-semibold">{PROFILE.handle}</span>
    </div>
  );
}

interface Props {
  posts: ReadonlySet<string>;
  highlights: ReadonlySet<string>;
  onOpenPost: (id: string) => void;
  onOpenHighlight: (id: string) => void;
}

/** The account of Léo as a network shows it: header, bio, highlights and the grid of posts. */
export function ProfileView({ posts, highlights, onOpenPost, onOpenHighlight }: Props) {
  return (
    <section aria-label={`Profil Clix de ${PROFILE.handle}`} className="overflow-hidden rounded-[28px] border border-white/10 bg-black">
      <ClixBar />
      <div className="flex flex-col gap-4 px-5 pt-5">
        <div className="flex items-center gap-6">
          <div className="shrink-0 rounded-full bg-[linear-gradient(45deg,#ffb347,#ff3d8b,#8a5cff)] p-[3px]">
            <Image
              src={PROFILE.avatar}
              alt={`Photo de profil de ${PROFILE.name}`}
              width={88}
              height={88}
              unoptimized
              className="size-[88px] rounded-full border-[3px] border-black object-cover"
            />
          </div>
          <dl className="grid flex-1 grid-cols-3 text-center">
            {[
              ["publications", POSTS.length],
              ["abonnés", PROFILE.followers],
              ["abonnements", PROFILE.following],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-[14px] text-text-2">{label}</dt>
                <dd className="text-[20px] font-bold">{count(Number(value))}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="text-[16px] leading-snug">
          <p className="font-semibold">{PROFILE.name}</p>
          {PROFILE.bio.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>

        <ul aria-label="Stories à la une" className="flex justify-between gap-1 overflow-x-auto pt-1 pb-2">
          {HIGHLIGHTS.map((highlight) => {
            const clue = highlights.has(highlight.id);
            return (
              <li key={highlight.id}>
                <button
                  type="button"
                  onClick={() => onOpenHighlight(highlight.id)}
                  aria-label={`Story à la une « ${highlight.title} »${clue ? ", indice" : ""}`}
                  className={cn("flex w-[80px] flex-col items-center gap-1.5 rounded-xl p-1", focusRing)}
                >
                  <span
                    className={cn(
                      "grid size-[66px] place-items-center rounded-full border-2 border-white/25 bg-[#121212] text-[28px]",
                      clue && clueRing,
                    )}
                  >
                    {highlight.emoji}
                  </span>
                  <span className="text-[13px]">{highlight.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex justify-center border-t border-white/10 py-2.5 text-text-2">
        <Grid3x3 aria-hidden="true" className="size-6" />
      </div>
      <ul aria-label="Publications" className="grid grid-cols-3 gap-1">
        {POSTS.map((post) => {
          const clue = posts.has(post.id);
          return (
            <li key={post.id} className="relative aspect-square">
              <button
                type="button"
                onClick={() => onOpenPost(post.id)}
                aria-label={`Publication du ${post.date}${clue ? ", indice" : ""} : ${post.alt}`}
                className={cn("absolute inset-0", focusRing, clue && "z-10 ring-4 ring-accent ring-inset")}
              >
                <Image src={post.image} alt="" fill sizes="200px" unoptimized className="object-cover" />
                {clue && <ClueBadge />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
