import { createRoot, createSignal, flush } from "solid-js";
import { EMPTY_STATE } from "../wire";
import type { RunListing, State } from "../wire";

export type Connection = "connecting" | "connected" | "lost";

const [live, setLive] = createRoot(() => createSignal<State | undefined>());
const [connection, setConnection] = createRoot(() => createSignal<Connection>("connecting"));
const [runs, setRuns] = createRoot(() => createSignal<RunListing[]>([]));
const [problem, setProblem] = createRoot(() => createSignal(""));

export {
  /** The live run's state, as the server last sent it */
  live,
  connection,
  runs,
  /** What went wrong with the last thing the user did, or empty */
  problem,
};

async function read<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}`);
  }
  const reply: unknown = await response.json();
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the caller names the shape the route returns
  return reply as T;
}

async function loadRuns(): Promise<void> {
  try {
    const listed = await read<RunListing[]>("/api/runs");
    setRuns(listed);
  } catch {
    setRuns([]);
  }
}

/** A past run's state, or nothing when it could not be read. It changes no more, so it is read once */
export async function readRun(id: string): Promise<State | undefined> {
  try {
    const archive = await read<Partial<State>>(`/api/runs/${encodeURIComponent(id)}`);
    return { ...EMPTY_STATE, ...archive };
  } catch {
    setProblem(`Could not open the run ${id}.`);
    return undefined;
  }
}

/** Follows the server: the whole state now, and again after every change */
export function follow(onFirst: () => void): () => void {
  const events = new EventSource("/api/events");
  let runId: string | null = null;
  let isFirst = true;
  events.addEventListener("open", () => {
    setConnection("connected");
  });
  events.addEventListener("error", () => {
    setConnection("lost");
  });
  events.addEventListener("message", (event: MessageEvent<string>) => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the server's own state
    const state = { ...EMPTY_STATE, ...(JSON.parse(event.data) as Partial<State>) };
    setLive(state);
    // The callbacks below read the state they are called about
    flush();
    const nextRun = state.run?.id ?? null;
    if (isFirst || nextRun !== runId) {
      runId = nextRun;
      void loadRuns();
    }
    if (isFirst) {
      isFirst = false;
      onFirst();
    }
  });
  return () => {
    events.close();
  };
}

export function dismissProblem(): void {
  setProblem("");
}

function reasonIn(reply: unknown): string {
  const hasReason = typeof reply === "object" && reply !== null && "error" in reply;
  return hasReason ? String(reply.error) : "the server refused it";
}

/** Sends one change. Returns whether the server took it. The new state arrives by itself */
export async function post(path: string, body: unknown): Promise<boolean> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setProblem(response.ok ? "" : `That was not saved: ${reasonIn(await response.json())}`);
    return response.ok;
  } catch {
    setProblem("That was not saved: the command center is not running");
    return false;
  }
}
