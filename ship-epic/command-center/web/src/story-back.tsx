import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { showTicket } from "./store/view";
import { back } from "./story.css";
import { btn, Icon } from "./ui";

/** Uncovers the tab the story was opened over */
export function Back(): JSX.Element {
  return (
    <Button
      class={[btn, back]}
      onClick={() => {
        showTicket("");
      }}
    >
      <Icon name="back" size="text" />
      Back
    </Button>
  );
}
