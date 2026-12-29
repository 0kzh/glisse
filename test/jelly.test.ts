import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createJelly } from "../src/internal/jelly";
import { createSpring } from "../src/internal/spring";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"] });
});
afterEach(() => vi.useRealTimers());

// A lens moved `distance` px over 300ms at a steady speed, then left: its widest and narrowest, and when.
function trace(distance: number) {
  let now = 0;
  const jelly = createJelly(() => (now < 300 ? distance / 0.3 : 0), () => {});
  jelly.start();
  const frames: { at: number; x: number; y: number }[] = [];
  for (; now < 2500; now += 16) {
    vi.advanceTimersByTime(16);
    const { x, y } = jelly.shape();
    frames.push({ at: now, x, y });
  }
  jelly.stop();
  vi.advanceTimersByTime(32);
  const widest = frames.reduce((a, b) => (b.x > a.x ? b : a));
  const narrowest = frames.reduce((a, b) => (b.x < a.x ? b : a));
  return { widest, narrowest, end: frames.at(-1)! };
}

test("dragged right it widens as it sets off and narrows once it stops, as iOS's does", () => {
  const { widest, narrowest, end } = trace(172);
  expect(widest.at).toBeLessThan(narrowest.at);
  expect(narrowest.at).toBeGreaterThan(300);
  // iOS 26.1: 1.114 by 0.811, then 0.901 by 1.139.
  expect(widest.x).toBeCloseTo(1.114, 1);
  expect(widest.y).toBeCloseTo(0.811, 1);
  expect(narrowest.x).toBeCloseTo(0.901, 1);
  expect(narrowest.y).toBeCloseTo(1.139, 1);
  expect(end).toMatchObject({ x: 1, y: 1 });
});

test("dragged left, it narrows first", () => {
  const { widest, narrowest } = trace(-172);
  expect(narrowest.at).toBeLessThan(widest.at);
});

// A quick tap two tabs away on an iPhone, 172px, from UIKit's own lens: its width at three moments.
test("tapped two tabs to the right it narrows, widens and narrows again, as iOS's does", () => {
  for (const way of [1, -1]) {
    const slide = createSpring(0, 240, 26, () => {});
    const jelly = createJelly(slide.velocity, () => {});
    jelly.knock(172 * way);
    slide.set(172 * way);
    const at: Record<number, number> = {};
    for (let now = 16; now <= 1600; now += 16) {
      vi.advanceTimersByTime(16);
      at[now] = (jelly.shape().x - 1) * way;
    }
    expect(Math.abs(at[144]! + 0.16)).toBeLessThan(0.04);
    expect(Math.abs(at[320]! - 0.078)).toBeLessThan(0.04);
    expect(Math.abs(at[544]! + 0.072)).toBeLessThan(0.04);
    expect(at[1600]).toBeCloseTo(0, 2);
    slide.stop();
    jelly.stop();
    vi.advanceTimersByTime(32);
  }
});

test("however hard it's flicked, it stretches by less than a fifth", () => {
  const { widest, narrowest } = trace(5000);
  expect(widest.x).toBeLessThanOrEqual(1.2);
  expect(narrowest.x).toBeGreaterThanOrEqual(0.8);
});

test("stopped, it's its own shape at once", () => {
  const jelly = createJelly(() => 900, () => {});
  jelly.start();
  vi.advanceTimersByTime(160);
  expect(jelly.shape().x).not.toBe(1);
  jelly.stop();
  expect(jelly.shape()).toMatchObject({ x: 1, y: 1 });
});
