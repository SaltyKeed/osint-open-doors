import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Joins class names; when two Tailwind classes clash (px-4 and px-6), the last one wins.
 * Used by the shadcn/ui components so a caller can override their default classes.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
