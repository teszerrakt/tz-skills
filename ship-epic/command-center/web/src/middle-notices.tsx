import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { notice, noticeButton, noticeName, noticeText } from "./middle-notices.css";
import { dismissProblem, live, problem } from "./store/live";
import { answered, past, showChange, showLiveRun } from "./store/view";
import { btn, Mark, toneText } from "./ui";
import { ORCHESTRATOR_TICKET } from "./wire";
import type { Decision } from "./wire";

function PastRunBar(props: { id: string }): JSX.Element {
  return (
    <div class={notice}>
      <span class={toneText.run}>
        <Mark name="clock" size="large" />
      </span>
      <span class={noticeText}>
        You are looking at <b class={noticeName}>{props.id}</b>, a past run. Nothing here can be
        changed.
      </span>
      <Button class={[btn, noticeButton]} onClick={showLiveRun}>
        Back to live run
      </Button>
    </div>
  );
}

function ProblemBar(props: { text: string }): JSX.Element {
  return (
    <div class={notice} role="alert">
      <span class={toneText.bad}>
        <Mark name="alert" size="large" />
      </span>
      <span class={noticeText}>{props.text}</span>
      <Button class={[btn, noticeButton]} onClick={dismissProblem}>
        Close
      </Button>
    </div>
  );
}

/** What was just sent, with the way back: one click answers, so one click has to undo it */
function SentBar(props: { decision: Decision }): JSX.Element {
  return (
    <div class={notice} role="status">
      <span class={toneText.ok}>
        <Mark name="check" size="large" />
      </span>
      <span class={noticeText}>
        {props.decision.ticket === ORCHESTRATOR_TICKET ? "The orchestrator" : props.decision.ticket}{" "}
        got your answer: <b class={noticeName}>{props.decision.choice}</b>
      </span>
      <Button
        class={[btn, noticeButton]}
        onClick={() => {
          showChange(props.decision.id);
        }}
      >
        Change
      </Button>
    </div>
  );
}

const sent = () => live()?.decisions.find((decision) => decision.id === answered());

/** Says what was just answered, when a past run is on screen, and what went wrong until the user closes it */
export function Notices(): JSX.Element {
  return (
    <>
      <Show when={past()}>{(run) => <PastRunBar id={run().id} />}</Show>
      <Show when={sent()}>{(decision) => <SentBar decision={decision()} />}</Show>
      <Show when={problem()}>{(text) => <ProblemBar text={text()} />}</Show>
    </>
  );
}
