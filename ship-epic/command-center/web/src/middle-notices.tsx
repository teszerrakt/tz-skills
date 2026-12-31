import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { notice, noticeButton, noticeName } from "./middle-notices.css";
import { dismissProblem, problem } from "./store/live";
import { past, showLiveRun } from "./store/view";
import { btn, grow, Icon, toneText } from "./ui";

function PastRunBar(props: { id: string }): JSX.Element {
  return (
    <div class={notice}>
      <span class={toneText.run}>
        <Icon name="clock" size="label" />
      </span>
      <span>
        You are looking at <b class={noticeName}>{props.id}</b>, a past run. Nothing here can be
        changed.
      </span>
      <span class={grow} />
      <Button class={[btn, noticeButton]} onClick={showLiveRun}>
        <Icon name="back" />
        Back to live run
      </Button>
    </div>
  );
}

function ProblemBar(props: { text: string }): JSX.Element {
  return (
    <div class={notice} role="alert">
      <span class={toneText.bad}>
        <Icon name="alert" size="label" />
      </span>
      <span>{props.text}</span>
      <span class={grow} />
      <Button class={[btn, noticeButton]} onClick={dismissProblem}>
        Close
      </Button>
    </div>
  );
}

/** Says when a past run is on screen, and what went wrong until the user closes it */
export function Notices(): JSX.Element {
  return (
    <>
      <Show when={past()}>{(run) => <PastRunBar id={run().id} />}</Show>
      <Show when={problem()}>{(text) => <ProblemBar text={text()} />}</Show>
    </>
  );
}
