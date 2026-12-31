import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { about, aboutText, panel, title } from "./run-panel.css";
import { Merged } from "./run-panel-progress";
import { Later, RunDetails } from "./run-panel-details";
import { TicketGroups } from "./run-panel-tickets";
import { tickets } from "./store/view";
import type { Run, State } from "./wire";

function titleOf(run: Run | null): string {
  if (run === null) {
    return "No run is set yet";
  }
  if (run.title !== "") {
    return run.title;
  }
  return run.id === "earlier" ? "Earlier, unnamed" : run.id;
}

function About(props: { run: Run | null }): JSX.Element {
  const text = () =>
    props.run === null ? "The orchestrator sets this when a run starts." : props.run.summary;
  return (
    <div class={about}>
      <h1 class={title}>{titleOf(props.run)}</h1>
      <Show when={text()}>
        <div class={aboutText}>{text()}</div>
      </Show>
    </div>
  );
}

/** What the run ships, how far each ticket is, and what it leaves for later */
export function RunPanel(props: { state: State }): JSX.Element {
  const planned = () => tickets().filter((ticket) => props.state.run === null || ticket.group > 0);
  return (
    <div class={panel}>
      <About run={props.state.run} />
      <Show when={planned().length > 0}>
        <Merged tickets={planned()} state={props.state} />
      </Show>
      <TicketGroups tickets={tickets()} />
      <Show when={props.state.followUps.length > 0}>
        <Later followUps={props.state.followUps} />
      </Show>
      <Show when={props.state.run}>{(run) => <RunDetails run={run()} state={props.state} />}</Show>
    </div>
  );
}
