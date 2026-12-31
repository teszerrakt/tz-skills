import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { judgeId } from "./findings-judge";
import { stepText, stepTones } from "./model/steps";
import type { Ticket } from "./model/tickets";
import { seeReview } from "./story-steps.css";
import { btnInline, label, Segments, stack } from "./ui";

/** How far the ticket is, with the way to its last review */
export function StorySteps(props: { ticket: Ticket }): JSX.Element {
  const text = () => {
    const words = stepText(props.ticket);
    return words.charAt(0).toUpperCase() + words.slice(1);
  };
  return (
    <div class={stack}>
      <h2 class={label}>{text() === "" ? "No step yet" : text()}</h2>
      <Segments tones={stepTones(props.ticket)} review={props.ticket.review?.tone} />
      <Show when={props.ticket.review}>
        {(review) => (
          <Button
            class={[btnInline, seeReview]}
            onClick={() => {
              const id = CSS.escape(judgeId(props.ticket.id, review().by));
              const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
              document
                .querySelector(`#${id}`)
                ?.scrollIntoView({ behavior: isStill ? "auto" : "smooth", block: "start" });
            }}
          >
            See what {review().by} found
          </Button>
        )}
      </Show>
    </div>
  );
}
