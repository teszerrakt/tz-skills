import { createEffect, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { QuestionSources } from "./inbox-sources";
import { asked, question as questionText, recommendation, spark, why } from "./inbox.css";
import { letter, whyPick } from "./model/questions";
import { ago, clock } from "./model/time";
import { whatWaits } from "./model/waits";
import { gaveFocus, now, takesFocus, tickets } from "./store/view";
import { badge, facts, idText, inkText, Mark, small, WholeIds, Words } from "./ui";
import { ORCHESTRATOR_TICKET } from "./wire";
import type { Question } from "./wire";

/** Which ticket asks */
export function Asker(props: { question: Question }): JSX.Element {
  const isRun = () => props.question.ticket === ORCHESTRATOR_TICKET;
  return <span class={[idText, inkText]}>{isRun() ? "Orchestrator" : props.question.ticket}</span>;
}

/** How long it has waited for the user, or who it waits for now */
export function Waiting(props: { question: Question }): JSX.Element {
  return (
    <Show
      when={props.question.passed}
      fallback={
        <span title={`asked at ${clock(props.question.askedAt)}`}>
          waiting {ago(props.question.askedAt, now())}
        </span>
      }
    >
      {(passed) => (
        <span>
          with the {passed().to} since {clock(passed().at)}
        </span>
      )}
    </Show>
  );
}

/** Who asks, about which ticket, and since when */
function QuestionTop(props: { question: Question }): JSX.Element {
  const title = () => tickets().find((ticket) => ticket.id === props.question.ticket)?.title;
  return (
    <div class={[facts, small]}>
      <span class={props.question.passed === null ? badge.you : badge.plain}>
        <Mark name={props.question.passed === null ? "ask" : "pause"} />
        <Waiting question={props.question} />
      </span>
      <Asker question={props.question} />
      <span>{title()}</span>
    </div>
  );
}

/** The question, why it is open, and everything it turns on */
export function Asked(props: { question: Question }): JSX.Element {
  let heading: HTMLElement | null = null;
  createEffect(
    () => takesFocus(props.question.id),
    (isTaken) => {
      if (isTaken) {
        heading?.focus({ preventScroll: true });
        gaveFocus();
      }
    },
  );
  const reason = () =>
    props.question.why === "" && props.question.because !== ""
      ? `Asked because: ${props.question.because}`
      : props.question.why;
  return (
    <>
      <div class={asked}>
        <QuestionTop question={props.question} />
        <div>
          <h2
            class={questionText}
            tabindex={-1}
            ref={(made) => {
              heading = made;
            }}
          >
            <WholeIds text={props.question.question} />
          </h2>
          <Show when={reason()}>
            {(text) => (
              <div class={why}>
                <Words text={text()} />
              </div>
            )}
          </Show>
        </div>
      </div>
      <QuestionSources question={props.question} />
    </>
  );
}

/** Why the asker would pick what it recommends, in a line over the options */
export function Recommendation(props: { question: Question }): JSX.Element {
  return (
    <Show when={whyPick(props.question)}>
      <div class={recommendation}>
        <span class={spark}>
          <Mark name="spark" size="large" />
        </span>
        <span>
          <b class={inkText}>{letter(props.question.recommended)} is recommended</b>, because{" "}
          <Words text={props.question.because} />
        </span>
      </div>
    </Show>
  );
}

/** What stands still until the question is answered */
export function Behind(props: { question: Question }): JSX.Element {
  return (
    <div class={small}>
      <WholeIds text={whatWaits(props.question.ticket, tickets())} />
    </div>
  );
}
