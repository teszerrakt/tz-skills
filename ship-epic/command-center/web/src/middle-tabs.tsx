import { Show } from "solid-js";
import { TabsIndicator, TabsList, TabsTab } from "@ui-sdk/solid/tabs";
import type { JSX } from "@solidjs/web";
import { count, countForYou, slider, tabButton, tabList } from "./middle-tabs.css";
import { toRule } from "./model/findings";
import { forUser } from "./model/questions";
import { isUnsettled } from "./model/tickets";
import { isStacked, past, showTab, tickets } from "./store/view";
import type { Tab } from "./store/view";
import { PickIcon } from "./ui";
import type { PickName } from "./ui";
import type { State } from "./wire";

function TabButton(props: {
  value: Tab;
  icon: PickName;
  children: string;
  count?: number;
  isForYou?: boolean;
}): JSX.Element {
  return (
    <TabsTab
      value={props.value}
      class={tabButton}
      onClick={() => {
        // A click on the tab a story covers changes no value, but still has to uncover it
        showTab(props.value);
      }}
    >
      <PickIcon name={props.icon} size="label" />
      {props.children}
      <Show when={props.count}>
        {(waiting) => (
          <span class={props.isForYou === true ? countForYou : count}>{waiting()}</span>
        )}
      </Show>
    </TabsTab>
  );
}

const prs = () => tickets().filter((ticket) => ticket.pr !== undefined).length;

/** The tabs with how much each holds: along the top, or along the bottom edge on a phone */
export function TabButtons(props: { state: State }): JSX.Element {
  const waiting = () =>
    forUser(props.state).length + (past() === null ? toRule(props.state).length : 0);
  // A wide window needs no tab for the run, and one hidden by CSS would still take the arrow keys
  const unsettled = () => props.state.findings.filter((finding) => isUnsettled(finding)).length;
  return (
    <TabsList class={tabList} aria-label="What to look at">
      <TabsIndicator class={slider} />
      <TabButton value="inbox" icon="inbox" count={waiting()} isForYou>
        Needs you
      </TabButton>
      <Show when={isStacked()}>
        <TabButton value="run" icon="ticket">
          Tickets
        </TabButton>
      </Show>
      <TabButton value="decisions" icon="list" count={props.state.decisions.length}>
        Decisions
      </TabButton>
      <TabButton value="findings" icon="alert" count={unsettled()}>
        Findings
      </TabButton>
      <TabButton value="merge" icon="pr" count={prs()}>
        Merge order
      </TabButton>
    </TabsList>
  );
}
