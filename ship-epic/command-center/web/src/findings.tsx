import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { JudgeGroups } from "./findings-judge";
import { openCount, reviewedTickets } from "./model/findings";
import { badge, Empty, facts, grow, inkText, mono, row } from "./ui";
import type { State } from "./wire";

/** Every reviewer finding of the run, by ticket */
export function Findings(props: { state: State }): JSX.Element {
  const open = (ticket: string) => openCount(props.state, ticket);
  return (
    <For
      each={reviewedTickets(props.state)}
      fallback={
        <Empty title="No findings yet.">
          Each reviewer finding lands here, with who found it and what happened to it.
        </Empty>
      }
    >
      {(ticket) => (
        <div class={row}>
          <div class={facts}>
            <span class={[mono, inkText]}>{ticket}</span>
            <span class={grow} />
            <Show when={open(ticket) > 0}>
              <span class={badge.you}>{open(ticket)} open</span>
            </Show>
          </div>
          <JudgeGroups state={props.state} ticket={ticket} />
        </div>
      )}
    </For>
  );
}
