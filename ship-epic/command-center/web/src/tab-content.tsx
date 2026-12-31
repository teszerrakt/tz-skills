import { Match, Switch } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Decisions } from "./decisions";
import { Findings } from "./findings";
import { Inbox } from "./inbox";
import { MergeOrder } from "./merge-order";
import type { TABS } from "./store/view";
import type { State } from "./wire";

export function TabContent(props: { tab: (typeof TABS)[number]; state: State }): JSX.Element {
  return (
    <Switch>
      <Match when={props.tab === "inbox"}>
        <Inbox state={props.state} />
      </Match>
      <Match when={props.tab === "decisions"}>
        <Decisions state={props.state} />
      </Match>
      <Match when={props.tab === "findings"}>
        <Findings state={props.state} />
      </Match>
      <Match when={props.tab === "merge"}>
        <MergeOrder state={props.state} />
      </Match>
    </Switch>
  );
}
