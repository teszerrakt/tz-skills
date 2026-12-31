import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { pass, passButton, passText, typed } from "./inbox-answer.css";
import { letter } from "./model/questions";
import { clearDraft, draft } from "./store/drafts";
import { post } from "./store/live";
import { showAnswered, showNext } from "./store/view";
import { btn, btnInk, btnMain, DraftBox, small } from "./ui";
import type { Question } from "./wire";

/** Sends a picked option with the typed note, or the typed text alone */
export async function answer(id: string, choice: string): Promise<void> {
  const note = draft(id).trim();
  if (choice === "" && note === "") {
    return;
  }
  if (await post(`/api/questions/${id}/answer`, { choice, note })) {
    clearDraft(id);
    showAnswered(id);
  }
}

async function passOn(id: string): Promise<void> {
  if (await post(`/api/questions/${id}/pass`, {})) {
    showNext(id);
  }
}

/** Leaves the question to the role that owns its answer */
export function PassOn(props: { question: Question }): JSX.Element {
  const isRecommended = () => props.question.recommended === props.question.options.length;
  return (
    <Show when={props.question.owner !== "" && props.question.passed === null}>
      <div class={pass}>
        <Button
          class={[isRecommended() ? btnMain : btn, passButton]}
          onClick={() => {
            void passOn(props.question.id);
          }}
        >
          {letter(props.question.options.length)} · Ask stakeholder
        </Button>
        <span class={[passText, small]}>
          Leaves it open until the {props.question.owner} answers. The other tickets go on.
        </span>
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
        placeholder="Your own answer, or a note"
        onSubmit={send}
      />
      <Button class={btnInk} disabled={draft(props.id).trim() === ""} onClick={send}>
        Send
      </Button>
    </div>
  );
}
