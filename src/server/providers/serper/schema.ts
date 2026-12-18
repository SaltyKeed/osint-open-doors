import { z } from "zod";

// First whitelist: position, sitelinks, dates and the other blocks (knowledge graph, people also ask) are not
// declared. The extract (snippet) is read only to check that the page really cites the name.
export const serperResponseSchema = z.object({
  organic: z
    .array(
      z.object({
        title: z.string(),
        link: z.string(),
        snippet: z.string().nullish(),
      }),
    )
    .default([]),
});

/**
 * Some results carry a google.com/goto link instead of the page address: it cannot be read (Google answers
 * HTTP 400), its site cannot be checked and it would show a Google address to the visitor (T35).
 */
export const isGoogleRedirect = (link: string) => /^https:\/\/www\.google\.[a-z.]+\/goto\?/.test(link);

export type SerperResponse = z.infer<typeof serperResponseSchema>;
