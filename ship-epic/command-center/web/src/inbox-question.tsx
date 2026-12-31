import { createEffect, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { answer, OwnAnswer, PassOn } from "./inbox-answer";
import { QuestionOptions } from "./inbox-options";
import { Asked, Behind, Recommendation } from "./inbox-question-parts";
import { answers, example } from "./inbox.css";
import { ClosedQuestion } from "./inbox-closed";
import { openQuestion, past, target } from "./store/view";
import { arriving, card, cardForYou } from "./ui";
import type { Question } from "./wire";

function Answers(props: { question: Question }): JSX.Element {
  return (
    <>
      <div class={answers}>
        <Recommendation question={props.question} />
        <QuestionOptions
          question={props.question}
          onPick={(choice) => {
            void answer(props.question.id, choice);
          }}
        />
      </div>
      <Show when={past() === null}>
        <PassOn question={props.question} />
        <OwnAnswer id={props.question.id} />
      </Show>
    </>
  );
}

/** One question: a click on an option answers it, or the user types an answer of their own */
function OpenQuestion(props: { question: Question }): JSX.Element {
  let element: HTMLElement | null = null;
  createEffect(
    () => target() === props.question.id,
    (isTarget) => {
      if (isTarget) {
        // After the frame in which a change of tab scrolls to the top
        requestAnimationFrame(() => {
          element?.scrollIntoView({ block: "start" });
        });
      }
    },
  );
  return (
    <article
      class={[props.question.passed === null ? cardForYou : card, arriving]}
      id={props.question.id}
      ref={(made) => {
        element = made;
      }}
    >
      <Asked question={props.question} />
      <Show when={props.question.example}>
        <pre class={example}>{props.question.example}</pre>
      </Show>
      <Answers question={props.question} />
      <Behind question={props.question} />
    </article>
  );
}

/** Only one question is open at a time, so what waits behind it stays in sight */
export function QuestionCard(props: { question: Question }): JSX.Element {
  return (
    <Show
      when={openQuestion() === props.question.id}
      fallback={<ClosedQuestion question={props.question} />}
    >
      <OpenQuestion question={props.question} />
    </Show>
  );
}
