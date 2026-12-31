import { For, Show } from "solid-js";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@ui-sdk/solid/select";
import type { JSX } from "@solidjs/web";
import {
  runButton,
  runId,
  runItem,
  runItemTitle,
  runItemTop,
  runItemUntitled,
  runList,
  runListHead,
  runName,
  runNameTitle,
  runNameTop,
} from "./header.css";
import { day } from "./model/time";
import { runs } from "./store/live";
import { isRunOnly, past, showLiveRun, showPastRun } from "./store/view";
import { grow, Icon, status, StatusText } from "./ui";
import type { RunListing } from "./wire";

/** Where the server files items that named no run */
const UNNAMED_RUN = "earlier";
const OFFSET = 8;

const nameOf = (run: RunListing): string => (run.id === UNNAMED_RUN ? "Earlier" : run.id);

function titleOf(run: RunListing): string {
  if (run.title !== "") {
    return run.title;
  }
  return run.id === UNNAMED_RUN ? "items that named no run" : "no title recorded";
}

function LiveMark(): JSX.Element {
  return <StatusText status={{ word: "live", tone: "ok" }} icon="pulse" />;
}

function RunItem(props: { run: RunListing; isCurrent: boolean }): JSX.Element {
  return (
    <SelectItem value={props.run.id} class={runItem}>
      <div class={runItemTop}>
        {nameOf(props.run)}
        <span class={grow} />
        <Show
          when={props.run.live}
          fallback={
            <span class={status.wait}>
              {props.run.startedAt === "" ? "" : day(props.run.startedAt)}
            </span>
          }
        >
          <LiveMark />
        </Show>
        <Show when={props.isCurrent}>
          <Icon name="tick" />
        </Show>
      </div>
      <div class={props.run.title === "" ? runItemUntitled : runItemTitle}>
        {titleOf(props.run)}
      </div>
    </SelectItem>
  );
}

/** The run on screen, or the newest when none is live */
function current(): RunListing | undefined {
  const id = past()?.id;
  return runs().find((run) => (id === undefined ? run.live : run.id === id)) ?? runs()[0];
}

function show(id: string | null): void {
  const isLive = runs().some((run) => run.live && run.id === id);
  if (id === null || isLive) {
    showLiveRun();
  } else {
    void showPastRun(id);
  }
}

/** Picks which run the page shows: the live one, or a past one to read */
export function RunMenu(): JSX.Element {
  return (
    <Show when={current()}>
      {(run) => (
        <Select
          items={runs().map((listed) => ({ value: listed.id, label: nameOf(listed) }))}
          value={run().id}
          onValueChange={show}
        >
          <SelectTrigger class={runButton} aria-label="Which run to show">
            <span class={runName}>
              <span class={runNameTop}>
                <span class={runId}>{nameOf(run())}</span>
                <Show when={run().live}>
                  <LiveMark />
                </Show>
              </span>{" "}
              <Show when={!isRunOnly()}>
                <span class={runNameTitle}>{run().title}</span>
              </Show>
            </span>
            <Icon name="down" />
          </SelectTrigger>
          <SelectContent class={runList} align="start" sideOffset={OFFSET}>
            <div class={runListHead}>{runs().length} runs</div>
            <For each={runs()} keyed={(listed) => listed.id}>
              {(listed) => <RunItem run={listed()} isCurrent={listed().id === run().id} />}
            </For>
          </SelectContent>
        </Select>
      )}
    </Show>
  );
}
