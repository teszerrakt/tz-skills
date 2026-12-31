import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { joined } from "./model/status";
import type { Ticket } from "./model/tickets";
import { clock } from "./model/time";
import { later, merged, mergedCount, orchestrator, plan, planId } from "./run-panel.css";
import { tickets } from "./store/view";
import {
  AttachLine,
  heading,
  Label,
  mono,
  Segments,
  stack,
  stackTight,
  summary,
  toneText,
} from "./ui";
import { ORCHESTRATOR_SESSION } from "./wire";
import type { FollowUp, Run, State } from "./wire";

function titleOf(run: Run | null): string {
  if (run === null) {
    return "No run is set yet";
  }
  if (run.title !== "") {
    return run.title;
  }
  return run.id === "earlier" ? "Earlier, unnamed" : run.id;
}

function whatItShips(run: Run): string {
  return joined([
    run.repo,
    run.target !== "" && `PRs target ${run.target}`,
    run.startedAt !== "" && `started ${clock(run.startedAt)}`,
  ]);
}

function About(props: { state: State }): JSX.Element {
  return (
    <div class={stack}>
      <Label icon="box">What this run ships</Label>
      <h1 class={heading}>{titleOf(props.state.run)}</h1>
      <Show
        when={props.state.run}
        fallback={<div class={summary}>The orchestrator sets this when a run starts.</div>}
      >
        {(run) => (
          <>
            <Show when={run().summary}>
              <div class={summary}>{run().summary}</div>
            </Show>
            <Show when={props.state.sessions[ORCHESTRATOR_SESSION]}>
              {(session) => (
                <div class={orchestrator}>
                  <div class={mono}>Orchestrator</div>
                  <AttachLine session={session()} />
                </div>
              )}
            </Show>
            <div class={mono}>{whatItShips(run())}</div>
          </>
        )}
      </Show>
    </div>
  );
}

const toneOf = (ticket: Ticket) => (ticket.phase === "queued" ? "none" : ticket.status.tone);

function Merged(props: { tickets: Ticket[] }): JSX.Element {
  const count = () => props.tickets.filter((ticket) => ticket.phase === "merged").length;
  return (
    <div class={stack}>
      <div class={merged}>
        <b class={mergedCount}>{count()}</b>
        <span class={summary}>of {props.tickets.length} tickets merged</span>
      </div>
      <Segments tones={props.tickets.map((ticket) => toneOf(ticket))} tall />
    </div>
  );
}

function groupName(index: number, count: number): string {
  if (index === 0) {
    return "First";
  }
  return index === count - 1 ? "Last" : "Then";
}

function PlannedTicket(props: { ticket: Ticket }): JSX.Element {
  return (
    <div class={plan}>
      <span class={[planId, toneText[toneOf(props.ticket)]]}>{props.ticket.id}</span>
      <span>
        {props.ticket.title === "" ? props.ticket.worker?.doing : props.ticket.title}
        <Show when={props.ticket.after}>
          <span class={mono}> · after {props.ticket.after}</span>
        </Show>
      </span>
    </div>
  );
}

function Order(props: { tickets: Ticket[] }): JSX.Element {
  const groups = () =>
    [...Map.groupBy(props.tickets, (ticket) => ticket.group)].toSorted(([a], [b]) => a - b);
  return (
    <div class={stack}>
      <Label icon="order">Order of work</Label>
      <For each={groups()} keyed={([group]) => group}>
        {(group, index) => (
          <div class={stackTight}>
            <Show when={groups().length > 1}>
              <div class={mono}>{groupName(index(), groups().length)}</div>
            </Show>
            <For each={group()[1]} keyed={(ticket) => ticket.id}>
              {(ticket) => <PlannedTicket ticket={ticket()} />}
            </For>
          </div>
        )}
      </For>
    </div>
  );
}

function Later(props: { followUps: FollowUp[] }): JSX.Element {
  return (
    <div class={stack}>
      <Label icon="clock">Left for later · {props.followUps.length}</Label>
      <For each={props.followUps} keyed={(followUp) => followUp.id}>
        {(followUp) => <div class={later}>{followUp().sentence}</div>}
      </For>
    </div>
  );
}

/** What the run ships, how far it is, and what it leaves for later */
export function RunPanel(props: { state: State }): JSX.Element {
  const planned = () => tickets().filter((ticket) => props.state.run === null || ticket.group > 0);
  return (
    <>
      <About state={props.state} />
      <Show when={planned().length > 0}>
        <Merged tickets={planned()} />
        <Order tickets={planned()} />
      </Show>
      <Show when={props.state.followUps.length > 0}>
        <Later followUps={props.state.followUps} />
      </Show>
    </>
  );
}
