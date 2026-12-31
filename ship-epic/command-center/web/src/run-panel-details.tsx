import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { joined } from "./model/status";
import { clock } from "./model/time";
import { detailName, details, detailValue, later, part, partName } from "./run-panel.css";
import { AttachLine } from "./ui";
import { ORCHESTRATOR_SESSION } from "./wire";
import type { FollowUp, Run, State } from "./wire";

/** The follow-ups the run leaves behind */
export function Later(props: { followUps: FollowUp[] }): JSX.Element {
  return (
    <div class={part}>
      <h2 class={partName}>Left for later</h2>
      <ul class={later}>
        <For each={props.followUps} keyed={(followUp) => followUp.id}>
          {(followUp) => <li>{followUp().sentence}</li>}
        </For>
      </ul>
    </div>
  );
}

function Detail(props: { name: string; children: JSX.Element }): JSX.Element {
  return (
    <>
      <dt class={detailName}>{props.name}</dt>
      <dd class={detailValue}>{props.children}</dd>
    </>
  );
}

/** Where the run comes from and where its PRs go */
export function RunDetails(props: { run: Run; state: State }): JSX.Element {
  const target = () => props.run.target !== "" && `PRs go to ${props.run.target}`;
  return (
    <div class={part}>
      <h2 class={partName}>About this run</h2>
      <dl class={details}>
        <Show when={joined([props.run.repo, target()])}>
          {(text) => <Detail name="Repo">{text()}</Detail>}
        </Show>
        <Show when={clock(props.run.startedAt)}>
          {(text) => <Detail name="Started">{text()}</Detail>}
        </Show>
        <Show when={props.run.where}>{(text) => <Detail name="Runs on">{text()}</Detail>}</Show>
        <Show when={props.state.sessions[ORCHESTRATOR_SESSION]}>
          {(session) => (
            <Detail name="Session">
              <AttachLine session={session()} />
              <Show when={session().status === "gone"}>
                <div>session ended</div>
              </Show>
            </Detail>
          )}
        </Show>
      </dl>
    </div>
  );
}
