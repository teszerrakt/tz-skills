import { For, Show } from "solid-js";
import { TabsPanel } from "@ui-sdk/solid/tabs";
import type { JSX } from "@solidjs/web";
import { panel } from "./middle.css";
import { Notices } from "./middle-notices";
import { openTicket, TABS, tickets } from "./store/view";
import { Story } from "./story";
import { TabContent } from "./tab-content";
import type { State } from "./wire";

const story = () => tickets().find((ticket) => ticket.id === openTicket());

/** What needs the user, and everything decided, found and merged so far, or one ticket's story */
export function Middle(props: { state: State }): JSX.Element {
  return (
    <>
      <Notices />
      <Show
        when={story()}
        fallback={
          <For each={TABS}>
            {(name) => (
              <TabsPanel value={name} class={panel}>
                <TabContent tab={name} state={props.state} />
              </TabsPanel>
            )}
          </For>
        }
      >
        {(ticket) => <Story ticket={ticket()} state={props.state} />}
      </Show>
    </>
  );
}
