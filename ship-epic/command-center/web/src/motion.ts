const SAMPLES = 32;
/** How many times over the spring settles inside its duration */
const STIFFNESS = 9.5;
const DIGITS = 3;
/** 1 stops dead at the end, and less swings past it */
const LIVELY = 0.82;

function reach(damping: number, time: number): number {
  const pull = STIFFNESS * time;
  if (damping >= 1) {
    return 1 - (1 + pull) * Math.exp(-pull);
  }
  const swing = Math.sqrt(1 - damping ** 2);
  const wave = Math.cos(swing * pull) + (damping / swing) * Math.sin(swing * pull);
  return 1 - Math.exp(-damping * pull) * wave;
}

/** CSS has no spring of its own, so its curve is drawn point by point */
function spring(damping: number): string {
  const points = Array.from({ length: SAMPLES }, (_, index) =>
    reach(damping, index / SAMPLES).toFixed(DIGITS),
  );
  return `linear(${points.join(", ")}, 1)`;
}

/** Settles without passing its end: panels, popovers, a released press */
export const SETTLE = `380ms ${spring(1)}`;
/** Passes its end by a hair: what slides from one place to the next */
export const GLIDE = `460ms ${spring(LIVELY)}`;
/** A change of colour under the pointer */
export const TINT = "140ms ease-out";
