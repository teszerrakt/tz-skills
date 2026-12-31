import { onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { answer, OwnAnswer, PassOn } from "./inbox-answer";
import { QuestionOptions } from "./inbox-options";
import { Asked, Because, QuestionTop } from "./inbox-question-parts";
import { example, pointedAt } from "./inbox.css";
import { whatWaits } from "./model/waits";
import { past, target, tickets } from "./store/view";
import { card, cardForYou, mono } from "./ui";
import type { Question } from "./wire";

/** One question: a click on an option answers it, or the user types an answer of their own */
export function QuestionCard(props: { question: Question }): JSX.Element {
  let element: HTMLDivElement | null = null;
  const isTarget = () => target() === props.question.id;
  onSettled(() => {
    if (isTarget()) {
      element?.scrollIntoView({ block: "nearest" });
    }
  });
  return (
    <div
      class={[props.question.passed === null ? cardForYou : card, { [pointedAt]: isTarget() }]}
      id={props.question.id}
      ref={(made) => {
        element = made;
      }}
    >
      <QuestionTop question={props.question} />
      <Asked question={props.question} />
      <QuestionOptions
        question={props.question}
        onPick={(choice) => {
          void answer(props.question.id, choice);
        }}
      />
      <PassOn question={props.question} />
      <Show when={props.question.example}>
        <pre class={example}>{props.question.example}</pre>
      </Show>
      <Show when={props.question.because}>
        <Because question={props.question} />
      </Show>
      <Show when={past() === null}>
        <OwnAnswer id={props.question.id} />
      </Show>
      <div class={mono}>{whatWaits(props.question.ticket, tickets())}</div>
    </div>
  );
}
