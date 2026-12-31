import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
import { ticketName } from "./findings.css";
import { JudgeGroups } from "./findings-judge";
import { reviewedTickets } from "./model/findings";
import { tickets } from "./store/view";
import { card, Empty, idText, small } from "./ui";
import type { State } from "./wire";

const titleOf = (id: string) => tickets().find((ticket) => ticket.id === id)?.title ?? "";

/** Every reviewer finding of the run, by ticket */
export function Findings(props: { state: State }): JSX.Element {
  return (
    <For
      each={reviewedTickets(props.state)}
      fallback={
        <Empty title="No findings yet">
          Each reviewer finding lands here, with who found it and what happened to it.
        </Empty>
      }
    >
      {(id) => (
        <section class={card}>
          <div>
            <div class={[idText, small]}>{id}</div>
            <h2 class={ticketName}>{titleOf(id)}</h2>
          </div>
          <JudgeGroups state={props.state} ticket={id} />
        </section>
      )}
    </For>
  );
}
