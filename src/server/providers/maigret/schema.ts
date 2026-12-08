import { z } from "zod";

// Only the whitelisted fields of the Maigret service (maigret/rules.py); anything else is dropped by zod.
const details = {
  name: z.string().optional(),
  photo: z.string().optional(),
  location: z.string().optional(),
};

// No bio for an account found by pseudo: it may be a stranger's (as WhatsMyName, T7, T10).
export const searchSchema = z.object({ accounts: z.array(z.object({ site: z.string(), url: z.string(), ...details })) });
export const profileSchema = z.object({ ...details, bio: z.string().optional() });

export type MaigretProfile = z.infer<typeof profileSchema>;
