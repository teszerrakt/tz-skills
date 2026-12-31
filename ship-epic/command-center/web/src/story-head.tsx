import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { joined } from "./model/status";
import type { Ticket } from "./model/tickets";
import { ago, clock } from "./model/time";
import { now } from "./store/view";
import { OpenAsk } from "./story-ask";
import { sessionId } from "./story.css";
import { AttachLine, facts, heading, idText, mono, OutLink, small, stack, StatusText } from "./ui";
import type { Session } from "./wire";

function Links(props: { ticket: Ticket }): JSX.Element {
  const prUrl = () => props.ticket.pr?.url ?? props.ticket.worker?.pr;
  const prName = () => (props.ticket.pr === undefined ? "PR" : `PR #${props.ticket.pr.number}`);
  return (
    <>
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
    </>
  );
}

function SessionLines(props: { ticket: Ticket; session?: Session }): JSX.Element {
  const started = () => {
    const at = props.ticket.worker?.startedAt;
    return at === undefined ? "" : `started ${clock(at)}, ${ago(at, now())} ago`;
  };
  const ended = () => props.session?.status === "gone" && "session ended";
  return (
    <div>
      <div class={small}>{joined([props.ticket.worker?.model, started(), ended()])}</div>
      <Show when={props.session?.id === "" ? undefined : props.session}>
        {(session) => <AttachLine session={session()} />}
      </Show>
      <Show when={props.session?.sessionId}>
        {(id) => (
          <div class={[mono, sessionId]} title={id()}>
            session {id()}
          </div>
        )}
      </Show>
    </div>
  );
}

/** What the ticket is, where it is, and who works on it */
export function StoryHead(props: { ticket: Ticket; session?: Session }): JSX.Element {
  return (
    <>
      <div class={stack}>
        <div class={[idText, small]}>
          {joined([props.ticket.id, props.ticket.after !== "" && `after ${props.ticket.after}`])}
        </div>
        <h1 class={heading}>{props.ticket.title === "" ? props.ticket.id : props.ticket.title}</h1>
        <div class={[facts, small]}>
          <StatusText status={props.ticket.status} />
          <Links ticket={props.ticket} />
        </div>
      </div>
      <OpenAsk ticket={props.ticket.id} />
      <SessionLines ticket={props.ticket} session={props.session} />
    </>
  );
}
