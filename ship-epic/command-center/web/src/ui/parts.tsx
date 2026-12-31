import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Status, Tone } from "../model/status";
import { CalmSea } from "./boat";
import { Icon, Mark } from "./icons";
import type { MarkName } from "./icons";
import {
  empty,
  emptyText,
  emptyTitle,
  section,
  sectionCount,
  sectionTitle,
  small,
} from "./looks.css";
import { link, status, withIcon } from "./states.css";

/** The mark each tone goes with, wherever it is drawn */
export const TONE_MARK: Record<Tone, MarkName> = {
  ok: "check",
  run: "pulse",
  you: "ask",
  wait: "pause",
  bad: "alert",
};

/** A state in words, with its tone's mark and colour */
export function StatusText(props: { status: Status; icon?: MarkName }): JSX.Element {
  return (
    <span class={status[props.status.tone]}>
      <Mark name={props.icon ?? props.status.mark ?? TONE_MARK[props.status.tone]} />
      <span>{props.status.word}</span>
    </span>
  );
}

/** The heading of one part of a tab: how many it holds, and what to do with them */
export function Section(props: { title: string; count: number; hint?: string }): JSX.Element {
  return (
    <div class={section}>
      <h2 class={sectionTitle}>
        {props.title} <span class={sectionCount}>{props.count}</span>
      </h2>
      <Show when={props.hint}>
        <div class={small}>{props.hint}</div>
      </Show>
    </div>
  );
}

/** What a tab shows when it holds nothing */
export function Empty(props: { title: string; children: JSX.Element }): JSX.Element {
  return (
    <div class={empty}>
      <CalmSea />
      <b class={emptyTitle}>{props.title}</b>
      <span class={emptyText}>{props.children}</span>
    </div>
  );
}

/** A link that opens beside the page */
export function OutLink(props: {
  href: string;
  icon: "link" | "pr";
  children: JSX.Element;
}): JSX.Element {
  return (
    <a class={[withIcon, link]} href={props.href} target="_blank" rel="noopener">
      <Icon name={props.icon} size="small" />
      {props.children}
    </a>
  );
}
