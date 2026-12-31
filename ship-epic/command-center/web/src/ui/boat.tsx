import type { JSX } from "@solidjs/web";
import { boat, jib, sea, waves } from "./boat.css";

/** The window icon's sailboat, on a 24px square */
function Hull(): JSX.Element {
  return (
    <>
      <path d="M11 3v12.2H4.6a.7.7 0 0 1-.6-1L9.7 2.7c.3-.7 1.3-.5 1.3.3z" />
      <path class={jib} d="M13 6.8c0-.8 1-1 1.4-.4l5.2 7.7a.7.7 0 0 1-.6 1.1h-6z" />
      <path d="M2.8 17.2h18.4c.7 0 1 .7.7 1.2l-1.2 1.8a2.3 2.3 0 0 1-1.9 1H5.2a2.3 2.3 0 0 1-1.9-1l-1.2-1.8c-.3-.5 0-1.2.7-1.2z" />
    </>
  );
}

/** The page's own mark. Words always stand beside it, so screen readers skip it */
export function Boat(props: { size: number }): JSX.Element {
  return (
    <svg class={boat} width={props.size} height={props.size} viewBox="0 0 24 24" aria-hidden="true">
      <Hull />
    </svg>
  );
}

/** The boat on calm water, for a view with nothing in it */
export function CalmSea(): JSX.Element {
  return (
    <svg class={[boat, sea]} viewBox="0 0 176 92" aria-hidden="true">
      <g transform="translate(52 0) scale(3)">
        <Hull />
      </g>
      <path
        class={waves}
        d="M4 74q9-7 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0M40 87q9-7 18 0t18 0t18 0t18 0t18 0"
      />
    </svg>
  );
}
