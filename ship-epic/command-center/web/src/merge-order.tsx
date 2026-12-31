import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { line, place, status as statusLook, text } from "./merge-order.css";
import { joined } from "./model/status";
import type { Status } from "./model/status";
import { mergeOrder } from "./model/tickets";
import type { Ticket } from "./model/tickets";
import { clock } from "./model/time";
import { tickets } from "./store/view";
import {
  Empty,
  facts,
  idText,
  OutLink,
  row,
  rows,
  rowTitle,
  Section,
  small,
  StatusText,
} from "./ui";
import type { Checks, State } from "./wire";

const BOT: Record<Checks["rabbit"], string> = {
  reviewed: "CodeRabbit reviewed",
  limited: "CodeRabbit rate limited, not reviewed yet",
  skipped: "CodeRabbit skipped it",
  waiting: "CodeRabbit not done",
  none: "no review bot",
};
const CI: Record<Checks["ci"], string> = {
  green: "CI green",
  running: "CI running",
  failing: "CI failing",
  none: "no CI",
};

function checksText(checks: Checks): string {
  const failing = checks.ci === "failing" ? `: ${checks.failing.join(", ")}` : "";
  return joined([
    `${CI[checks.ci]}${failing}`,
    BOT[checks.rabbit],
    checks.threads > 0 && `${checks.threads} thread${checks.threads === 1 ? "" : "s"} open`,
    checks.conflict === true && "conflicts",
  ]);
}

function MergeRow(props: { ticket: Ticket; place: string; status: Status }): JSX.Element {
  const title = () => (props.ticket.title === "" ? props.ticket.pr?.title : props.ticket.title);
  return (
    <div class={[row, line]}>
      <span class={place}>{props.place}</span>
      <div class={text}>
        <div class={rowTitle}>{title()}</div>
        <div class={[facts, small]}>
          <span class={idText}>{props.ticket.id}</span>
          <Show when={props.ticket.pr}>
            {(pr) => (
              <>
                <OutLink href={pr().url} icon="pr">
                  #{pr().number}
                </OutLink>
                <Show when={pr().checks}>{(checks) => <span>{checksText(checks())}</span>}</Show>
              </>
            )}
          </Show>
        </div>
      </div>
      <span class={statusLook}>
        <StatusText status={props.status} />
      </span>
    </div>
  );
}

function mergedStatus(ticket: Ticket): Status {
  const at = clock(ticket.pr?.mergedAt);
  return { word: at === "" ? "merged" : `merged ${at}`, tone: "ok" };
}

/** Why a ticket has no PR to merge yet */
function withoutPrStatus(ticket: Ticket, merged: Ticket[]): Status {
  const isBehind = ticket.after !== "" && merged.every((ahead) => ahead.id !== ticket.after);
  return { word: isBehind ? `starts after ${ticket.after}` : ticket.status.word, tone: "wait" };
}

/** One stretch of the order */
function Group(props: {
  title: string;
  tickets: Ticket[];
  placeOf: (index: number) => string;
  statusOf: (ticket: Ticket) => Status;
}): JSX.Element {
  return (
    <Show when={props.tickets.length > 0}>
      <Section title={props.title} count={props.tickets.length} />
      <div class={rows}>
        <For each={props.tickets} keyed={(ticket) => ticket.id}>
          {(ticket, index) => (
            <MergeRow
              ticket={ticket()}
              place={props.placeOf(index())}
              status={props.statusOf(ticket())}
            />
          )}
        </For>
      </div>
    </Show>
  );
}

/** The order the PRs merge in: what landed, what can land next, and what has no PR yet */
export function MergeOrder(props: { state: State }): JSX.Element {
  const planned = () => tickets().filter((ticket) => props.state.run === null || ticket.group > 0);
  const order = () => mergeOrder(planned());
  return (
    <Show
      when={planned().some((ticket) => ticket.pr !== undefined)}
      fallback={
        <Empty title="No PR yet">
          PRs show up here once a worker opens one. The order follows which ticket waits for which.
        </Empty>
      }
    >
      <Group
        title="Merged"
        tickets={order().merged}
        placeOf={(index) => String(index + 1)}
        statusOf={mergedStatus}
      />
      <Group
        title="Merge next, in this order"
        tickets={order().next}
        placeOf={(index) => String(order().merged.length + index + 1)}
        statusOf={(ticket) => ticket.merge ?? ticket.status}
      />
      <Group
        title="No PR yet"
        tickets={order().withoutPr}
        placeOf={() => ""}
        statusOf={(ticket) => withoutPrStatus(ticket, order().merged)}
      />
    </Show>
  );
}
