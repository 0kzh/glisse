// The engine shared by TabBar and SegmentedControl: a row of choices with one
// selected, under a selection that springs between them, follows a drag, and
// lifts into a lens while held. The two differ in what choosing means (a tab
// bar navigates; a segmented control picks a value), and so in their roles,
// and in how they look, which styles.css sets by their class.

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type ElementType,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type JSX,
  type ReactNode,
  type RefAttributes,
} from "react";

import { useControllable } from "./controllable";
import { cx } from "./cx";
import { held } from "./hold";
import { createJelly, SEGMENT_GIVE, TAB_GIVE } from "./jelly";
import { useLayout } from "./layout";
import { createBackdropLens, createLens, quiet, understudy, unseen, type LensOptions } from "./lens";
import { kindOf, refractSelection, refractsBackdrop, rehearsing, useRefraction } from "./refraction";
import { createSpring, prefersReducedMotion, together } from "./spring";
import { createSwell } from "./swell";

/** One choice: a tab bar's tab, which may have an icon or a link, or a segment. */
export interface SegmentItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  href?: string;
}

export interface SegmentsProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  kind: "tab-bar" | "segmented";
  items: SegmentItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  link?: ElementType;
}

interface Parts {
  bar: HTMLElement;
  glass: HTMLElement;
  /** A segmented control's thumb, under the labels. A tab bar has none. */
  thumb: HTMLElement | null;
  labels: HTMLElement;
  lensed: HTMLElement;
  lens: HTMLElement;
  tint: HTMLElement;
  row: HTMLElement;
}

interface Controller {
  setActive(index: number): void;
  /** Draws the selection as it's held, this far lifted. */
  hold(amount: number): void;
  destroy(): void;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
// How far the lens lifts before it drops under the labels on a light page.
const UNDER = 0.5;
// The lens slides and lifts as iOS 26.1's does, by springs fitted to UIKit's
// own, traced a frame at a time: softly to a tab, a little past it and back,
// and close behind a drag. A segmented control's are a tab bar's.
const REST = [240, 26, 627, 49.5] as const;
const DRAG = [876, 48.1, 627, 49.5] as const;
// Dragged past its end, a segmented control's lens goes on as if on a rubber
// band: for each px, this much at first, and never this far in all.
const BAND = 0.55;
const FURTHEST = 12;
// Let go of, the lens stays lifted until it has slowed to this, in px
// a second, and for this long, in ms, after its press, however quick the tap.
const SLOW = 150;
const LIFTED = 250;

// Lifted, the selection is a lens over the labels, bending them at its rim
// as iOS 26.1's tab bar lens does, by the numbers UIKit gives it, each a
// share of its 70pt: the labels pulled in 17.5pt at the edge, over 11.2pt,
// and split into colours. The split is twice iOS's, a nineteenth of the lens:
// iOS blends seven colours, and three as close wash out. The labels are ink
// (see lens.ts), so black and white labels split too. The light on its rim
// lifts and settles with it, as iOS's does: gone by the time the lens is the
// selection's size again. --lg-tab-bend overrides the strength,
// --lg-tab-dispersion the split.
const LENS: LensOptions = {
  strength: 0.5,
  strengthProperty: "--lg-tab-bend",
  dispersion: 2.1,
  dispersionProperty: "--lg-tab-dispersion",
  curves: [[17.5 / 70, 11.2 / 70]],
  depth: 0,
  dome: 0,
  splay: 1,
  ink: true,
  blur: 0.6,
  lightLifts: true,
};

// How the lens splits the colours of what's behind it, along its rim. UIKit
// has its split a nineteenth of the lens, and what comes out, worked out for
// each pixel of it from stripes behind it, is red twice that from blue at the
// rim, and nothing a fifth of the lens in. That's the seven colours 0.585 of
// it apart.
const FRINGE = [0.585 / 19, 1 / 5] as const;

// What's behind the lens, the bar's glass and the page, it bends with two
// curves at once, as iOS's does: pulled in 17.5pt over the outermost 7, and
// pushed out 9pt over 36. Between them the page shows in a band inside its
// top and bottom, where the lens stands past the bar. It never reaches past
// the lens, which is all a browser gives it to bend. What it bends stays as
// sharp as iOS's: an edge in that band is under a px wide.
const BEHIND: LensOptions = {
  strength: (2 * (17.5 - 9)) / 70,
  dispersion: 1,
  fringe: FRINGE,
  curves: [
    [17.5 / 70, 7 / 70],
    [-9 / 70, 36 / 70],
  ],
  depth: 0,
  dome: 0,
  splay: 1,
  blur: 0.28,
};

// A segmented control's lens bends its labels just as far in px, being 44pt
// tall where a tab bar's is 70: as UIKit has it, again with twice its split.
// --lg-segment-bend overrides the strength.
const SEGMENT_LENS: LensOptions = {
  ...LENS,
  strength: 35 / 44,
  strengthProperty: "--lg-segment-bend",
  dispersion: 1.32,
  dispersionProperty: undefined,
  curves: [[17.5 / 44, 11.2 / 44]],
};

// And what's behind it, as a tab bar's does.
const BEHIND_SEGMENT: LensOptions = {
  ...BEHIND,
  strength: (2 * (17.5 - 9)) / 44,
  curves: [
    [17.5 / 44, 7 / 44],
    [-9 / 44, 36 / 44],
  ],
};

function attach(
  { bar, glass, thumb, labels, lensed, lens, tint, row }: Parts,
  select: (index: number) => void,
  ahead = true,
): Controller {
  const tabs = [...labels.querySelectorAll<HTMLElement>(".lg-tab")];
  let slot = 0;
  // The selection's size and its gap from its slot's edges, --lg-thumb-inset.
  let width = 0;
  let height = 0;
  let inset = 0;
  let padding = 0;
  let growX = 16;
  let growY = 12;
  let active = -1;
  let shown = false;
  let settleFrame = 0;
  // A segmented control has a thumb, and a tab bar none. Both lenses give as
  // they move, but only a tab bar gives as a whole under a press.
  const segmented = !!thumb;
  const swell = segmented ? null : createSwell(bar);
  let gesture: { id: number; x: number; y: number; anchor: number; carries: boolean; moved: boolean; box: DOMRect; scale: number; at: number } | null = null;
  const state = { x: 0, lift: 0 };
  // Whether the lens, let go of, has yet to land.
  let landing = false;
  // Through the lifted lens, the labels in full colour stand in for the tint,
  // refracted; at rest the tint shows the selected label.
  const refraction = createLens(lens, lensed, segmented ? SEGMENT_LENS : LENS, labels);
  // The lifted lens also bends what's behind it, the bar's glass and the
  // page, where the browser can.
  const backdrop = refractsBackdrop() ? createBackdropLens(lens, segmented ? BEHIND_SEGMENT : BEHIND) : null;
  let lensing = false;

  // Whether the selection is off the selected tab (data-away). Over it,
  // lifted or not, the selection draws that tab's label: the tint at rest,
  // the lens's copy when lifted. The tab's own label then hides, as drawn
  // twice the two land a fraction of a pixel apart and fringe each other.
  const mark = () => bar.toggleAttribute("data-away", active < 0 || Math.abs(state.x - active * slot) > 0.5);

  const measure = () => {
    const style = getComputedStyle(bar);
    padding = parseFloat(style.paddingLeft) || 0;
    slot = (bar.clientWidth - padding - (parseFloat(style.paddingRight) || 0)) / tabs.length;
    inset = parseFloat(style.getPropertyValue("--lg-thumb-inset")) || 0;
    width = slot - 2 * inset;
    height = lens.offsetHeight;
    growX = parseFloat(style.getPropertyValue("--lg-lens-grow-x")) || 0;
    growY = parseFloat(style.getPropertyValue("--lg-lens-grow-y")) || 0;
  };

  const paint = () => {
    const { lift } = state;
    const give = jelly.shape();
    const sx = (1 + (growX / width) * lift) * give.x;
    const sy = (1 + (growY / height) * lift) * give.y;
    const x = state.x + give.lean * (width + growX * lift);
    const transform = `translateX(${x}px) scale(${sx}, ${sy})`;
    lens.style.transform = tint.style.transform = transform;
    if (thumb) thumb.style.transform = transform;
    lens.style.setProperty("--lg-lift", String(clamp(lift, 0, 1)));
    lens.style.setProperty("--lg-lift-y", String(sy));
    // The tint's row of labels sits where the labels do, against the tint's
    // scale about its centre and its inset in its slot.
    row.style.transform = `scale(${1 / sx}, ${1 / sy}) translate(${-x + (sx - 1) * (inset + width / 2)}px, ${(sy - 1) * (inset + height / 2)}px)`;
    if (!gesture && !landing && lift < 0.01) delete bar.dataset.refracting;
    mark();
    if (lift > 0.01 !== lensing) {
      lensing = lift > 0.01;
      bar.toggleAttribute("data-lensing", lensing);
      refraction.setActive(lensing);
    }
    // The bend grows as the lens lifts and fades as it settles, so it never
    // switches on or off at a visible strength. On a light page the lens
    // changes over in steps (see styles.css): the selection's grey fades by
    // UNDER, then the lens drops under the labels and its fill and the bend
    // behind it grow from nothing.
    const amount = clamp(lift, 0, 1);
    const under = clamp((lift - UNDER) / (1 - UNDER), 0, 1);
    lens.style.setProperty("--lg-rest", String(clamp(1 - lift / UNDER, 0, 1)));
    lens.style.setProperty("--lg-under", String(under));
    bar.toggleAttribute("data-under", lift > UNDER);
    refraction.update(amount);
    backdrop?.update(under);
  };

  // The slide, the lift and the jelly move on the same frames, and are painted once for all of them.
  const draw = together(paint);
  const x = createSpring(0, REST[0], REST[1], (value) => {
    state.x = value;
    if (landing) land();
    draw();
  });
  const lift = createSpring(0, REST[2], REST[3], (value) => {
    state.lift = value;
    draw();
  });
  const jelly = createJelly(x.velocity, draw, segmented ? SEGMENT_GIVE : TAB_GIVE);
  // Whether the lens moves for a press or a drag, or was just let go of.
  let handled = false;

  const move = (target: number, lifted: boolean, instant = false) => {
    // Pressed, it slides to the tab as it would by itself. Dragged, it keeps up.
    const [slideStiffness, slideDamping, liftStiffness, liftDamping] = gesture?.moved ? DRAG : REST;
    x.tune(slideStiffness, slideDamping);
    lift.tune(liftStiffness, liftDamping);
    if (gesture) handled = true;
    // Let go, it gives into its slot too. Moved by a key or the page, it doesn't.
    if (instant) jelly.stop();
    else if (handled) jelly.start();
    if (!gesture) handled = false;
    x.set(target, instant);
    lift.set(lifted ? 1 : 0, instant);
  };

  // When the lens was last pressed, and what lands it once it has been lifted for long enough.
  let pressed = -Infinity;
  let timer = 0;
  const landed = () => Math.abs(x.velocity()) <= SLOW && performance.now() - pressed >= LIFTED;
  const land = () => {
    if (!landing || !landed()) return;
    landing = false;
    delete bar.dataset.lifted;
    lift.set(0);
  };

  const settle = (instant = false, chosen = true) => {
    // A new selection is marked before the next frame, so its label never
    // blinks out ahead of the selection.
    mark();
    if (gesture) return;
    const show = active >= 0;
    if (show) delete bar.dataset.hidden;
    else bar.dataset.hidden = "";
    if (show) {
      clearTimeout(timer);
      // Called off, as when the page scrolls instead, it settles at once.
      landing = chosen && (landing || handled) && !instant && shown && !prefersReducedMotion() && !landed();
      if (landing) timer = window.setTimeout(land, Math.max(0, pressed + LIFTED - performance.now()));
      bar.toggleAttribute("data-lifted", landing);
      move(active * slot, landing, instant || !shown);
    }
    shown = show;
  };

  // The pointer moves in the screen's pixels and the lens in the bar's own:
  // a zoomed or scaled bar's are larger or smaller.
  // A tab bar's lens goes past its end tabs until it's flush with the bar's
  // own end, and a segmented control's by a little less the further it's taken.
  const position = (event: PointerEvent) => {
    const last = slot * (tabs.length - 1);
    const at = gesture!.anchor + (event.clientX - gesture!.x) / gesture!.scale;
    if (!segmented) return clamp(at, -padding, last + padding);
    const within = clamp(at, 0, last);
    const past = at - within;
    return within + Math.sign(past) * FURTHEST * (1 - 1 / ((Math.abs(past) * BAND) / FURTHEST + 1));
  };

  const light = (event: PointerEvent, box: DOMRect, scale: number) => {
    const x = (event.clientX - box.left) / scale;
    glass.style.setProperty("--lg-x", `${clamp((x / (box.width / scale)) * 100, 0, 100)}%`);
    lens.style.setProperty("--lg-x", `${clamp(((x - padding - inset - state.x) / width) * 100, 0, 100)}%`);
  };

  // The segment pressed, which dims until it's let go of.
  let dimmed: HTMLElement | null = null;
  const dim = (tab: HTMLElement | null) => {
    if (dimmed) delete dimmed.dataset.pressed;
    dimmed = tab;
    if (tab) tab.dataset.pressed = "";
  };

  // The fingers down on a tab bar besides the one that has its lens. Each is
  // on a button of its own, as in iOS's: it dims its tab, and chooses it if
  // it's let go of there. A segmented control hears one finger at a time.
  const others = new Map<number, { index: number; box: DOMRect; scale: number }>();
  const forget = (id: number) => {
    const other = others.get(id);
    if (other) delete tabs[other.index]?.dataset.pressed;
    others.delete(id);
  };
  const forgetAll = () => [...others.keys()].forEach(forget);

  const release = () => {
    const old = gesture;
    gesture = null;
    dim(null);
    if (old?.carries) delete bar.dataset.lifted;
    delete lens.dataset.pressed;
    swell?.release();
    if (old && bar.hasPointerCapture(old.id)) bar.releasePointerCapture(old.id);
    return old;
  };

  let suppressClick = false;
  // Whether a press has just sent the lens to another segment, and it's yet to set off.
  let sent = false;

  const fit = () => {
    measure();
    // On a light page the lifted lens bends the bar behind it and takes a
    // brighter rim (data-light). Read on each hold: the page's theme can change.
    bar.toggleAttribute("data-light", parseFloat(getComputedStyle(lens).getPropertyValue("--lg-lens-shine")) < 0);
    backdrop?.refit();
  };

  const onPointerDown = (event: PointerEvent) => {
    const tab = (event.target as Element).closest<HTMLElement>(".lg-tab");
    if (event.button !== 0 || !tab || (gesture && segmented)) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // The first finger down is the only one, whatever became of the last ones.
    if (event.isPrimary) forgetAll();
    const box = bar.getBoundingClientRect();
    const scale = bar.offsetWidth && box.width ? box.width / bar.offsetWidth : 1;
    // A tab bar's lens goes to whichever tab is pressed, and can be dragged
    // from there. A segmented control's is held by its own segment alone:
    // another, pressed, is a button, and has the lens when it's let go of.
    const index = tabs.indexOf(tab);
    const carries = !segmented || index === active;
    // A button hears the first finger on it.
    if ([...others.values()].some((other) => other.index === index)) return;
    if (gesture) {
      if (gesture.anchor === index * slot) return;
      others.set(event.pointerId, { index, box, scale });
      tab.dataset.pressed = "";
      return;
    }
    cancelAnimationFrame(settleFrame);
    settleFrame = 0;
    fit();
    gesture = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      anchor: index * slot,
      carries,
      moved: false,
      box,
      scale,
      at: performance.now(),
    };
    suppressClick = false;
    if (!carries) return dim(tab);
    landing = false;
    bar.dataset.lifted = "";
    bar.dataset.refracting = "";
    delete bar.dataset.hidden;
    lens.dataset.pressed = "";
    light(event, box, gesture.scale);
    swell?.press();
    // Pressed onto another tab from rest, a tab bar's lens is knocked by it. Already lifted, it's only sent on.
    if (!segmented && shown && state.lift < 0.05 && !prefersReducedMotion()) jelly.knock(gesture.anchor - state.x);
    pressed = gesture.at;
    move(gesture.anchor, true, !shown);
    shown = true;
  };

  // Whether the pointer is still on the segment it pressed.
  const on = (event: PointerEvent, { anchor, box, scale }: { anchor: number; box: DOMRect; scale: number }) => {
    const along = (event.clientX - box.left) / scale - padding - anchor;
    return along >= 0 && along <= slot && near(event, box);
  };
  const near = (event: PointerEvent, box: DOMRect) => event.clientY >= box.top - 24 && event.clientY <= box.bottom + 24;

  const onPointerMove = (event: PointerEvent) => {
    const other = others.get(event.pointerId);
    if (other) return void tabs[other.index]?.toggleAttribute("data-pressed", on(event, { ...other, anchor: other.index * slot }));
    if (event.pointerId !== gesture?.id) return;
    if (!gesture.carries) return dim(on(event, gesture) ? tabs[gesture.anchor / slot]! : null);
    if (!gesture.moved && Math.abs(event.clientX - gesture.x) > 6) {
      gesture.moved = true;
      bar.setPointerCapture(event.pointerId);
    }
    if (gesture.moved) {
      move(position(event), true);
      const { x: from, y, box, scale } = gesture;
      const past = Math.max(0, event.clientX - box.right) + Math.min(0, event.clientX - box.left);
      swell?.pull((event.clientX - from) / scale, (event.clientY - y) / scale, past / scale);
    }
    light(event, gesture.box, gesture.scale);
  };

  const choose = (index: number) => {
    // Activate taps and drags at release, before settling. Waiting for the
    // browser's click briefly sends the lens back toward the old selection.
    suppressClick = true;
    // React may commit a controlled selection after the click handler. Use
    // its new value, or settle back if the consumer declines the change.
    cancelAnimationFrame(settleFrame);
    settleFrame = requestAnimationFrame(() => {
      settleFrame = 0;
      sent = false;
      settle();
    });
    tabs[index]?.click();
  };

  const onPointerEnd = (event: PointerEvent) => {
    const other = others.get(event.pointerId);
    if (other) {
      // The capture a touch gave its tab may go before the touch does.
      if (event.type === "lostpointercapture") return;
      forget(event.pointerId);
      // The lens goes there too, unless another finger has it.
      if (event.type === "pointerup" && on(event, { ...other, anchor: other.index * slot })) choose(other.index);
      return;
    }
    if (event.pointerId !== gesture?.id) return;
    // Touch implicitly captures the tab before a drag captures the bar. The
    // tab's bubbling capture-loss event is a handoff, not the end of the drag.
    if (event.type === "lostpointercapture" && event.target !== bar) return;
    const { carries, moved, anchor, box } = gesture;
    const index = carries ? clamp(Math.round(position(event) / slot), 0, tabs.length - 1) : Math.round(anchor / slot);
    // A drag selects wherever it leaves the lens, even released off the bar.
    // A tap only counts if it ends on the bar, as with a button.
    const chosen = event.type === "pointerup" && (moved || (carries ? near(event, box) : on(event, gesture)));
    release();
    if (chosen) {
      sent = !carries;
      choose(index);
    } else {
      // Slid off another segment, the click its release makes, if any, isn't for it.
      suppressClick = moved || !carries;
      settle(false, !carries);
    }
  };

  // A quick swipe that starts on the bar still scrolls the page, but a press
  // that has rested there, or a drag already under way, keeps the touch.
  const onTouchMove = (event: TouchEvent) => {
    if (gesture && event.cancelable && held(gesture.at, gesture.moved)) event.preventDefault();
  };

  const onClick = (event: MouseEvent) => {
    if (event.isTrusted && suppressClick && event.detail !== 0) {
      suppressClick = false;
      event.preventDefault();
      return;
    }
    const tab = (event.target as Element).closest<HTMLElement>(".lg-tab");
    if (!tab || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = tabs.indexOf(tab);
    if (tab instanceof HTMLAnchorElement) {
      active = index;
      settle();
    }
    select(index);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const tab = (event.target as Element).closest<HTMLElement>(".lg-tab");
    if (!tab || tab instanceof HTMLAnchorElement || !keys.includes(event.key)) return;
    event.preventDefault();
    const current = tabs.indexOf(tab);
    const index =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : (current + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    select(index);
    tabs[index]?.focus();
  };

  const reset = () => {
    cancelAnimationFrame(settleFrame);
    settleFrame = 0;
    forgetAll();
    release();
    swell?.release(true);
    settle(true);
  };
  const onVisibilityChange = () => {
    if (document.hidden) reset();
  };
  const observer = new ResizeObserver(() => {
    measure();
    if (!gesture) settle(true);
  });

  measure();
  bar.dataset.ready = "";
  bar.addEventListener("pointerdown", onPointerDown);
  // A mouse isn't captured until it has moved, so follow it past the bar.
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  bar.addEventListener("lostpointercapture", onPointerEnd);
  bar.addEventListener("touchmove", onTouchMove, { passive: false });
  bar.addEventListener("click", onClick, true);
  bar.addEventListener("keydown", onKeyDown);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("blur", reset);
  observer.observe(bar);

  const ready = ahead ? rehearse(bar, () => (gesture ? -1 : active)) : () => {};

  return {
    setActive(index) {
      cancelAnimationFrame(settleFrame);
      settleFrame = 0;
      // It lifts for the way there, and lands as if it had been pressed.
      if (sent && shown && index !== active && !prefersReducedMotion()) {
        handled = true;
        pressed = performance.now();
        bar.dataset.refracting = "";
      }
      sent = false;
      active = index;
      settle();
    },
    hold(amount) {
      fit();
      bar.dataset.lifted = bar.dataset.refracting = lens.dataset.pressed = "";
      // Lifted, and drawn off its tab as a drag draws it.
      x.set((active + (active ? -amount : amount) / 2) * slot, true);
      lift.set(amount, true);
    },
    destroy() {
      ready();
      forgetAll();
      cancelAnimationFrame(settleFrame);
      clearTimeout(timer);
      swell?.stop();
      x.stop();
      lift.stop();
      jelly.stop();
      refraction.destroy();
      backdrop?.destroy();
      observer.disconnect();
      for (const key of ["ready", "hidden", "lifted", "refracting", "lensing", "away", "light", "under"]) delete bar.dataset[key];
      bar.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      bar.removeEventListener("lostpointercapture", onPointerEnd);
      bar.removeEventListener("touchmove", onTouchMove);
      bar.removeEventListener("click", onClick, true);
      bar.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", reset);
    },
  };
}

const STEPS = 20;

/**
 * Draws a bar's first lift ahead of its first press, where it can't be seen.
 * A browser readies what it draws a lift with on first drawing it, and a
 * press waits while it does. So while the page is idle a copy of the bar, all
 * but transparent and out of reach, lifts its selection once, a step each
 * frame however long the frame takes, and is gone. Returns a function that
 * calls it off.
 */
function rehearse(bar: HTMLElement, selected: () => number): () => void {
  let copy: HTMLElement | null = null;
  let instance: Controller | null = null;
  let unfit = () => {};
  let frame = 0;
  const end = () => {
    cancelAnimationFrame(frame);
    unfit();
    instance?.destroy();
    copy?.remove();
    instance = copy = null;
  };
  const run = (done: (drew?: boolean) => void) => {
    const index = selected();
    if (quiet() || index < 0 || unseen(bar)) return done();
    copy = understudy(bar);
    const part = (selector: string) => copy!.querySelector<HTMLElement>(selector);
    // The lens is fitted as the bar's is (see Segments), which React does there.
    unfit = refractSelection(part(".lg-tab-lens")!);
    instance = attach(
      {
        bar: copy,
        glass: part(".lg-tab-bar-glass")!,
        thumb: part(".lg-segmented-thumb"),
        labels: part(".lg-tab-labels")!,
        lensed: part(".lg-tab-lensed")!,
        lens: part(".lg-tab-lens")!,
        tint: part(".lg-tab-tint")!,
        row: part(".lg-tab-row")!,
      },
      () => {},
      false,
    );
    instance.setActive(index);
    let step = 0;
    frame = requestAnimationFrame(function next() {
      if (step === STEPS) {
        end();
        return done(true);
      }
      instance!.hold(++step / STEPS);
      frame = requestAnimationFrame(next);
    });
  };
  return rehearsing(run, end, () => kindOf(bar, bar.querySelector(".lg-tab-lens") ?? bar), bar);
}

// A tab's content: its label, under its icon if it has one. A label alone is
// boxed so it can be centred by its letters rather than its font's line box.
function content(item: SegmentItem): ReactNode {
  if (item.icon === undefined) return <span className="lg-tab-text">{item.label}</span>;
  return (
    <>
      <span className="lg-tab-icon" aria-hidden>
        {item.icon}
      </span>
      <span className="lg-tab-label">{item.label}</span>
    </>
  );
}


/**
 * A row of choices with one selected, under a selection that lifts into a
 * lens while held: a tab bar's, over glass, or a segmented control's, a thumb
 * on a track. Only TabBar and SegmentedControl use it.
 */
export const Segments: ForwardRefExoticComponent<SegmentsProps & RefAttributes<HTMLDivElement>> = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  SegmentsProps
>(function Segments(
  {
  kind,
  items,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  link: Link = "a",
  className,
  style,
  ...props
},
  forwardedRef,
) {
  const segmented = kind === "segmented";
  const barRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => barRef.current!);
  const glassRef = useRef<HTMLSpanElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const labelsRef = useRef<HTMLSpanElement>(null);
  const lensedRef = useRef<HTMLSpanElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const tintRef = useRef<HTMLSpanElement>(null);
  const rowRef = useRef<HTMLSpanElement>(null);
  const controller = useRef<Controller | null>(null);
  const [value, setValue] = useControllable<string | null, string>(valueProp, defaultValue, onValueChange);
  const selected = items.findIndex((item) => item.value === value);
  const latest = useRef({ items, selected, setValue });
  const signature = items.map((item) => item.value).join("\n");
  const navigation = !segmented && items.every((item) => item.href !== undefined);
  const icons = !segmented && items.some((item) => item.icon !== undefined);

  useRefraction(glassRef);
  // Where the browser can, the lens bends what's behind it, the bar's glass
  // and the page, as thick glass does at its rim, with a lens of its own (see
  // attach). The labels sit above it and it bends them on its own (see
  // lens.ts), so they bend once.
  useRefraction(lensRef, true);

  useEffect(() => {
    latest.current = { items, selected, setValue };
  });

  useEffect(() => {
    const instance = attach(
      {
        bar: barRef.current!,
        glass: glassRef.current!,
        thumb: thumbRef.current,
        labels: labelsRef.current!,
        lensed: lensedRef.current!,
        lens: lensRef.current!,
        tint: tintRef.current!,
        row: rowRef.current!,
      },
      (index) => {
        const item = latest.current.items[index];
        if (item) latest.current.setValue(item.value);
      },
    );
    instance.setActive(latest.current.selected);
    controller.current = instance;
    return () => {
      instance.destroy();
      controller.current = null;
    };
  }, [signature, segmented]);

  useLayout(() => {
    controller.current?.setActive(selected);
  }, [selected]);

  return (
    <div
      ref={barRef}
      role={segmented ? "radiogroup" : navigation ? "navigation" : "tablist"}
      data-icons={icons ? "" : undefined}
      className={cx(segmented ? "lg-segmented" : "lg-tab-bar", className)}
      style={{ ...style, "--lg-index": Math.max(selected, 0), "--lg-tabs": items.length } as CSSProperties}
      {...props}
    >
      <span ref={glassRef} className="lg-glass lg-tab-bar-glass" aria-hidden />
      {segmented && <span ref={thumbRef} className="lg-segmented-thumb" aria-hidden />}
      <span ref={labelsRef} className="lg-tab-labels" role="none">
        {items.map((item, index) =>
          item.href !== undefined ? (
            <Link
              key={item.value}
              href={item.href}
              className="lg-tab"
              data-selected={index === selected ? "" : undefined}
              aria-current={index === selected ? "page" : undefined}
              draggable={false}
            >
              <span className="lg-tab-face">{content(item)}</span>
            </Link>
          ) : (
            <button
              key={item.value}
              type="button"
              role={segmented ? "radio" : "tab"}
              className="lg-tab"
              data-selected={index === selected ? "" : undefined}
              aria-selected={segmented ? undefined : index === selected}
              aria-checked={segmented ? index === selected : undefined}
              tabIndex={index === selected || (selected < 0 && index === 0) ? 0 : -1}
            >
              <span className="lg-tab-face">{content(item)}</span>
            </button>
          ),
        )}
      </span>
      <span ref={lensedRef} className="lg-tab-labels lg-tab-lensed" aria-hidden>
        {items.map((item, index) => (
          <span key={item.value} className="lg-tab-copy" data-selected={index === selected ? "" : undefined}>
            {content(item)}
          </span>
        ))}
      </span>
      <span ref={tintRef} className="lg-tab-tint" aria-hidden>
        <span ref={rowRef} className="lg-tab-row">
          {items.map((item) => (
            <span key={item.value} className="lg-tab-copy">
              {content(item)}
            </span>
          ))}
        </span>
      </span>
      <span ref={lensRef} className="lg-glass lg-tab-lens" aria-hidden>
        <span className="lg-tab-rim" />
      </span>
    </div>
  );
});
