import type { Finding } from "@/server/domain/finding";
import type { Identifier, IdentifierType } from "@/server/domain/identifier";
import type { InvestigationEvent } from "@/server/investigation";

// Type imports only from src/server/: this file runs in the browser (T12).

/** "same": the records of this source are shown on another line (a shared finding, or a dork sent with another input). */
export type SourceStatus = "found" | "to_confirm" | "same" | "nothing" | "uncertain" | "error" | "quota";

/** What one source said about one searched identifier. */
export interface TrailSource {
  source: string;
  status: SourceStatus;
  /** Confirmed and probable findings whose shortest path ends at this search. */
  findings: Finding[];
  /** Number of cards to confirm from this source (status "to_confirm"). */
  cards: number;
}

export interface TrailSearch {
  identifier: Identifier;
  /** Source that found this identifier; absent for the root. */
  foundBy?: string;
  sources: TrailSource[];
}

/** Everything that started from one identifier: an input, or an account confirmed in the second round. */
export interface TrailBranch {
  root: Identifier;
  searches: TrailSearch[];
}

const ROOT_ORDER: readonly IdentifierType[] = ["EMAIL", "TEL", "PSEUDO", "NOM", "PROFIL"];

interface Line {
  records?: number;
  failed?: "error" | "quota";
  findings: Finding[];
  cards: Set<string>;
  /** The source found a new identifier from this search. */
  lead: boolean;
  /** What this source returned is shown on another line. */
  shared: boolean;
}

interface Search {
  identifier: Identifier;
  foundBy?: string;
  lines: Map<string, Line>;
}

const keyOf = (identifier: Identifier) => `${identifier.type}:${identifier.value}`;

function statusOf(line: Line): SourceStatus {
  if (line.findings.length > 0) return "found";
  if (line.cards.size > 0) return "to_confirm";
  // A success beats a failure: the second round can repeat a search that failed in the first.
  if (line.records === undefined && line.failed) return line.failed;
  if (line.records === 0) return "nothing";
  if (line.lead) return "found";
  if (line.shared) return "same";
  return "uncertain";
}

/**
 * Groups the events of every round by first identifier of the path, then by searched identifier, then by
 * source (spec, lot 3). `findings` are those of searchView, already merged: each one is placed once, under its
 * shortest path.
 */
export function buildTrail(events: readonly InvestigationEvent[], findings: readonly Finding[]): TrailBranch[] {
  // The root of a found identifier is the first step of its path; an identifier no lead names is a root itself.
  const leads = new Map<string, Extract<InvestigationEvent, { type: "lead" }>>();
  for (const event of events) {
    if (event.type === "lead" && !leads.has(keyOf(event.identifier))) leads.set(keyOf(event.identifier), event);
  }

  const searches = new Map<string, Search>();
  const branches = new Map<string, { root: Identifier; searches: string[] }>();

  function search(identifier: Identifier): Search {
    const key = keyOf(identifier);
    const existing = searches.get(key);
    if (existing) return existing;
    const lead = leads.get(key);
    const root = lead?.path[0] ?? identifier;
    let branch = branches.get(keyOf(root));
    if (!branch) {
      branch = { root, searches: [] };
      branches.set(keyOf(root), branch);
      // The root comes first in its branch, even when a found identifier arrives before it.
      if (keyOf(root) !== key) search(root);
    }
    const created: Search = { identifier, lines: new Map(), ...(lead && { foundBy: lead.source }) };
    searches.set(key, created);
    branch.searches.push(key);
    return created;
  }

  function line(where: Search, source: string): Line {
    const existing = where.lines.get(source);
    if (existing) return existing;
    const created: Line = { findings: [], cards: new Set(), lead: false, shared: false };
    where.lines.set(source, created);
    return created;
  }

  for (const event of events) {
    if (event.type === "source-done") {
      const current = line(search(event.identifier), event.source);
      current.records = Math.max(current.records ?? 0, event.records);
    } else if (event.type === "source-failed") {
      line(search(event.identifier), event.source).failed = event.reason;
    } else if (event.type === "lead") {
      const from = event.path.at(-1);
      if (from) line(search(from), event.source).lead = true;
      search(event.identifier);
    }
  }

  const shownAtRoots = new Set<string>();
  for (const finding of findings) {
    const shown = finding.confidence === "confirmed" || finding.confidence === "probable";
    const searched = finding.path.at(-1);
    if ((!shown && finding.confidence !== "to_confirm") || !searched) continue;
    const where = search(searched);
    const source = finding.sources.find((s) => where.lines.has(s)) ?? finding.sources[0];
    if (source === undefined) continue;
    const target = line(where, source);
    if (shown) target.findings.push(finding);
    else if (finding.card) target.cards.add(finding.card);
    if (!shown) continue;
    // The other sources of a merged finding returned it too: their line is not "uncertain".
    for (const other of finding.sources) {
      const otherLine = where.lines.get(other);
      if (otherLine && otherLine !== target) otherLine.shared = true;
    }
    if (where.foundBy === undefined) shownAtRoots.add(source);
  }

  // A dork step is reported on one input (the name) but its pages carry the path of the value they cite
  // (the pseudo): the source's line on the other inputs is "same", not "uncertain".
  for (const where of searches.values()) {
    if (where.foundBy !== undefined) continue;
    for (const [source, l] of where.lines) if (shownAtRoots.has(source)) l.shared = true;
  }

  const rank = (type: IdentifierType) => {
    const index = ROOT_ORDER.indexOf(type);
    return index === -1 ? ROOT_ORDER.length : index;
  };
  return [...branches.values()]
    .sort((a, b) => rank(a.root.type) - rank(b.root.type))
    .map((branch) => ({
      root: branch.root,
      searches: branch.searches.map((key) => {
        const { identifier, foundBy, lines } = searches.get(key)!;
        return {
          identifier,
          ...(foundBy !== undefined && { foundBy }),
          sources: [...lines].map(([source, l]) => ({ source, status: statusOf(l), findings: l.findings, cards: l.cards.size })),
        };
      }),
    }));
}
