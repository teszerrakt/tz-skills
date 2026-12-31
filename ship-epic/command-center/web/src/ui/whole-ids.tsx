import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
import { whole } from "./looks.css";

const ID = /(?<id>\b[A-Z][A-Z0-9]{0,9}-\d+)/u;

/** Text whose ticket ids never break at their hyphen */
export function WholeIds(props: { text: string }): JSX.Element {
  return (
    <For each={props.text.split(ID)}>
      {(part) => (ID.test(part) ? <span class={whole}>{part}</span> : part)}
    </For>
  );
}
