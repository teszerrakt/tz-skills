import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { judgeId } from "./findings-judge";
import { stepText, stepTones } from "./model/tickets";
import type { Ticket } from "./model/tickets";
import { seeReview, steps } from "./story-steps.css";
import { btnQuiet, Icon, Label, Segments } from "./ui";

/** How far the ticket is, with the way to its last review */
export function StorySteps(props: { ticket: Ticket }): JSX.Element {
  const text = () => stepText(props.ticket);
  return (
    <div class={steps}>
      <Label icon="steps">{text() === "" ? "Steps" : text()}</Label>
      <Segments tones={stepTones(props.ticket)} review={props.ticket.review?.tone} tall />
      <Show when={props.ticket.review}>
        {(review) => (
          <Button
            class={[btnQuiet, seeReview]}
            onClick={() => {
              const id = CSS.escape(judgeId(props.ticket.id, review().by));
              document
                .querySelector(`#${id}`)
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <Icon name="alert" />
            See what {review().by} found
          </Button>
        )}
      </Show>
    </div>
  );
}
