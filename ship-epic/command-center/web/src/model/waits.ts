import { ORCHESTRATOR_TICKET } from "../wire";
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
  const waits =
    behind.length > 0 ? `${behind.join(", ")} waits behind it.` : "Nothing else waits on it.";
  return `Stops ${id}${at}. ${waits}`;
}
