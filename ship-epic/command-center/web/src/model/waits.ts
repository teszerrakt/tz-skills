import { ORCHESTRATOR_TICKET } from "../wire";
import type { State } from "../wire";
import { forUser } from "./questions";
import type { Ticket } from "./tickets";

/** What an unanswered question holds up, such as "Stops T-1 at step 9 of 12. T-2 waits behind it." */
export function whatWaits(id: string, all: Ticket[]): string {
  if (id === ORCHESTRATOR_TICKET) {
    return "Asked by the orchestrator about the whole run. It waits for your answer.";
  }
  const ticket = all.find((candidate) => candidate.id === id);
  const step = ticket !== undefined && ticket.step > 0;
  const behind = all.filter((other) => other.after === id).map((other) => other.id);
  const at = step ? ` at step ${ticket.step} of ${ticket.steps}` : "";
  const verb = behind.length === 1 ? "waits" : "wait";
  const waits =
    behind.length > 0 ? `${behind.join(" and ")} ${verb} behind it.` : "Nothing else waits on it.";
  return `Stops ${id}${at}. ${waits}`;
}

/** How many tickets stand still until the user answers, or nothing when none does */
export function stoppedText(state: State): string {
  const stopped = new Set(forUser(state).map((question) => question.ticket));
  stopped.delete(ORCHESTRATOR_TICKET);
  if (stopped.size === 0) {
    return "";
  }
  return stopped.size === 1
    ? "1 ticket is stopped until you answer"
    : `${stopped.size} tickets are stopped until you answer`;
}
