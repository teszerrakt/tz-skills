import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { toneOf } from "./model/steps";
import type { Ticket } from "./model/tickets";
import { stoppedText } from "./model/waits";
import { merged, mergedCount, progress, stopped } from "./run-panel.css";
import { badge, Course } from "./ui";
import type { State } from "./wire";

const isMerged = (ticket: Ticket) => ticket.phase === "merged";

/** How much of the run has merged, and what holds up the rest */
export function Merged(props: { tickets: Ticket[]; state: State }): JSX.Element {
  const count = () => props.tickets.filter((ticket) => isMerged(ticket)).length;
  const inOrder = () => props.tickets.toSorted((a, b) => Number(isMerged(b)) - Number(isMerged(a)));
  return (
    <div class={progress}>
      <div class={merged}>
        <b class={mergedCount}>{count()}</b> of {props.tickets.length} merged
      </div>
      <Course merged={count()} tones={inOrder().map((ticket) => toneOf(ticket))} />
      <Show when={stoppedText(props.state)}>
        {(text) => <div class={[badge.you, stopped]}>{text()}</div>}
      </Show>
    </div>
  );
}
