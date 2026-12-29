// How a tab bar's lens, or a segmented control's, gives as it moves, as iOS
// 26.1's do. Traced off UIKit's own lenses, a frame at a time, over drags
// slow and fast, past both ends and back and forth, and taps held, quick and
// in a run. One rule draws them all to within about a fiftieth of a tab bar
// lens's size, and a fortieth of a segment's: it's stretched by its
// acceleration, not its speed, so it gives as it sets off, rebounds once it
// stops, and is still while it glides.
//
// The way matters as well as the rate. Moved to the right it widens as it
// sets off and narrows as it stops; moved to the left, the reverse. A tab
// bar's, pressed onto another tab from rest, is first knocked the other way,
// by as much as it has to go. Sent on again while it's lifted, it isn't.

import { follow } from "./spring";

/** How one kind of lens gives. */
export interface Give {
  /** How its shape follows its velocity: a spring's stiffness and damping. */
  stiffness: number;
  damping: number;
  /** How far behind it is, in seconds. */
  lag: number;
  /** The stretch for each px a second. */
  gain: number;
  /** The most it stretches. It nears this and never reaches it. */
  most: number;
  /** How much it flattens as it widens: by this much of the stretch, and of its square. */
  flattens: readonly [number, number];
  /** How far it leans back from the way it's pulled, as a share of its width. */
  leans: number;
}

export const TAB_GIVE: Give = { stiffness: 109, damping: 8.24, lag: 0.356, gain: 9e-5, most: 0.189, flattens: [1.37, 2.43], leans: 0.195 };
// A segment's lens is shorter, and gives a little less.
export const SEGMENT_GIVE: Give = { stiffness: 116, damping: 7.27, lag: 0.266, gain: 6.56e-5, most: 0.171, flattens: [1.08, 0.59], leans: 0.201 };

// The knock from a press: the same, but the stretch is for each px it has to
// go, and it takes some of the spring's speed as well as its place.
const KNOCK_STIFFNESS = 210;
const KNOCK_DAMPING = 13.6;
const KNOCK_LAG = 0.0386;
const KNOCK_GAIN = -2.36e-4;
const KNOCK_SPEED = -0.317 / Math.sqrt(KNOCK_STIFFNESS);

// The longest step the springs are worked out over, in seconds.
const STEP = 1 / 240;

export interface Jelly {
  /** Gives as the lens moves from here on, until it's at rest. */
  start(): void;
  /** Knocked by a press that sends it `distance` px. */
  knock(distance: number): void;
  /** Back to its own shape at once. */
  stop(): void;
  /** Its shape now: its scale each way, and how far it leans, as a share of its width. */
  shape(): { x: number; y: number; lean: number };
}

/** A lens's jelly, given its velocity in px a second. `paint` is called for each frame it moves on. */
export function createJelly(velocity: () => number, paint: () => void, give: Give = TAB_GIVE): Jelly {
  // The lens's velocity, smoothed; what follows that on a spring; and how
  // fast it follows, which is the stretch. Following a velocity, its rate is
  // the acceleration's, with nothing differentiated.
  let speed = 0;
  let trail = 0;
  let stretch = 0;
  let before = 0;
  // A knock dying away, what follows it, and how fast.
  let push = 0;
  let bump = 0;
  let bumping = 0;

  const still = () => {
    speed = trail = stretch = before = push = bump = bumping = 0;
  };
  const step = (dt: number): boolean => {
    if (!dt) return true;
    const now = velocity();
    const steps = Math.max(1, Math.ceil(dt / STEP));
    const h = dt / steps;
    const smooth = 1 - Math.exp(-h / give.lag);
    const fade = Math.exp(-h / KNOCK_LAG);
    let rate = 0;
    for (let i = 1; i <= steps; i++) {
      speed += ((before + ((now - before) * i) / steps) * give.gain - speed) * smooth;
      rate = give.stiffness * (speed - trail) - give.damping * stretch;
      stretch += rate * h;
      trail += stretch * h;
      push *= fade;
      bumping += (KNOCK_STIFFNESS * (push - bump) - KNOCK_DAMPING * bumping) * h;
      bump += bumping * h;
    }
    before = now;
    const moving =
      Math.abs(now) > 1 || Math.abs(stretch) + Math.abs(bump) + Math.abs(push) > 5e-4 || Math.abs(rate) + Math.abs(bumping) > 0.01;
    if (!moving) still();
    paint();
    return moving;
  };
  const following = follow(step);

  return {
    start: () => following.start(),
    knock(distance) {
      push += (distance * KNOCK_GAIN) / KNOCK_LAG;
      following.start();
    },
    stop() {
      following.stop();
      still();
    },
    shape() {
      const s = give.most * Math.tanh((stretch + bump + KNOCK_SPEED * bumping) / give.most);
      return { x: 1 + s, y: 1 - give.flattens[0] * s - give.flattens[1] * s * s, lean: -give.leans * s };
    },
  };
}
