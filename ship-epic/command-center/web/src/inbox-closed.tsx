import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { closed, closedMark, closedQuestion, closedText } from "./inbox.css";
import { Asker, Waiting } from "./inbox-question-parts";
import { showQuestion } from "./store/view";
import { facts, Icon, small, WholeIds } from "./ui";
import type { Question } from "./wire";

/** One line of a question that waits its turn */
export function ClosedQuestion(props: { question: Question }): JSX.Element {
  return (
    <Button
      class={closed}
      aria-expanded={false}
      onClick={() => {
        showQuestion(props.question.id);
      }}
    >
      <span class={closedText}>
        <span class={closedQuestion}>
          <WholeIds text={props.question.question} />
        </span>
        <span class={[facts, small]}>
          <Asker question={props.question} />
          <Waiting question={props.question} />
        </span>
      </span>
      <span class={closedMark}>
        <Icon name="down" size="text" />
      </span>
    </Button>
  );
}
