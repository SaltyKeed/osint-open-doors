"use client";

import Image from "next/image";
import { Heart } from "lucide-react";
import { ClueNote, Modal } from "./modal";
import { PROFILE, type Post } from "./profile";

interface Props {
  post: Post | undefined;
  /** The detail that gives the answer away, when the post is a clue of the question just answered. */
  clue: string | undefined;
  onClose: () => void;
}

/** A post opened in full: the image, then the caption, the comments, the likes and the date. */
export function PostDialog({ post, clue, onClose }: Props) {
  return (
    <Modal open={post !== undefined} onClose={onClose} labelledBy="post-title" className="w-[min(94vw,1100px)]">
      {post && (
        <article className="grid overflow-hidden rounded-2xl border border-white/10 bg-black md:grid-cols-[minmax(0,1fr)_380px]">
          <div className="relative aspect-square bg-[#0a0a0a]">
            <Image src={post.image} alt={post.alt} fill sizes="720px" unoptimized className="object-contain" />
          </div>
          <div className="flex max-h-[min(80vh,720px)] flex-col gap-4 overflow-y-auto p-5">
            <h2 id="post-title" className="flex items-center gap-3 text-[17px] font-semibold">
              <Image src={PROFILE.avatar} alt="" width={36} height={36} unoptimized className="size-9 rounded-full object-cover" />
              {PROFILE.handle}
            </h2>
            {clue && <ClueNote detail={clue} />}
            <p className="text-[17px] leading-snug">
              <span className="mr-2 font-semibold">{PROFILE.handle}</span>
              {post.caption}
            </p>
            <ul aria-label="Commentaires" className="flex flex-col gap-2.5">
              {post.comments.map((comment, i) => (
                <li key={i} className="text-[16px] leading-snug">
                  <span className="mr-2 font-semibold">{comment.author}</span>
                  {comment.text}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-col gap-1 border-t border-white/10 pt-3">
              <p className="flex items-center gap-2 text-[16px] font-semibold">
                <Heart aria-hidden="true" className="size-5" />
                {post.likes} mentions J&apos;aime
              </p>
              <p className="text-[14px] text-muted">{post.date}</p>
            </div>
          </div>
        </article>
      )}
    </Modal>
  );
}
