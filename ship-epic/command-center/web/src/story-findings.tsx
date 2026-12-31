import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { JudgeGroups } from "./findings-judge";
import { isReviewed, openCount } from "./model/findings";
import { found } from "./story-findings.css";
import { Label } from "./ui";
import type { State } from "./wire";

/** What the judges found on the ticket, once one has spoken */
export function StoryFindings(props: { ticket: string; state: State }): JSX.Element {
  const open = () => openCount(props.state, props.ticket);
  return (
    <Show when={isReviewed(props.state, props.ticket)}>
      <div>
        <Label icon="alert" class={found}>
          Findings · {open()} open
        </Label>
        <JudgeGroups state={props.state} ticket={props.ticket} />
      </div>
    </Show>
  );
}
