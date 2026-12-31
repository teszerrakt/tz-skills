// The state as the server sends it. server/src/state.rs is where these shapes are decided.

export interface RunTicket {
  ticket: string;
  title: string;
  group: number;
  /** The ticket whose PR has to merge first, or empty */
  after: string;
  url: string;
}

export interface Run {
  id: string;
  title: string;
  summary: string;
  repo: string;
  /** Unattended: the orchestrator decides what can be undone */
  afk: boolean;
  target: string;
  /** The machine and the user, split by a middle dot */
  where: string;
  startedAt: string;
  tickets: RunTicket[];
}

/** One thing a card shows. At most one field is set */
export interface Exhibit {
  /** Its address on the server */
  image?: string;
  quote?: string;
  code?: string;
  diff?: string;
  json?: unknown;
  /** Rows, the first one the header */
  table?: string[][];
  html?: string;
}

/** One of the things a question turns on, such as a frame or a line of the ticket */
export interface Source extends Exhibit {
  title: string;
  /** Its link, or where it is in the code */
  from: string;
  note?: string;
  wide?: boolean;
}

interface QuestionOption extends Exhibit {
  label: string;
  detail: string;
  /** Its row in a tradeoff table, by column */
  facts?: Record<string, string>;
}

export interface Question {
  id: string;
  ticket: string;
  question: string;
  /** What it closes, and why it is open */
  why: string;
  /** Whether the sources say different things */
  disagree: boolean;
  sources: Source[];
  context: Exhibit[];
  options: QuestionOption[];
  /** The role that owns the answer when it is not the user, or empty */
  owner: string;
  /** Who the user passed it on to. It stays open */
  passed: { to: string; at: string } | null;
  /** Index into options, one past the last for asking the owner, or -1 for none */
  recommended: number;
  because: string;
  example: string;
  askedAt: string;
  answer: { choice: string; note: string } | null;
}

export type StopReason =
  | "question"
  | "waiting-slot"
  | "usage-limit"
  | "blocked-by-ticket"
  | "gate-failed"
  | "review"
  | "held-draft"
  | "done"
  | "merged";

/** The session shipping one ticket */
export interface Worker {
  ticket: string;
  /** Such as "9/12" */
  step?: string;
  doing?: string;
  stopped?: StopReason;
  pr?: string;
  model?: string;
  startedAt?: string;
  at?: string;
}

/** An answered question */
export interface Decision {
  id: string;
  ticket: string;
  question: string;
  options: string[];
  choice: string;
  note: string;
  at: string;
  history: { choice: string }[];
  by: "orchestrator" | "you";
  /** The number of a decision the orchestrator made, such as "D3" */
  dn?: string;
  revisedAt?: string;
  delivery?: "sent" | "read" | "follow-up";
  readAt?: string;
}

export interface FollowUp {
  id: string;
  sentence: string;
}

export interface TicketEvent {
  at: string;
  kind: string;
  text: string;
  detail: string;
}

export type Severity = "blocker" | "major" | "minor" | "note";
export type Outcome = "open" | "fixed" | "refused" | "withdrawn" | "held" | "accepted";

export interface Finding {
  ticket: string;
  run: string;
  id: string;
  by: string;
  severity: Severity;
  claim: string;
  anchor: string;
  outcome: Outcome;
  at: string;
  history: { outcome: Outcome }[];
  /** When the user sent it back to be fixed */
  fixAsked?: string;
}

/** One whole review's result, such as BLOCK */
interface Review {
  ticket: string;
  by: string;
  verdict: string;
  at: string;
}

/** A PR review thread, in a finding's shape */
export interface ReviewItem {
  id: string;
  by: string;
  author: string;
  url: string;
  severity: Severity;
  claim: string;
  anchor: string;
  outcome: "fixed" | "open";
}

type CiState = "none" | "failing" | "running" | "green";
type BotState = "reviewed" | "limited" | "skipped" | "waiting" | "none";

export interface Checks {
  ci: CiState;
  failing: string[];
  rabbit: BotState;
  threads: number;
  items: ReviewItem[];
  conflict: boolean | null;
}

export interface PullRequest {
  number: number;
  title: string;
  url: string;
  state: "OPEN" | "MERGED" | "CLOSED";
  draft: boolean;
  mergedAt: string;
  checks?: Checks;
}

export interface Session {
  id: string;
  sessionId: string;
  status: string;
  cwd: string;
  profile: string;
}

/** Light, dark, or whichever the device is in */
export type Theme = "system" | "light" | "dark";

export interface State {
  run: Run | null;
  questions: Question[];
  workers: Partial<Record<string, Worker>>;
  decisions: Decision[];
  followUps: FollowUp[];
  events: Partial<Record<string, TicketEvent[]>>;
  prs: Partial<Record<string, PullRequest>>;
  findings: Finding[];
  reviews: Review[];
  sessions: Partial<Record<string, Session>>;
  toasts: boolean;
  theme: Theme;
  profiles: string[];
}

/** An archived run leaves out the parts it has nothing in */
export const EMPTY_STATE: State = {
  run: null,
  questions: [],
  workers: {},
  decisions: [],
  followUps: [],
  events: {},
  prs: {},
  findings: [],
  reviews: [],
  sessions: {},
  toasts: true,
  theme: "system",
  profiles: [],
};

export interface RunListing {
  id: string;
  title: string;
  startedAt: string;
  live: boolean;
}

/** The ticket name the orchestrator asks under */
export const ORCHESTRATOR_TICKET = "RUN";
/** Where `sessions` holds the orchestrator's own session */
export const ORCHESTRATOR_SESSION = "orchestrator";
