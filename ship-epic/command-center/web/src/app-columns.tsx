import { createEffect } from "solid-js";
import type { JSX } from "@solidjs/web";
import { aside, columns, main, rail } from "./app.css";
import { Middle } from "./middle";
import { RunPanel } from "./run-panel";
import { isRunOnly, openTicket, tab } from "./store/view";
import type { State } from "./wire";

/** The run beside what the picked tab holds, or one of the two at a time on a phone */
export function Columns(props: { state: State }): JSX.Element {
  let content: HTMLElement | null = null;
  // Another view starts at its top, whether the column scrolls or the whole page does
  createEffect(
    () => `${tab()} ${openTicket()}`,
    () => {
      content?.scrollTo(0, 0);
      scrollTo(0, 0);
    },
  );
  return (
    <div class={columns}>
      <aside class={[rail, { [aside]: !isRunOnly() }]} aria-label="The run and its tickets">
        <RunPanel state={props.state} />
      </aside>
      <main
        class={[main, { [aside]: isRunOnly() }]}
        ref={(made) => {
          content = made;
        }}
      >
        <Middle state={props.state} />
      </main>
    </div>
  );
}
