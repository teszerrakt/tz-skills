import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Tone } from "./model/status";
import { clock } from "./model/time";
import { event, eventBody, eventMark, events, eventText, eventTime } from "./story-events.css";
import { label, Mark, small, summary, toneText } from "./ui";
import type { MarkName } from "./ui";
import type { TicketEvent } from "./wire";

/** How an event looks by its kind. A kind not named here is an ordinary step */
const EVENT: Partial<Record<string, { icon: MarkName; tone: Tone | "none" }>> = {
  asked: { icon: "ask", tone: "you" },
  decided: { icon: "check", tone: "none" },
  changed: { icon: "pencil", tone: "none" },
  read: { icon: "check", tone: "none" },
  "usage-limit": { icon: "alert", tone: "bad" },
  "gate-failed": { icon: "alert", tone: "bad" },
  done: { icon: "check", tone: "ok" },
  merged: { icon: "pr", tone: "ok" },
  finding: { icon: "alert", tone: "you" },
  review: { icon: "list", tone: "none" },
};

function EventRow(props: { event: TicketEvent }): JSX.Element {
  const look = () => EVENT[props.event.kind] ?? { icon: "pulse", tone: "none" };
  return (
    <div class={event}>
      <div class={[eventTime, toneText.none]}>{clock(props.event.at)}</div>
      <div class={[eventMark, toneText[look().tone]]}>
        <Mark name={look().icon} size="large" />
      </div>
      <div class={eventBody}>
        <b class={eventText}>{props.event.text}</b>
        <Show when={props.event.detail}>
          <span class={small}>{props.event.detail}</span>
        </Show>
      </div>
    </div>
  );
}

/** Everything that happened to a ticket, oldest first */
export function StoryEvents(props: { events: TicketEvent[] }): JSX.Element {
  return (
    <div>
      <h2 class={label}>What happened</h2>
      <div class={events}>
        <For
          each={props.events}
          keyed={false}
          fallback={<div class={summary}>Nothing recorded yet.</div>}
        >
          {(item) => <EventRow event={item()} />}
        </For>
      </div>
    </div>
  );
}
