import { For, Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { joined } from "./model/status";
import { stepText, stepTones } from "./model/tickets";
import type { Ticket } from "./model/tickets";
import { clock } from "./model/time";
import { showTicket, tickets } from "./store/view";
import { facts, grow, Icon, Label, mono, Segments, StatusText, summary, withIcon } from "./ui";
import type { Session, State } from "./wire";
import { doing, nobody, worker, workerId } from "./workers-panel.css";

function doingText(ticket: Ticket): string {
  const said = ticket.worker?.doing ?? "";
  if (said !== "") {
    return said;
  }
  if (ticket.title !== "") {
    return ticket.title;
  }
  return ticket.after === "" ? "" : `Starts when ${ticket.after} is merged.`;
}

/** When it merged, else when its worker last said something */
function lastSeen(ticket: Ticket): string {
  const mergedAt = ticket.phase === "merged" ? ticket.pr?.mergedAt : "";
  return clock(mergedAt === "" ? ticket.worker?.at : mergedAt);
}

function attachText(session: Session): string {
  return joined([`attach ${session.id}`, session.status === "gone" && "ended"]);
}

function WorkerRow(props: { ticket: Ticket; session?: Session }): JSX.Element {
  return (
    <Button
      class={worker}
      onClick={() => {
        showTicket(props.ticket.id);
      }}
    >
      <div class={facts}>
        <span class={workerId}>{props.ticket.id}</span>
        <StatusText status={props.ticket.status} />
        <span class={grow} />
        <Show when={props.ticket.pr}>
          {(pr) => (
            <span class={[mono, withIcon]}>
              <Icon name="pr" size="small" />#{pr().number}
            </span>
          )}
        </Show>
        <span class={mono}>{lastSeen(props.ticket)}</span>
      </div>
      <div class={doing}>{doingText(props.ticket)}</div>
      <Segments tones={stepTones(props.ticket)} review={props.ticket.review?.tone} />
      <Show when={stepText(props.ticket)}>{(text) => <div class={mono}>{text()}</div>}</Show>
      <Show when={props.ticket.worker?.model}>
        {(model) => (
          <div class={[mono, withIcon]}>
            <Icon name="cpu" size="small" />
            {model()}
          </div>
        )}
      </Show>
      <Show when={props.session?.id === "" ? undefined : props.session}>
        {(session) => <div class={mono}>{attachText(session())}</div>}
      </Show>
    </Button>
  );
}

/** Every ticket's session: what it is doing and how far it is. A click opens its story */
export function WorkersPanel(props: { state: State }): JSX.Element {
  return (
    <>
      <Label icon="cpu">Workers</Label>
      <For
        each={tickets()}
        keyed={(ticket) => ticket.id}
        fallback={<div class={[summary, nobody]}>No worker has reported yet.</div>}
      >
        {(ticket) => <WorkerRow ticket={ticket()} session={props.state.sessions[ticket().id]} />}
      </For>
    </>
  );
}
