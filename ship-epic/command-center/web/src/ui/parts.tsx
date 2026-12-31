import type { JSX } from "@solidjs/web";
import type { Status, Tone } from "../model/status";
import { Icon } from "./icons";
import type { IconName } from "./icons";
import { empty, emptyTitle, label, status, summary, withIcon } from "./looks.css";

const TONE_ICON: Record<Tone, IconName> = {
  ok: "check",
  run: "pulse",
  you: "ask",
  wait: "pause",
  bad: "alert",
};

/** A state in words, with its tone's icon and colour */
export function StatusText(props: { status: Status; icon?: IconName }): JSX.Element {
  return (
    <span class={status[props.status.tone]}>
      <Icon name={props.icon ?? TONE_ICON[props.status.tone]} />
      {props.status.word}
    </span>
  );
}

/** The small heading over a group */
export function Label(props: {
  icon: IconName;
  children: JSX.Element;
  class?: string;
}): JSX.Element {
  return (
    <div class={[label, props.class]}>
      <Icon name={props.icon} size="label" />
      {props.children}
    </div>
  );
}

/** What a tab shows when it holds nothing */
export function Empty(props: { title: string; children: JSX.Element }): JSX.Element {
  return (
    <div class={empty}>
      <b class={emptyTitle}>{props.title}</b>
      <span class={summary}>{props.children}</span>
    </div>
  );
}

/** A link that opens beside the page */
export function OutLink(props: {
  href: string;
  icon?: IconName;
  children: JSX.Element;
}): JSX.Element {
  return (
    <a class={withIcon} href={props.href} target="_blank" rel="noopener">
      {props.icon === undefined ? null : <Icon name={props.icon} size="small" />}
      {props.children}
    </a>
  );
}
