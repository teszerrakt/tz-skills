import { EMPTY_STATE } from "../wire";
import type { Checks, Finding, PullRequest, Question, RunTicket, State } from "../wire";

const CHECKS: Checks = {
  ci: "green",
  failing: [],
  rabbit: "reviewed",
  threads: 0,
  items: [],
  conflict: false,
};

export function planned(ticket: string, after = "", group = 1): RunTicket {
  return { ticket, after, group, title: ticket, url: "" };
}

/** An open PR that could merge now, except for what `checks` says */
export function openPr(checks: Partial<Checks> = {}): PullRequest {
  return {
    number: 7,
    title: "",
    url: "",
    state: "OPEN",
    draft: false,
    mergedAt: "",
    checks: { ...CHECKS, ...checks },
  };
}

export function finding(over: Partial<Finding>): Finding {
  return {
    ticket: "A",
    run: "R",
    id: "F1",
    by: "spec review",
    severity: "major",
    claim: "",
    anchor: "",
    outcome: "open",
    at: "2027-01-01T10:00:00Z",
    history: [],
    ...over,
  };
}

/** An open question of ticket A */
export function question(over: Partial<Question>): Question {
  return {
    id: "1",
    ticket: "A",
    question: "Go?",
    why: "",
    disagree: false,
    sources: [],
    context: [],
    options: [],
    owner: "",
    passed: null,
    recommended: -1,
    because: "",
    example: "",
    askedAt: "2027-01-01T10:00:00Z",
    answer: null,
    ...over,
  };
}

/** A run that plans these tickets */
export function stateOf(tickets: RunTicket[], rest: Partial<State> = {}): State {
  const run = {
    tickets,
    id: "R",
    title: "",
    summary: "",
    repo: "",
    afk: false,
    target: "main",
    where: "",
    startedAt: "",
  };
  return { ...EMPTY_STATE, run, ...rest };
}
