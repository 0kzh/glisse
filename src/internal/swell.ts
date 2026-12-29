// How a whole tab bar answers a press, as iOS 26.1's does: it grows, and a
// drag stretches it a little along its way and pulls it after the finger, so
// a lens at the bar's end keeps the end of the bar inside it. Traced off
// UIKit's own bar, a frame at a time.

import { stretches } from "./press";
import { createSpring, prefersReducedMotion, together } from "./spring";

// How many px its longer side grows.
const GROW = 14.25;
const PRESS = [408, 25.7] as const;
const RELEASE = [327, 21.2] as const;
const LEAN = [378, 25.1] as const;
// How far it's pulled, for each px of a drag, and for each px past its end.
const ALONG = 0.0083;
const PAST = 0.0243;
const ACROSS = 0.0064;
// The furthest past its end, and above or below it, that a finger can go on
// an iPhone's screen or was traced: a mouse goes further and pulls no more.
const FURTHEST = 64;
const HIGHEST = 168;
// How much it stretches for each px it's pulled, along itself and across.
const STRETCH_X = 0.0033;
const STRETCH_Y = 0.0145;

export interface Swell {
  press(): void;
  /** Pulled by a drag this far from where it was pressed, and this far past the bar's end: below nothing on its left. */
  pull(dx: number, dy: number, past: number): void;
  release(instant?: boolean): void;
  stop(): void;
}

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

export function createSwell(bar: HTMLElement): Swell {
  const now = { amount: 0, x: 0, y: 0 };
  let size = 1;
  let pulls = true;
  let held = false;
  // The page's own scale and translate, which it's drawn on top of, and what
  // the page had set on the bar itself, to be put back.
  let base: { scale: number[]; translate: string[]; own: [string, string] } | null = null;

  const paint = () => {
    if (!base) return;
    if (!held && !now.amount && !now.x && !now.y) return clear();
    const grown = 1 + (GROW / size) * now.amount;
    const stretch = 1 + STRETCH_X * Math.abs(now.x) - STRETCH_Y * Math.abs(now.y);
    const [sx, sy] = base.scale as [number, number];
    const [tx, ty] = base.translate as [string, string];
    bar.style.scale = `${sx * grown * stretch} ${(sy * grown) / stretch}`;
    bar.style.translate = `calc(${tx} + ${now.x}px) calc(${ty} + ${now.y}px)`;
  };
  const clear = () => {
    if (!base) return;
    [bar.style.scale, bar.style.translate] = base.own;
    base = null;
  };

  const draw = together(paint);
  const spring = (key: keyof typeof now, [stiffness, damping]: readonly [number, number]) =>
    createSpring(0, stiffness, damping, (value) => {
      now[key] = value;
      draw();
    });
  const amount = spring("amount", PRESS);
  const x = spring("x", LEAN);
  const y = spring("y", LEAN);

  return {
    press() {
      if (prefersReducedMotion()) return;
      if (!base) {
        const { scale, translate } = getComputedStyle(bar);
        const [sx = 1, sy = sx] = (scale || "").split(" ").map(parseFloat).filter(Number.isFinite);
        const [tx = "0px", ty = "0px"] = translate && translate !== "none" ? translate.split(" ") : [];
        base = { scale: [sx, sy], translate: [tx, ty], own: [bar.style.scale, bar.style.translate] };
      }
      held = true;
      size = Math.max(bar.offsetWidth, bar.offsetHeight, 1);
      pulls = stretches(bar);
      amount.tune(...PRESS);
      amount.set(1);
    },
    pull(dx, dy, past) {
      if (!base || !pulls) return;
      x.set(ALONG * within(dx, size + FURTHEST) + PAST * within(past, FURTHEST));
      y.set(ACROSS * within(dy, HIGHEST));
    },
    release(instant) {
      held = false;
      if (!base) return;
      amount.tune(...RELEASE);
      amount.set(0, instant);
      x.set(0, instant);
      y.set(0, instant);
    },
    stop() {
      for (const each of [amount, x, y]) each.stop();
      clear();
    },
  };
}
