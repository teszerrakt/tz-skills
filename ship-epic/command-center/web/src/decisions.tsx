import { For, Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import {
  about,
  asked,
  change,
  changed,
  choice,
  decision as decisionLook,
  decisionText,
  note,
} from "./decisions.css";
import { ChangeForm } from "./decisions-change";
import { joined } from "./model/status";
import { clock } from "./model/time";
import { changing, past, showChange } from "./store/view";
import { btn, Empty, idText, inkText, row, rows, Section, toneText } from "./ui";
import { ORCHESTRATOR_TICKET } from "./wire";
import type { Decision, State } from "./wire";

function deliveryText(decision: Decision): string {
  if (decision.delivery === "read") {
    return `read by the worker at ${clock(decision.readAt)}`;
  }
  return decision.delivery === "follow-up"
    ? "saved as a follow-up"
    : "sent, the worker has not read it yet";
}

/** Such as `changed 13:10 · was "Yes" · read by the worker at 13:12`, or nothing */
function changeText(decision: Decision): string {
  const last = decision.history.at(-1);
  return last === undefined
    ? ""
    : joined([
        `changed ${clock(decision.revisedAt)}`,
        `was "${last.choice}"`,
        deliveryText(decision),
      ]);
}

function DecisionText(props: { decision: Decision }): JSX.Element {
  const isRun = () => props.decision.ticket === ORCHESTRATOR_TICKET;
  return (
    <div class={decisionText}>
      <div class={about}>
        <span class={[idText, inkText]}>{isRun() ? "Orchestrator" : props.decision.ticket}</span>
        <Show when={props.decision.by === "orchestrator"} fallback={<span>you decided</span>}>
          <span class={toneText.you}>{props.decision.dn}, decided for you</span>
        </Show>
        <span>{clock(props.decision.at)}</span>
      </div>
      <div class={asked}>{props.decision.question}</div>
      <div class={choice}>{props.decision.choice}</div>
      <Show when={changeText(props.decision)}>{(text) => <div class={changed}>{text()}</div>}</Show>
      <Show when={props.decision.note}>
        <div class={note}>{props.decision.note}</div>
      </Show>
    </div>
  );
}

function DecisionRow(props: { decision: Decision; state: State }): JSX.Element {
  const isChanging = () => changing() === props.decision.id;
  // A finished worker reads no more answers, and the orchestrator's own question has no worker
  const isOver = () => {
    const stopped = props.state.workers[props.decision.ticket]?.stopped;
    const isRun = props.decision.ticket === ORCHESTRATOR_TICKET;
    return isRun || stopped === "done" || stopped === "merged";
  };
  let button: HTMLElement | null = null;
  const canChange = () => past() === null && !isChanging() && props.decision.options.length > 1;
  return (
    <div class={row}>
      <div class={decisionLook}>
        <DecisionText decision={props.decision} />
        <Show when={canChange()}>
          <Button
            class={[btn, change]}
            ref={(made) => {
              button = made;
            }}
            onClick={() => {
              showChange(props.decision.id);
            }}
          >
            Change
          </Button>
        </Show>
      </div>
      <Show when={isChanging()}>
        <ChangeForm
          decision={props.decision}
          isOver={isOver()}
          onClose={() => {
            showChange("");
            // After the frame that puts the button back in the form's place
            requestAnimationFrame(() => {
              button?.focus({ preventScroll: true });
            });
          }}
        />
      </Show>
    </div>
  );
}

function DecisionRows(props: { decisions: Decision[]; state: State }): JSX.Element {
  return (
    <div class={rows}>
      <For each={props.decisions} keyed={(decision) => decision.id}>
        {(decision) => <DecisionRow decision={decision()} state={props.state} />}
      </For>
    </div>
  );
}

/** Every answer given, newest first: the orchestrator's own before the user's, since those are news */
export function Decisions(props: { state: State }): JSX.Element {
  const by = (who: Decision["by"]) =>
    props.state.decisions.filter((decision) => decision.by === who).toReversed();
  return (
    <>
      <Show when={by("orchestrator").length > 0}>
        <Section
          title="Decided while you were away"
          count={by("orchestrator").length}
          hint={past() === null ? "Change any you disagree with." : undefined}
        />
        <DecisionRows decisions={by("orchestrator")} state={props.state} />
      </Show>
      <Show when={by("you").length > 0}>
        <Section title="Your answers" count={by("you").length} />
        <DecisionRows decisions={by("you")} state={props.state} />
      </Show>
      <Show when={props.state.decisions.length === 0}>
        <Empty title="No decisions yet">Each answer you give lands here.</Empty>
      </Show>
    </>
  );
}
