import type {
  Checks,
  Finding,
  PullRequest,
  RunTicket as Plan,
  State,
  StopReason,
  Worker,
} from "../wire";
import { forUser, withOthers } from "./questions";
import type { Status, Tone } from "./status";

/** Where a ticket is: what its worker last said, unless GitHub says it merged */
type Phase = StopReason | "working" | "queued";

/** A review run after the worker finished, the orchestrator's own */
export interface LateReview {
  by: string;
  running: boolean;
  verdict: string;
  open: number;
  tone: Tone;
}

export interface Ticket {
  id: string;
  title: string;
  /** 0 for a ticket the run did not plan */
  group: number;
  after: string;
  url: string;
  worker?: Worker;
  pr?: PullRequest;
  phase: Phase;
  status: Status;
  /** The step it is on, 0 before the first */
  step: number;
  steps: number;
  review?: LateReview;
  /** What stands between its open PR and the merge */
  merge?: Status;
}

const DEFAULT_STEPS = 12;

const PHASE_STATUS: Record<Phase, Status> = {
  question: { word: "waiting for you", tone: "you" },
  "waiting-slot": { word: "waiting for a free slot", tone: "wait" },
  "usage-limit": { word: "ran out of usage", tone: "bad" },
  "blocked-by-ticket": { word: "waiting for a ticket", tone: "wait" },
  "gate-failed": { word: "a check failed", tone: "bad" },
  review: { word: "waiting on the review bot", tone: "wait" },
  "held-draft": { word: "draft, held for its turn", tone: "wait", mark: "pencil" },
  done: { word: "finished", tone: "ok" },
  merged: { word: "merged", tone: "ok" },
  working: { word: "working", tone: "run" },
  queued: { word: "not started", tone: "wait" },
};

/** Whether a finding still waits for someone, as its reviewer last left it */
export function isUnsettled(finding: Finding): boolean {
  return finding.outcome === "open" || finding.outcome === "held";
}

function phaseOf(state: State, id: string): Phase {
  if (state.prs[id]?.state === "MERGED") {
    return "merged";
  }
  const worker = state.workers[id];
  return worker === undefined ? "queued" : (worker.stopped ?? "working");
}

function lateReviewTone(running: boolean, open: number, verdict: string): Tone {
  if (running) {
    return "run";
  }
  if (open > 0) {
    return "you";
  }
  return /BLOCK|FAIL/iu.test(verdict) ? "bad" : "ok";
}

// After the first finish: the worker may be resumed to fix what the review found, and finish again
function lateReview(state: State, id: string): LateReview | undefined {
  const doneAt = state.events[id]?.find((event) => event.kind === "done")?.at;
  if (doneAt === undefined) {
    return undefined;
  }
  const last = state.reviews.findLast((review) => review.ticket === id && review.at > doneAt);
  if (last === undefined) {
    return undefined;
  }
  const { by, verdict } = last;
  const open = state.findings.filter((f) => f.ticket === id && f.by === by && isUnsettled(f));
  const running = /^running/iu.test(verdict);
  return {
    running,
    verdict,
    by: by === "" ? "review" : by,
    open: open.length,
    tone: lateReviewTone(running, open.length, verdict),
  };
}

const BOT_STATUS: Record<Checks["rabbit"], Status> = {
  waiting: { word: "waiting on CodeRabbit", tone: "wait" },
  limited: { word: "waiting on CodeRabbit, rate limited", tone: "wait" },
  skipped: { word: "ready, CodeRabbit skipped it", tone: "ok" },
  none: { word: "ready, no review bot", tone: "ok" },
  reviewed: { word: "ready to merge", tone: "ok" },
};

/** A ticket with an open PR, and the ticket whose PR has to merge first */
interface OpenPr {
  state: State;
  ticket: Ticket;
  pr: PullRequest;
  ahead: Ticket | undefined;
}

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}

const CI_STATUS: Partial<Record<Checks["ci"], Status>> = {
  failing: { word: "CI is failing", tone: "bad" },
  running: { word: "CI is running", tone: "run" },
};

function blockedByReview(ticket: Ticket, threads: number): Status | undefined {
  if (ticket.review?.running === true) {
    return { word: "being reviewed", tone: "run" };
  }
  return threads > 0
    ? { word: `${count(threads, "review thread")} open`, tone: "you", mark: "alert" }
    : undefined;
}

/** What the PR's own checks say, or nothing when they are all fine */
function blockedByChecks({ state, ticket, pr }: OpenPr): Status | undefined {
  const { checks } = pr;
  if (checks === undefined) {
    return { word: "could not read its checks", tone: "wait" };
  }
  if (checks.conflict === true) {
    const target = state.run?.target ?? "";
    return { word: `conflicts with ${target === "" ? "its base" : target}`, tone: "bad" };
  }
  return CI_STATUS[checks.ci] ?? blockedByReview(ticket, checks.threads);
}

/** What comes before the PR's checks: the PR ahead of it, its draft state, its own worker */
function blockedBeforeChecks({ ticket, pr, ahead }: OpenPr): Status | undefined {
  if (ahead !== undefined && ahead.phase !== "merged") {
    const name = ahead.pr === undefined ? ahead.id : `#${ahead.pr.number}`;
    return { word: `merge ${name} first`, tone: "wait" };
  }
  if (pr.draft) {
    return { word: "still a draft", tone: "run", mark: "pencil" };
  }
  const isHandedOver = ["done", "review", "queued"].includes(ticket.phase);
  return isHandedOver ? undefined : { word: "worker is still on it", tone: "run" };
}

function mergeStatus(open: OpenPr): Status {
  const { state, ticket, pr } = open;
  const blocked = blockedBeforeChecks(open) ?? blockedByChecks(open);
  if (blocked !== undefined) {
    return blocked;
  }
  const left = state.findings.filter((f) => f.ticket === ticket.id && isUnsettled(f)).length;
  if (left > 0) {
    return { word: `${left} open, needs you`, tone: "you", mark: "alert" };
  }
  const bot = pr.checks?.rabbit ?? "waiting";
  // A clean fallback review stands in for a rate-limited bot
  const hasBackup = /fallback|orchestrator/iu.test(ticket.review?.by ?? "");
  return hasBackup && bot !== "reviewed" && bot !== "skipped"
    ? { word: "ready · backup-reviewed", tone: "ok" }
    : BOT_STATUS[bot];
}

/** Where a stopped worker's question is now: with the user, or with the role it was passed on to */
function phaseStatus(state: State, id: string, phase: Phase): Status {
  const isMine = ({ ticket }: { ticket: string }) => ticket === id;
  const passed = withOthers(state).find((question) => isMine(question))?.passed;
  if (phase !== "question" || !passed || forUser(state).some((question) => isMine(question))) {
    return PHASE_STATUS[phase];
  }
  return { word: `waiting for the ${passed.to}`, tone: "wait" };
}

function fromPlan(state: State, plan: Plan): Ticket {
  const phase = phaseOf(state, plan.ticket);
  const worker = state.workers[plan.ticket];
  const [step = 0, steps = 0] = (worker?.step ?? "").split("/").map(Number);
  return {
    worker,
    phase,
    id: plan.ticket,
    title: plan.title,
    group: plan.group,
    after: plan.after,
    url: plan.url,
    pr: state.prs[plan.ticket],
    status: phaseStatus(state, plan.ticket, phase),
    step: step || 0,
    steps: steps || DEFAULT_STEPS,
    review: phase === "done" ? lateReview(state, plan.ticket) : undefined,
  };
}

/** The run's plan, then the tickets a worker reported without one */
function plans(state: State): Plan[] {
  const planned = state.run?.tickets ?? [];
  const names = new Set(planned.map((plan) => plan.ticket));
  const unplanned = Object.keys(state.workers)
    .filter((id) => !names.has(id))
    .map((ticket) => ({ ticket, title: "", group: 0, after: "", url: "" }));
  return [...planned, ...unplanned];
}

/** Every planned ticket in the run's order, then the ones a worker reported without a plan */
export function tickets(state: State): Ticket[] {
  const all = plans(state).map((plan) => fromPlan(state, plan));
  const byId = new Map(all.map((ticket) => [ticket.id, ticket]));
  for (const ticket of all) {
    if (ticket.pr?.state === "OPEN") {
      ticket.merge = mergeStatus({ state, ticket, pr: ticket.pr, ahead: byId.get(ticket.after) });
      // A finished ticket reads its PR's merge state, so the Workers list and Merge order never disagree
      if (ticket.phase === "done" || ticket.phase === "review") {
        ticket.status = ticket.merge;
      }
    }
  }
  return all;
}

/** Which kind of place a ticket has in the merge order */
export interface MergeOrder {
  merged: Ticket[];
  next: Ticket[];
  withoutPr: Ticket[];
}

const MAX_CHAIN = 20;

/** Merged PRs as they landed, then the open ones so that no PR comes before the one it waits for */
export function mergeOrder(all: Ticket[]): MergeOrder {
  const byId = new Map(all.map((ticket) => [ticket.id, ticket]));
  const depth = (ticket: Ticket): number => {
    let ahead = byId.get(ticket.after);
    let steps = 0;
    // Two tickets that name each other would never end
    while (ahead !== undefined && steps < MAX_CHAIN) {
      ahead = byId.get(ahead.after);
      steps += 1;
    }
    return steps;
  };
  const isOpen = (ticket: Ticket) => ticket.phase !== "merged" && ticket.pr?.state === "OPEN";
  return {
    merged: all
      .filter((ticket) => ticket.phase === "merged")
      .toSorted((a, b) => (a.pr?.mergedAt ?? "").localeCompare(b.pr?.mergedAt ?? "")),
    next: all
      .filter((ticket) => isOpen(ticket))
      .toSorted((a, b) => depth(a) - depth(b) || a.group - b.group || a.id.localeCompare(b.id)),
    withoutPr: all.filter((ticket) => ticket.phase !== "merged" && !isOpen(ticket)),
  };
}
