import type { JSX } from "@solidjs/web";
import type { Ticket } from "./model/tickets";
import { StoryEvents } from "./story-events";
import { StoryFindings } from "./story-findings";
import { StoryHead } from "./story-head";
import { StorySteps } from "./story-steps";
import { Back } from "./story-back";
import { arriving, card } from "./ui";
import type { State } from "./wire";

/** One ticket from start to finish: its session, its steps, its findings, and everything that happened */
export function Story(props: { ticket: Ticket; state: State }): JSX.Element {
  const id = () => props.ticket.id;
  return (
    <>
      <Back />
      <div class={[card, arriving]}>
        <StoryHead ticket={props.ticket} session={props.state.sessions[id()]} />
        <StorySteps ticket={props.ticket} />
        <StoryFindings ticket={id()} state={props.state} />
        <StoryEvents events={props.state.events[id()] ?? []} />
      </div>
    </>
  );
}
