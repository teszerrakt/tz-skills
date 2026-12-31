import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Tone } from "./model/status";
import { clock } from "./model/time";
import { event, eventDetail, eventIcon, eventText, eventTime, happened } from "./story-events.css";
import { Icon, Label, summary, toneText } from "./ui";
import type { IconName } from "./ui";
import type { TicketEvent } from "./wire";

/** How an event looks by its kind. A kind not named here is an ordinary step */
const EVENT: Partial<Record<string, { icon: IconName; tone: Tone | "none" }>> = {
  asked: { icon: "ask", tone: "you" },
  decided: { icon: "ask", tone: "you" },
  changed: { icon: "pencil", tone: "you" },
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
      <div class={[eventTime, toneText[look().tone]]}>{clock(props.event.at)}</div>
      <div class={[eventIcon, toneText.none]}>
        <Icon name={look().icon} size="large" />
      </div>
      <div>
        <b class={eventText}>{props.event.text}</b>
        <Show when={props.event.detail}>
          <span class={eventDetail}>{props.event.detail}</span>
        </Show>
      </div>
    </div>
  );
}

/** Everything that happened to a ticket, oldest first */
export function StoryEvents(props: { events: TicketEvent[] }): JSX.Element {
  return (
    <div>
      <Label icon="clock" class={happened}>
        What happened
      </Label>
      <For
        each={props.events}
        keyed={false}
        fallback={<div class={summary}>Nothing recorded yet.</div>}
      >
        {(item) => <EventRow event={item()} />}
      </For>
    </div>
  );
}
