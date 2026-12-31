import { createMemo, createRoot, createSignal } from "solid-js";
import { STACKED } from "../breakpoint";
import { forUser } from "../model/questions";
import { tickets as ticketsOf } from "../model/tickets";
import type { State } from "../wire";
import { live, readRun } from "./live";

export const TABS = ["inbox", "decisions", "findings", "merge"] as const;
/** The run has a tab of its own on a phone only. A wide window always shows it */
export type Tab = (typeof TABS)[number] | "run";

interface PastRun {
  id: string;
  state: State;
}

const MS_PER_MINUTE = 60_000;

const [past, setPast] = createRoot(() => createSignal<PastRun | null>(null));
const [chosenTab, setTab] = createRoot(() => createSignal<Tab>("inbox"));
const [isStacked, setStacked] = createRoot(() => createSignal(matchMedia(STACKED).matches));
const [openTicket, setOpenTicket] = createRoot(() => createSignal(""));
const [target, setTarget] = createRoot(() => createSignal(""));
/** Null until the user or the address picks one */
const [chosenQuestion, setQuestion] = createRoot(() => createSignal<string | null>(null));
const [changing, setChanging] = createRoot(() => createSignal(""));
const [answered, setAnswered] = createRoot(() => createSignal(""));
/** The question last answered or passed on. It stays on screen until the server says so */
const [handled, setHandled] = createRoot(() => createSignal(""));
/** Set once the user opened a question or answered the one before it, never by the server */
const [willFocus, setWillFocus] = createRoot(() => createSignal(false));
const [now, setNow] = createRoot(() => createSignal(Date.now()));

export {
  /** The past run on screen, or null while the live one is */
  past,
  /** The ticket whose story is open, or empty */
  openTicket,
  /** The id the address points at: a toast opens the page at its question */
  target,
  /** The decision whose form is open, or empty */
  changing,
  /** The question just answered here, until the user looks at something else */
  answered,
  isStacked,
  /** The time to count ages from. It moves once a minute */
  now,
};

/** The state on screen */
export const shown = createRoot(() => createMemo(() => past()?.state ?? live()));
/** The tickets on screen */
export const tickets = createRoot(() =>
  createMemo(() => {
    const state = shown();
    return state === undefined ? [] : ticketsOf(state);
  }),
);

export function tab(): Tab {
  return chosenTab() === "run" && !isStacked() ? "inbox" : chosenTab();
}

/** Whether the run fills the whole page, on a phone */
export function isRunOnly(): boolean {
  return tab() === "run" && openTicket() === "";
}

/** The one question drawn in full: the picked one, else the one that waited longest */
export function openQuestion(): string {
  const state = shown();
  const open = state?.questions.filter((question) => question.answer === null) ?? [];
  const chosen = open.find((question) => question.id === chosenQuestion());
  return chosen?.id ?? (state === undefined ? undefined : forUser(state)[0]?.id) ?? "";
}

/** How many questions wait for the user */
export function waiting(): number {
  const state = shown();
  return state === undefined ? 0 : forUser(state).length;
}

export function showTab(next: Tab): void {
  setTab(next);
  setWillFocus(false);
  setOpenTicket("");
  setChanging("");
  setAnswered("");
}

export function showQuestion(id: string): void {
  showTab("inbox");
  setQuestion(id);
  setTarget(id);
  setWillFocus(true);
}

/** Opens the question that waited longest, now that this one is off the user's hands */
export function showNext(done: string): void {
  const state = shown();
  setQuestion(null);
  setTarget("");
  setHandled(done);
  setWillFocus(state !== undefined && forUser(state).some((question) => question.id !== done));
}

/** Whether the keyboard should follow to a question that has just opened */
export function takesFocus(id: string): boolean {
  return willFocus() && handled() !== id;
}

export function gaveFocus(): void {
  setWillFocus(false);
}

/** Says the answer was sent, and opens the next question */
export function showAnswered(id: string): void {
  showNext(id);
  setAnswered(id);
}

/** Opens the form that changes a decision, or closes it when the id is empty */
export function showChange(id: string): void {
  showTab("decisions");
  setChanging(id);
}

export function showTicket(id: string): void {
  setOpenTicket(id);
}

export async function showPastRun(id: string): Promise<void> {
  const state = await readRun(id);
  if (state !== undefined) {
    setPast({ id, state });
    showTab("decisions");
  }
}

export function showLiveRun(): void {
  setPast(null);
  showTab("inbox");
}

const TICKET_HASH = "t-";

/** Opens what the address names: a ticket's story, or a question wherever it is now */
export function followAddress(): void {
  const hash = decodeURIComponent(location.hash.slice(1));
  setTarget(hash);
  if (hash === "") {
    return;
  }
  if (hash.startsWith(TICKET_HASH)) {
    showTicket(hash.slice(TICKET_HASH.length));
  } else {
    const isAnswered = live()?.decisions.some((decision) => decision.id === hash) === true;
    showTab(isAnswered ? "decisions" : "inbox");
    setQuestion(hash);
  }
}

/** Notices when the window becomes narrow or wide. Returns the way to stop */
export function followWidth(): () => void {
  const width = matchMedia(STACKED);
  const update = () => {
    setStacked(width.matches);
  };
  width.addEventListener("change", update);
  return () => {
    width.removeEventListener("change", update);
  };
}

/** Keeps the ages on screen right. Returns the way to stop */
export function keepTime(): () => void {
  const timer = setInterval(() => {
    setNow(Date.now());
  }, MS_PER_MINUTE);
  return () => {
    clearInterval(timer);
  };
}
