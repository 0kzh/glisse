import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { liftAhead } from "../src/internal/lens";

let idle: (() => void)[] = [];
let frames: FrameRequestCallback[] = [];
const nextFrame = () => frames.splice(0).forEach((callback) => callback(performance.now()));
const fallIdle = () => idle.splice(0).forEach((callback) => callback());

beforeEach(() => {
  idle = [];
  frames = [];
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => idle.push(callback));
  vi.stubGlobal("cancelIdleCallback", () => {});
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("lifts a control a fiftieth while the page is idle, and lets it down four frames on", () => {
  const lifts: number[] = [];
  liftAhead(
    (amount) => lifts.push(amount),
    () => false,
  );
  expect(lifts).toEqual([]);

  fallIdle();
  expect(lifts).toEqual([0.02]);
  for (let i = 0; i < 3; i++) nextFrame();
  expect(lifts).toEqual([0.02]);
  nextFrame();
  expect(lifts).toEqual([0.02, 0]);
  nextFrame();
  expect(lifts).toEqual([0.02, 0]);
});

test("leaves a control alone that's held when the page falls idle, or by the time it would be let down", () => {
  const lifts: number[] = [];
  let held = true;
  liftAhead(
    (amount) => lifts.push(amount),
    () => held,
  );
  fallIdle();
  for (let i = 0; i < 5; i++) nextFrame();
  expect(lifts).toEqual([]);

  held = false;
  liftAhead(
    (amount) => lifts.push(amount),
    () => held,
  );
  fallIdle();
  held = true;
  for (let i = 0; i < 5; i++) nextFrame();
  expect(lifts).toEqual([0.02]);
});

test("doesn't lift for someone who's asked for less transparency, or once called off", () => {
  const lifts: number[] = [];
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) => ({ matches: query.includes("reduced-transparency"), addEventListener() {}, removeEventListener() {} }) as never,
  );
  liftAhead(
    (amount) => lifts.push(amount),
    () => false,
  );
  fallIdle();
  expect(lifts).toEqual([]);
  vi.restoreAllMocks();

  const stop = liftAhead(
    (amount) => lifts.push(amount),
    () => false,
  );
  fallIdle();
  expect(lifts).toEqual([0.02]);
  stop();
  for (let i = 0; i < 5; i++) nextFrame();
  expect(lifts).toEqual([0.02]);
});
