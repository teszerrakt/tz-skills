import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { typed } from "./inbox-answer.css";
import { clearDraft, draft } from "./store/drafts";
import { post } from "./store/live";
import { btnMain, DraftBox, Icon } from "./ui";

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
