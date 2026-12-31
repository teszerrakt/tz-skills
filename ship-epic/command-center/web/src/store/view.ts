import { createMemo, createRoot, createSignal } from "solid-js";
import { forUser } from "../model/questions";
import { tickets as ticketsOf } from "../model/tickets";
import type { State } from "../wire";
import { live, readRun } from "./live";

export const TABS = ["inbox", "decisions", "findings", "merge"] as const;
export type Tab = (typeof TABS)[number];

interface PastRun {
  id: string;
  state: State;
}

const MS_PER_MINUTE = 60_000;

const [past, setPast] = createRoot(() => createSignal<PastRun | null>(null));
const [tab, setTab] = createRoot(() => createSignal<Tab>("inbox"));
const [openTicket, setOpenTicket] = createRoot(() => createSignal(""));
const [target, setTarget] = createRoot(() => createSignal(""));
const [now, setNow] = createRoot(() => createSignal(Date.now()));

export {
  /** The past run on screen, or null while the live one is */
  past,
  tab,
  /** The ticket whose story is open, or empty */
  openTicket,
  /** The id the address points at: a toast opens the page at its question */
  target,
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

/** How many questions wait for the user */
export function waiting(): number {
  const state = shown();
  return state === undefined ? 0 : forUser(state).length;
}

export function showTab(next: Tab): void {
  setTab(next);
  setOpenTicket("");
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
  }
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
