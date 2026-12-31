import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { JudgeGroups } from "./findings-judge";
import { isReviewed } from "./model/findings";
import { label, stack } from "./ui";
import type { State } from "./wire";

/** What the judges found on the ticket, once one has spoken */
export function StoryFindings(props: { ticket: string; state: State }): JSX.Element {
  return (
    <Show when={isReviewed(props.state, props.ticket)}>
      <div class={stack}>
        <h2 class={label}>Findings</h2>
        <JudgeGroups state={props.state} ticket={props.ticket} />
      </div>
    </Show>
  );
}
