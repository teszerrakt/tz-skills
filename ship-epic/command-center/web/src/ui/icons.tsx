import type { JSX } from "@solidjs/web";
import { iconFixed } from "./looks.css";

const ICONS = {
  monitor: () => (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  user: () => (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
    </>
  ),
  inbox: () => (
    <>
      <path d="M3 13l3-8h12l3 8v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      <path d="M3 13h5l1.5 3h5L16 13h5" />
    </>
  ),
  list: () => (
    <path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8" />
  ),
  box: () => (
    <>
      <path d="M3 8l9-5 9 5v8l-9 5-9-5z" />
      <path d="M3 8l9 5 9-5M12 13v8" />
    </>
  ),
  order: () => <path d="M4 6h16M4 12h10M4 18h6" />,
  clock: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  cpu: () => (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
    </>
  ),
  check: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </>
  ),
  pulse: () => <path d="M3 12h4l3-8 4 16 3-8h4" />,
  ask: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" />
    </>
  ),
  pause: () => (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 9v6M14 9v6" />
    </>
  ),
  alert: () => (
    <>
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  pr: () => (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M6 8.5v7M18 15.5V10a3 3 0 0 0-3-3h-3" />
    </>
  ),
  pencil: () => <path d="M4 20l1-4L16 5l3 3L8 19z" />,
  back: () => <path d="M19 12H5M11 6l-6 6 6 6" />,
  down: () => <path d="M6 9l6 6 6-6" />,
  tick: () => <path d="M5 12.5l4.5 4.5L19 7.5" />,
  up: () => <path d="M12 19V5M6 11l6-6 6 6" />,
  steps: () => <path d="M4 18h4v-4h4v-4h4V6h4" />,
  link: () => (
    <path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4" />
  ),
} satisfies Record<string, () => JSX.Element>;

/** The name of an icon in the page's set */
export type IconName = keyof typeof ICONS;

const SIZES = { small: 13, text: 14, label: 15, large: 16 };

/** A 24px line icon. It never shrinks, and screen readers skip it */
export function Icon(props: { name: IconName; size?: keyof typeof SIZES }): JSX.Element {
  const size = () => SIZES[props.size ?? "text"];
  return (
    <svg
      width={size()}
      height={size()}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      class={iconFixed}
      aria-hidden="true"
    >
      {ICONS[props.name]()}
    </svg>
  );
}
