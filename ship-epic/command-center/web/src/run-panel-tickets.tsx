import { For, Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { stepTones, toneOf } from "./model/steps";
import type { Ticket } from "./model/tickets";
import { ago, clock } from "./model/time";
import {
  groupName,
  nobody,
  settled,
  ticket as ticketLook,
  ticketFacts,
  ticketPace,
  ticketSeen,
  tickets as ticketsLook,
  ticketText,
  ticketTitle,
  ticketWord,
} from "./run-panel.css";
import { now, openTicket, past, showTicket } from "./store/view";
import { Dial, grow, idText, small, summary, toneText } from "./ui";

function nameOf(index: number, count: number): string {
  if (index === 0) {
    return "First";
  }
  return index === count - 1 ? "Last" : "Then";
}

/** When it merged, else how long ago its worker last said something */
function lastSeen(ticket: Ticket): string {
  if (ticket.phase === "merged") {
    return clock(ticket.pr?.mergedAt);
  }
  const at = ticket.worker?.at ?? "";
  return at === "" || past() !== null ? clock(at) : ago(at, now());
}

const isOver = (ticket: Ticket) => ticket.phase === "merged" || ticket.phase === "done";

/** "resets at 18:00" of "ran out of usage, resets at 18:00", beside a status that says the rest */
function afterWord(text: string, word: string): string {
  const rest = text.slice(word.length);
  const isRepeated = text.startsWith(word) && /^(?:$|[,.:;])/u.test(rest);
  return isRepeated ? rest.replace(/^[,.:;\s]+/u, "") : text;
}

/** What its worker says it does, unless the status already says why it stands still */
function doing(ticket: Ticket): string {
  const says = !isOver(ticket) && ticket.phase !== "question";
  return says ? afterWord(ticket.worker?.doing ?? "", ticket.status.word) : "";
}

function TicketLine(props: { ticket: Ticket }): JSX.Element {
  return (
    <span class={ticketFacts}>
      <span class={idText}>{props.ticket.id}</span>
      <span class={[ticketWord, toneText[toneOf(props.ticket)]]}>{props.ticket.status.word}</span>
      <Show when={props.ticket.phase === "queued" && props.ticket.after !== ""}>
        <span>after {props.ticket.after}</span>
      </Show>
      <span class={grow} />
      <span class={ticketPace}>
        <Show when={props.ticket.step > 0 && !isOver(props.ticket)}>
          <span>
            {props.ticket.step} of {props.ticket.steps}
          </span>
        </Show>
        <span class={ticketSeen}>{lastSeen(props.ticket)}</span>
      </span>
    </span>
  );
}

function TicketRow(props: { ticket: Ticket }): JSX.Element {
  const isMerged = () => props.ticket.phase === "merged";
  return (
    <Button
      class={ticketLook}
      data-open={openTicket() === props.ticket.id ? "" : undefined}
      data-merged={isMerged() ? "" : undefined}
      onClick={() => {
        showTicket(props.ticket.id);
      }}
    >
      <Dial
        tone={toneOf(props.ticket)}
        mark={props.ticket.status.mark}
        steps={stepTones(props.ticket)}
      />
      <span class={ticketText}>
        <span class={isMerged() ? settled : ticketTitle}>
          {props.ticket.title === "" ? props.ticket.id : props.ticket.title}
        </span>
        <TicketLine ticket={props.ticket} />
        <Show when={doing(props.ticket)}>{(text) => <span class={small}>{text()}</span>}</Show>
      </span>
    </Button>
  );
}

/** Every ticket in the order of work, with where it is. A click opens its story */
export function TicketGroups(props: { tickets: Ticket[] }): JSX.Element {
  const planned = () => props.tickets.filter((ticket) => ticket.group > 0);
  const groups = () =>
    [...Map.groupBy(planned(), (ticket) => ticket.group)].toSorted(([a], [b]) => a - b);
  const unplanned = () => props.tickets.filter((ticket) => ticket.group === 0);
  return (
    <div class={ticketsLook}>
      <For each={groups()} keyed={([group]) => group}>
        {(group, index) => (
          <>
            <Show when={groups().length > 1}>
              <div class={groupName}>{nameOf(index(), groups().length)}</div>
            </Show>
            <For each={group()[1]} keyed={(ticket) => ticket.id}>
              {(ticket) => <TicketRow ticket={ticket()} />}
            </For>
          </>
        )}
      </For>
      <Show when={unplanned().length > 0 && planned().length > 0}>
        <div class={groupName}>Not in the plan</div>
      </Show>
      <For each={unplanned()} keyed={(ticket) => ticket.id}>
        {(ticket) => <TicketRow ticket={ticket()} />}
      </For>
      <Show when={props.tickets.length === 0}>
        <div class={[summary, nobody]}>No worker has reported yet.</div>
      </Show>
    </div>
  );
}
