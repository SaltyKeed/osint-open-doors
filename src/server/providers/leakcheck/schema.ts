import { z } from "zod";

// First whitelist: z.object drops every key that is not declared here. `found` (a count of records) and
// `fields` (categories over all the breaches, not breach by breach) are dropped on purpose (T29).
const sourceSchema = z.object({ name: z.string().min(1), date: z.string() });

export const leakCheckResponseSchema = z.union([
  z.object({ success: z.literal(true), sources: z.array(sourceSchema) }),
  z.object({ success: z.literal(false), error: z.string() }),
]);

export type LeakCheckResponse = z.infer<typeof leakCheckResponseSchema>;
