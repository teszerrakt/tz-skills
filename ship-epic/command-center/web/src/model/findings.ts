import type { Finding, Outcome, ReviewItem, Severity, State } from "../wire";
import { isUnsettled } from "./tickets";

/** A finding as the page shows it: also "working" while its worker is active, and "sentback" once the user asked for a fix */
type ShownOutcome = Outcome | "working" | "sentback";

export interface ShownFinding {
  id: string;
  /** The judge that found it */
  by: string;
  /** Who to name: a review thread names its author */
  finder: string;
  url: string;
  severity: Severity;
  claim: string;
  anchor: string;
  outcome: ShownOutcome;
  /** The outcomes it had before, oldest first */
  past: Outcome[];
  at: string;
}

export interface JudgeGroup {
  by: string;
  /** Its latest whole-review result, or empty */
  verdict: string;
  open: number;
  /** Open ones first, then by severity */
  findings: ShownFinding[];
}

const RANK: Record<Severity, number> = { blocker: 0, major: 1, minor: 2, note: 3 };
const UNNAMED_JUDGE = "review";
// Review threads carry no time, and come after every judge that does
const NO_TIME = "9999";

const orUnnamed = (by: string): string => (by === "" ? UNNAMED_JUDGE : by);

function fromFinding(finding: Finding, isActive: boolean): ShownFinding {
  const { id, by, severity, claim, anchor, at, outcome, fixAsked } = finding;
  const isFixAsked = fixAsked !== undefined && isUnsettled(finding);
  let shown: ShownOutcome = isFixAsked ? "sentback" : outcome;
  if (isActive && (outcome === "open" || isFixAsked)) {
    shown = "working";
  }
  const past = finding.history.map((before) => before.outcome);
  return {
    id,
    severity,
    claim,
    anchor,
    past,
    at,
    by: orUnnamed(by),
    finder: by,
    url: "",
    outcome: shown,
  };
}

function fromThread(thread: ReviewItem, isActive: boolean): ShownFinding {
  const { id, by, author, url, severity, claim, anchor, outcome } = thread;
  return {
    id,
    by,
    url,
    severity,
    claim,
    anchor,
    finder: author === "" ? by : author,
    outcome: isActive && outcome === "open" ? "working" : outcome,
    past: [],
    at: NO_TIME,
  };
}

/** The judges' findings on a ticket, then its PR's review threads */
function findingsOn(state: State, ticket: string): ShownFinding[] {
  const worker = state.workers[ticket];
  const isActive = worker !== undefined && worker.stopped === undefined;
  return [
    ...state.findings.filter((f) => f.ticket === ticket).map((f) => fromFinding(f, isActive)),
    ...(state.prs[ticket]?.checks?.items ?? []).map((thread) => fromThread(thread, isActive)),
  ];
}

function isOpen(finding: ShownFinding): boolean {
  return ["open", "held", "working", "sentback"].includes(finding.outcome);
}

export function openCount(state: State, ticket: string): number {
  return findingsOn(state, ticket).filter((finding) => isOpen(finding)).length;
}

/** Whether a judge or a review thread has said something about a ticket */
export function isReviewed(state: State, ticket: string): boolean {
  return (
    findingsOn(state, ticket).length > 0 || state.reviews.some((item) => item.ticket === ticket)
  );
}

/** One group per judge, in the order they first spoke */
export function judgeGroups(state: State, ticket: string): JudgeGroup[] {
  const found = findingsOn(state, ticket);
  const reviews = state.reviews
    .filter((review) => review.ticket === ticket)
    .map(({ by, verdict, at }) => ({ verdict, at, by: orUnnamed(by) }));
  const spoke = [...reviews, ...found].toSorted((a, b) => a.at.localeCompare(b.at));

  return [...new Set(spoke.map((item) => item.by))].map((by) => {
    const findings = found
      .filter((finding) => finding.by === by)
      .toSorted(
        (a, b) => Number(isOpen(b)) - Number(isOpen(a)) || RANK[a.severity] - RANK[b.severity],
      );
    return {
      by,
      findings,
      verdict: reviews.findLast((review) => review.by === by)?.verdict ?? "",
      open: findings.filter((finding) => isOpen(finding)).length,
    };
  });
}

/** Open or held findings on a ticket whose worker has stopped: nobody works them unless the user rules */
export function toRule(state: State): Finding[] {
  return state.findings
    .filter((f) => isUnsettled(f) && f.fixAsked === undefined)
    .filter((f) => state.workers[f.ticket]?.stopped === "done")
    .filter((f) => state.prs[f.ticket]?.state !== "MERGED")
    .toSorted((a, b) => RANK[a.severity] - RANK[b.severity]);
}

/** Every ticket a reviewer has said something about, in the order they first did */
export function reviewedTickets(state: State): string[] {
  return [...new Set([...state.findings, ...state.reviews].map((item) => item.ticket))];
}
