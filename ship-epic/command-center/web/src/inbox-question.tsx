import { onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { answer, OwnAnswer } from "./inbox-answer";
import { QuestionOptions, QuestionTop } from "./inbox-question-parts";
import { because, example, pointedAt, question as questionText } from "./inbox.css";
import { whatWaits } from "./model/waits";
import { past, target, tickets } from "./store/view";
import { cardForYou, mono } from "./ui";
import type { Question } from "./wire";

/** One question: a click on an option answers it, or the user types an answer of their own */
export function QuestionCard(props: { question: Question }): JSX.Element {
  let card: HTMLDivElement | null = null;
  const isTarget = () => target() === props.question.id;
  onSettled(() => {
    if (isTarget()) {
      card?.scrollIntoView({ block: "nearest" });
    }
  });
  return (
    <div
      class={[cardForYou, { [pointedAt]: isTarget() }]}
      id={props.question.id}
      ref={(element) => {
        card = element;
      }}
    >
      <QuestionTop question={props.question} />
      <div class={questionText}>{props.question.question}</div>
      <QuestionOptions
        question={props.question}
        onPick={(choice) => {
          void answer(props.question.id, choice);
        }}
      />
      <Show when={props.question.example}>
        <pre class={example}>{props.question.example}</pre>
      </Show>
      <Show when={props.question.because}>
        <div class={because}>Asked because: {props.question.because}</div>
      </Show>
      <Show when={past() === null}>
        <OwnAnswer id={props.question.id} />
      </Show>
      <div class={mono}>{whatWaits(props.question.ticket, tickets())}</div>
    </div>
  );
}
