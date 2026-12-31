import { TabsList, TabsTab } from "@ui-sdk/solid/tabs";
import type { JSX } from "@solidjs/web";
import { tabButton, tabList, tabRow } from "./middle-tabs.css";
import { toRule } from "./model/findings";
import { isUnsettled } from "./model/tickets";
import { past, showTab, tickets } from "./store/view";
import type { Tab } from "./store/view";
import { grow, Icon, mono } from "./ui";
import type { IconName } from "./ui";
import type { State } from "./wire";

function TabButton(props: { value: Tab; icon: IconName; children: JSX.Element }): JSX.Element {
  return (
    <TabsTab
      value={props.value}
      class={tabButton}
      onClick={() => {
        // A click on the tab a story covers changes no value, but still has to uncover it
        showTab(props.value);
      }}
    >
      <Icon name={props.icon} size="large" />
      {props.children}
    </TabsTab>
  );
}

function stoppedText(state: State): string {
  const open = state.questions.filter((question) => question.answer === null);
  const stopped = new Set(open.map((question) => question.ticket)).size;
  if (stopped === 0) {
    return "no worker is stopped";
  }
  return `${stopped} worker${stopped > 1 ? "s" : ""} stopped until you answer`;
}

/** The tabs with what each holds, and how many workers wait for an answer */
export function TabButtons(props: { state: State }): JSX.Element {
  const waiting = () =>
    props.state.questions.filter((question) => question.answer === null).length +
    (past() === null ? toRule(props.state).length : 0);
  const unsettled = () => props.state.findings.filter((finding) => isUnsettled(finding)).length;
  return (
    <div class={tabRow}>
      <TabsList class={tabList} aria-label="What to look at">
        <TabButton value="inbox" icon="inbox">
          Needs you · {waiting()}
        </TabButton>
        <TabButton value="decisions" icon="list">
          Decisions · {props.state.decisions.length}
        </TabButton>
        <TabButton value="findings" icon="alert">
          Findings · {unsettled()} open
        </TabButton>
        <TabButton value="merge" icon="pr">
          Merge order · {tickets().filter((ticket) => ticket.pr !== undefined).length}
        </TabButton>
      </TabsList>
      <span class={grow} />
      <span class={mono}>{stoppedText(props.state)}</span>
    </div>
  );
}
