import { joined } from "./status";
import type { Tone } from "./status";
import type { LateReview, Ticket } from "./tickets";

/** A ticket's colour, or none before it starts */
export function toneOf(ticket: Ticket): Tone | "none" {
  return ticket.phase === "queued" ? "none" : ticket.status.tone;
}

/** The colour of each step's segment: a tone, or nothing for a step not reached yet */
export function stepTones(ticket: Ticket): (Tone | "none")[] {
  return Array.from({ length: ticket.steps }, (_, index) => {
    const step = index + 1;
    if (ticket.phase === "done" || ticket.phase === "merged") {
      // The last step is not done while its PR still waits on CI, the bot or a thread
      const isLast = step === ticket.steps && ticket.phase === "done";
      return isLast ? (ticket.merge?.tone ?? "ok") : "ok";
    }
    if (step === ticket.step) {
      return ticket.status.tone;
    }
    return step < ticket.step ? "ok" : "none";
  });
}

function reviewText({ by, running, verdict, open }: LateReview): string {
  return running ? `${by} running` : joined([`${by}: ${verdict}`, open > 0 && `${open} open`]);
}

/** Such as "step 9 of 12 · spec review: BLOCK · 2 open" */
export function stepText(ticket: Ticket): string {
  return joined([
    ticket.step > 0 && `step ${ticket.step} of ${ticket.steps}`,
    ticket.review && reviewText(ticket.review),
  ]);
}
