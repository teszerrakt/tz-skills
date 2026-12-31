import type { JSX } from "@solidjs/web";
import { LINE, SOLID } from "./icon-shapes";
import { iconFixed, whenIdle, whenPicked } from "./looks.css";

const SIZES = { small: 14, text: 16, label: 18, large: 20, tab: 24 };

/** The names a control or a link can use */
type IconName = keyof typeof LINE;
/** The names a state can use */
export type MarkName = keyof typeof SOLID;
/** The names of what can be picked, which exist both ways */
export type PickName = IconName & MarkName;
type Size = keyof typeof SIZES;

/** It never shrinks, and screen readers skip it */
function Shape(props: { path: string; size?: Size; class?: string }): JSX.Element {
  const size = () => SIZES[props.size ?? "text"];
  return (
    <svg
      width={size()}
      height={size()}
      viewBox="0 0 256 256"
      fill="currentColor"
      class={[iconFixed, props.class]}
      aria-hidden="true"
    >
      <path d={props.path} />
    </svg>
  );
}

/** An outline, for what can be pressed */
export function Icon(props: { name: IconName; size?: Size }): JSX.Element {
  return <Shape path={LINE[props.name]} size={props.size} />;
}

/** A filled shape, for a state */
export function Mark(props: { name: MarkName; size?: Size }): JSX.Element {
  return <Shape path={SOLID[props.name]} size={props.size} />;
}

/** An outline that fills once the control around it is picked */
export function PickIcon(props: { name: PickName; size?: Size }): JSX.Element {
  return (
    <>
      <Shape path={LINE[props.name]} size={props.size} class={whenIdle} />
      <Shape path={SOLID[props.name]} size={props.size} class={whenPicked} />
    </>
  );
}
