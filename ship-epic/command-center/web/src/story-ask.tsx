import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { forUser } from "./model/questions";
import { shown, showQuestion } from "./store/view";
import { ask, askButton, askText } from "./story.css";
import { btnMain, WholeIds } from "./ui";

/** The question that stops the ticket, with the way to answer it */
export function OpenAsk(props: { ticket: string }): JSX.Element {
  const question = () => {
    const state = shown();
    return state === undefined
      ? undefined
      : forUser(state).find((asked) => asked.ticket === props.ticket);
  };
  return (
    <Show when={question()}>
      {(asked) => (
        <div class={ask}>
          <span class={askText}>
            <WholeIds text={asked().question} />
          </span>
          <Button
            class={[btnMain, askButton]}
            onClick={() => {
              showQuestion(asked().id);
            }}
          >
            Answer
          </Button>
        </div>
      )}
    </Show>
  );
}
