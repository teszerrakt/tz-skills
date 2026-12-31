import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { pass, passText, typed } from "./inbox-answer.css";
import { letter } from "./model/questions";
import { clearDraft, draft } from "./store/drafts";
import { post } from "./store/live";
import { btn, btnMain, DraftBox, Icon } from "./ui";
import type { Question } from "./wire";

/** Sends a picked option with the typed note, or the typed text alone */
export async function answer(id: string, choice: string): Promise<void> {
  const note = draft(id).trim();
  if (choice === "" && note === "") {
    return;
  }
  if (await post(`/api/questions/${id}/answer`, { choice, note })) {
    clearDraft(id);
  }
}

/** Leaves the question to the role that owns its answer */
export function PassOn(props: { question: Question }): JSX.Element {
  const isRecommended = () => props.question.recommended === props.question.options.length;
  return (
    <Show when={props.question.owner !== "" && props.question.passed === null}>
      <div class={pass}>
        <Button
          class={isRecommended() ? btnMain : btn}
          onClick={() => {
            void post(`/api/questions/${props.question.id}/pass`, {});
          }}
        >
          {letter(props.question.options.length)} · Ask the {props.question.owner}
          {isRecommended() ? " · recommended" : ""}
        </Button>
        <span class={passText}>Leaves this open until they answer. The other tickets go on.</span>
      </div>
    </Show>
  );
}

/** Where the user types an answer of their own */
export function OwnAnswer(props: { id: string }): JSX.Element {
  const send = () => {
    void answer(props.id, "");
  };
  return (
    <div class={typed}>
      <DraftBox
        name={props.id}
        label="Your own answer or a note"
        placeholder="Type your own answer, or a note to go with your pick"
        onSubmit={send}
      />
      <Button class={btnMain} onClick={send}>
        <Icon name="up" size="large" />
        Send text
      </Button>
    </div>
  );
}
