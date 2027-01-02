export interface Spring {
  paint(): void;
  /** How fast it's moving, in its units a second. */
  velocity(): number;
  /** Heads for `target`: at once if `instant`, and thrown at `velocity`, in its units a second, where a drag let go of it. */
  set(target: number, instant?: boolean, velocity?: number): void;
  tune(stiffness: number, damping: number): void;
  stop(): void;
}

interface State {
  value: number;
  target: number;
  velocity: number;
  stiffness: number;
  damping: number;
  paint: (value: number) => void;
}

const moving = new Set<State>();
// What moves with the springs, each frame after them (see follow).
const followers = new Set<(dt: number) => boolean>();
// What's to be painted once they've all moved (see together).
const waiting = new Set<() => void>();
let ticking = false;

// When a spring last moved or was set moving. One that's had no frame
// since, as on a page that isn't shown, isn't moving anything.
let stirred = -Infinity;

/** Whether any spring is in flight: something on the page is moving. */
export const springing = (): boolean => moving.size + followers.size > 0 && within(stirred, 250);

/** Whether `since`, a time by the clock, was less than `span` milliseconds ago. A clock set back counts as long ago. */
export function within(since: number, span: number): boolean {
  const ago = Date.now() - since;
  return ago >= 0 && ago < span;
}
let frame = 0;
let last = 0;

function advance(s: State, dt: number): void {
  const x = s.value - s.target;
  const v = s.velocity;
  const half = s.damping / 2;
  const discriminant = half * half - s.stiffness;

  if (Math.abs(discriminant) < 1e-4) {
    const decay = Math.exp(-half * dt);
    const b = v + half * x;
    s.value = s.target + decay * (x + b * dt);
    s.velocity = decay * (v - half * b * dt);
  } else if (discriminant > 0) {
    const root = Math.sqrt(discriminant);
    const r1 = -half + root;
    const r2 = -half - root;
    const a = (v - r2 * x) / (r1 - r2);
    const b = x - a;
    s.value = s.target + a * Math.exp(r1 * dt) + b * Math.exp(r2 * dt);
    s.velocity = a * r1 * Math.exp(r1 * dt) + b * r2 * Math.exp(r2 * dt);
  } else {
    const omega = Math.sqrt(-discriminant);
    const decay = Math.exp(-half * dt);
    const cos = Math.cos(omega * dt);
    const sin = Math.sin(omega * dt);
    s.value = s.target + decay * (x * cos + ((v + half * x) / omega) * sin);
    s.velocity = decay * (v * cos - ((half * v + s.stiffness * x) / omega) * sin);
  }
}

// Once nothing moves, the frame asked for is given back, so the next spring
// asks for its own rather than waiting on one that may never come.
function rest(s: State): void {
  moving.delete(s);
  if (moving.size || !frame) return;
  cancelAnimationFrame(frame);
  frame = 0;
}

function tick(time: number): void {
  frame = 0;
  stirred = Date.now();
  const dt = Math.min(0.1, Math.max(0, (time - last) / 1000));
  last = time;
  ticking = true;
  for (const s of moving) {
    advance(s, dt);
    if (Math.abs(s.value - s.target) < 1e-4 && Math.abs(s.velocity) < 1e-3) {
      s.value = s.target;
      s.velocity = 0;
      moving.delete(s);
    }
    s.paint(s.value);
  }
  for (const step of followers) if (!step(dt)) followers.delete(step);
  ticking = false;
  const paints = [...waiting];
  waiting.clear();
  for (const paint of paints) paint();
  if (moving.size + followers.size && !frame) frame = requestAnimationFrame(tick);
}

function run(): void {
  stirred = Date.now();
  if (frame) return;
  // Measure from the start of the current frame, so the next one
  // already shows a frame's worth of motion.
  if (!ticking) last = Number(document.timeline?.currentTime ?? performance.now());
  frame = requestAnimationFrame(tick);
}

/**
 * A paint shared by several springs: called by each as it moves, it runs once
 * for the frame, after they all have. Out of a frame, as when one is set at
 * once, it runs there and then.
 */
export const together = (paint: () => void) => (): void => {
  if (ticking) waiting.add(paint);
  else paint();
};

/** Has `step` called on each frame once the springs have moved, with the seconds since the last, until it returns false. */
export function follow(step: (dt: number) => boolean): { start(): void; stop(): void } {
  return {
    start() {
      followers.add(step);
      run();
    },
    stop: () => {
      followers.delete(step);
    },
  };
}

export function prefersReducedMotion(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function createSpring(
  value: number,
  stiffness: number,
  damping: number,
  paint: (value: number) => void,
): Spring {
  const s: State = { value, target: value, velocity: 0, stiffness, damping, paint };
  return {
    paint: () => paint(s.value),
    velocity: () => s.velocity,
    set(target, instant = false, velocity) {
      s.target = target;
      if (velocity !== undefined) s.velocity = velocity;
      if (instant || document.hidden || prefersReducedMotion()) {
        s.value = target;
        s.velocity = 0;
        rest(s);
        paint(target);
        return;
      }
      moving.add(s);
      run();
    },
    tune(nextStiffness, nextDamping) {
      s.stiffness = nextStiffness;
      s.damping = nextDamping;
    },
    stop: () => rest(s),
  };
}
