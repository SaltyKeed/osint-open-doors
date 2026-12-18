import "server-only";
import type { Source } from "@/server/domain/source";
import { loadEnv } from "@/server/env";
import { github } from "./github";
import { gravatar } from "./gravatar";
import { hudsonRock } from "./hudsonrock";
import { leakCheck } from "./leakcheck";
import { maigret } from "./maigret";
import { profilePage } from "./profile-page";
import { searchCh } from "./searchch";
import { serper } from "./serper";
import { tavily } from "./tavily";
import { whatsMyName } from "./whatsmyname";
import { xposedOrNot } from "./xposedornot";

const env = loadEnv();

// A source that needs an API key is added here only when its key is set: without a key it is skipped (T3).
// GitHub works without its token, with a smaller quota. The answers are handled in this order (investigation.ts):
// the slowest source, Maigret, stays last so that it holds back no other.
export const SOURCES: readonly Source[] = [
  xposedOrNot,
  // Waits for the agreement of the teacher (#62): to take it away, remove this line (T29).
  leakCheck,
  gravatar,
  hudsonRock,
  github(env.GITHUB_TOKEN),
  whatsMyName,
  profilePage,
  // With a Serper key, Serper runs the dorks of the name and of the pseudo, Tavily the value dorks (T33).
  ...(env.TAVILY_API_KEY ? [tavily(env.TAVILY_API_KEY, env.SERPER_API_KEY ? ["value"] : undefined)] : []),
  ...(env.SERPER_API_KEY ? [serper(env.SERPER_API_KEY)] : []),
  ...(env.SEARCH_CH_API_KEY ? [searchCh(env.SEARCH_CH_API_KEY)] : []),
  ...(env.MAIGRET_URL ? [maigret(env.MAIGRET_URL)] : []),
];
