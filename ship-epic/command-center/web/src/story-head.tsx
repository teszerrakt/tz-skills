import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { joined } from "./model/status";
import type { Ticket } from "./model/tickets";
import { ago, clock } from "./model/time";
import { now, showTicket } from "./store/view";
import { back } from "./story-head.css";
import {
  AttachLine,
  btnQuiet,
  facts,
  grow,
  heading,
  Icon,
  mono,
  OutLink,
  StatusText,
  withIcon,
} from "./ui";
import type { Session } from "./wire";

function Links(props: { ticket: Ticket }): JSX.Element {
  const prUrl = () => props.ticket.pr?.url ?? props.ticket.worker?.pr;
  const prName = () => (props.ticket.pr === undefined ? "PR" : `PR #${props.ticket.pr.number}`);
  return (
    <div class={[facts, mono]}>
      <Show when={props.ticket.worker?.startedAt}>
        {(at) => (
          <span>
            started {clock(at())} · {ago(at(), now())} ago
          </span>
        )}
      </Show>
      <Show when={prUrl()}>
        {(url) => (
          <OutLink href={url()} icon="pr">
            {prName()}
          </OutLink>
        )}
      </Show>
      <Show when={props.ticket.url}>
        <OutLink href={props.ticket.url} icon="link">
          Ticket
        </OutLink>
      </Show>
    </div>
  );
}

function SessionLines(props: { ticket: Ticket; session?: Session }): JSX.Element {
  return (
    <>
      <Show when={props.ticket.worker?.model}>
        {(model) => (
          <div class={[mono, withIcon]}>
            <Icon name="cpu" />
            {model()}
          </div>
        )}
      </Show>
      <Show when={props.session}>
        {(session) => (
          <>
            <Show when={session().id}>
              <AttachLine session={session()} />
            </Show>
            <Show when={session().sessionId}>
              <div class={mono}>session {session().sessionId}</div>
            </Show>
          </>
        )}
      </Show>
    </>
  );
}

/** What the ticket is, where it is, and who works on it */
export function StoryHead(props: { ticket: Ticket; session?: Session }): JSX.Element {
  return (
    <>
      <div class={facts}>
        <Button
          class={[btnQuiet, back]}
          onClick={() => {
            showTicket("");
          }}
        >
          <Icon name="back" size="label" />
          Back
        </Button>
        <span class={grow} />
        <StatusText status={props.ticket.status} />
      </div>
      <div class={mono}>
        {joined([props.ticket.id, props.ticket.after !== "" && `after ${props.ticket.after}`])}
      </div>
      <h1 class={heading}>{props.ticket.title === "" ? props.ticket.id : props.ticket.title}</h1>
      <Links ticket={props.ticket} />
      <SessionLines ticket={props.ticket} session={props.session} />
    </>
  );
}
