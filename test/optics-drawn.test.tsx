import { beforeEach, expect, test, vi } from "vitest";

import type { Lens } from "../src/internal/lens";
import { createOpticLens, drawsWhole, finishOf } from "../src/internal/optics";
import { GLASS } from "../src/internal/refraction";

// jsdom has no WebGL: a context that takes every call, and counts the ones that matter.
const calls = { draws: 0, uploads: 0, deleted: 0, warmed: 0, unreadable: false };
// A new stage draws once into a single pixel, from a blank texture it then deletes, to ready its shader: counted apart.
let pixel = false;
let blank = false;
const anything = <T extends object>(own: T): T =>
  new Proxy(own, { get: (target, name) => (name in target ? target[name as keyof T] : () => ({})) });
const gl = anything({
  getParameter: () => 4096,
  getProgramParameter: () => true,
  createTexture: () => ({}),
  deleteTexture: () => {
    if (!blank) calls.deleted++;
    blank = false;
  },
  viewport: (_x: number, _y: number, width: number, height: number) => void (pixel = width === 1 && height === 1),
  drawArrays: () => {
    if (pixel) calls.warmed++;
    else calls.draws++;
    blank = pixel;
  },
  texImage2D: (...given: unknown[]) => {
    if (given.length > 6) return;
    if (calls.unreadable) throw new DOMException("tainted", "SecurityError");
    calls.uploads++;
  },
});
// The canvases the library made contexts on, the last being the one it draws on.
const stages: HTMLCanvasElement[] = [];
HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
  if (kind === "webgl2") stages.push(this);
  return kind === "webgl2" ? gl : anything({ canvas: this, getImageData: () => ({ data: [0, 0, 0, 0] }) });
} as never;
const lose = () => stages.at(-1)!.dispatchEvent(new Event("webglcontextlost"));

let frames: FrameRequestCallback[] = [];
vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
const frame = () => frames.splice(0).forEach((callback) => callback(0));

function sized<T extends HTMLElement>(element: T, width: number, height: number): T {
  Object.defineProperty(element, "offsetWidth", { value: width });
  Object.defineProperty(element, "offsetHeight", { value: height });
  vi.spyOn(element as HTMLElement, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, width, height));
  return document.body.appendChild(element);
}

function picture(loaded = true): HTMLImageElement {
  const media = sized(document.createElement("img"), 800, 600);
  media.src = `picture-${Math.random()}.jpg`;
  Object.defineProperty(media, "complete", { get: () => loaded, configurable: true });
  Object.defineProperty(media, "naturalWidth", { value: 800 });
  Object.defineProperty(media, "naturalHeight", { value: 600 });
  return media;
}

const glass = () => sized(document.createElement("div"), 100, 100);

beforeEach(() => {
  document.body.replaceChildren();
  // With no lens left, the loop runs once more and stops.
  frame();
  Object.assign(calls, { draws: 0, uploads: 0, deleted: 0, warmed: 0, unreadable: false });
});

test("the glass keeps its own frost until its picture has loaded and it's drawn", () => {
  const media = picture(false);
  const element = glass();
  expect(drawsWhole(media)).toBe(true);
  const lens = createOpticLens(element, media, GLASS);
  lens.setActive(true);
  frame();
  expect(element.hasAttribute("data-drawn")).toBe(false);
  Object.defineProperty(media, "complete", { get: () => true });
  frame();
  expect(element.getAttribute("data-drawn")).toBe("whole");
  expect(calls.draws).toBe(1);
  lens.destroy();
  expect(element.hasAttribute("data-drawn")).toBe(false);
});

test("glass over a picture that's ready is drawn as it's made a lens, not a frame later", () => {
  const element = glass();
  const lens = createOpticLens(element, picture(), GLASS);
  lens.setActive(true);
  expect(element.getAttribute("data-drawn")).toBe("whole");
  expect([calls.uploads, calls.draws]).toEqual([1, 1]);
  lens.destroy();
});

test("a picture is taken again once it's decoded: WebKit gives black for one that's only loaded", async () => {
  const media = picture();
  let decoded = () => {};
  media.decode = () => new Promise<void>((done) => void (decoded = done));
  const lens = createOpticLens(glass(), media, GLASS);
  lens.setActive(true);
  frame();
  expect([calls.uploads, calls.draws]).toEqual([1, 1]);
  decoded();
  await Promise.resolve();
  frame();
  frame();
  expect([calls.uploads, calls.draws]).toEqual([2, 2]);
  lens.destroy();
});

test("glass that hasn't changed isn't drawn again", () => {
  const lens = createOpticLens(glass(), picture(), GLASS);
  lens.setActive(true);
  frame();
  frame();
  frame();
  expect([calls.uploads, calls.draws]).toEqual([1, 1]);
  lens.destroy();
});

test("a lens that isn't lifted yet has its stage and its picture made ready meanwhile", () => {
  vi.useFakeTimers();
  // Any stage an earlier test left is lost, so that a new one is made.
  if (stages.length) lose();
  const lens = createOpticLens(glass(), picture(), GLASS);
  const waiting = createOpticLens(glass(), picture(false), GLASS);
  const left = createOpticLens(glass(), picture(), GLASS);
  left.destroy();
  expect([calls.warmed, calls.uploads]).toEqual([0, 0]);
  vi.runAllTimers();
  vi.useRealTimers();
  expect([calls.warmed, calls.uploads, calls.draws]).toEqual([1, 1, 0]);
  lens.setActive(true);
  frame();
  expect([calls.warmed, calls.uploads, calls.draws]).toEqual([1, 1, 1]);
  lens.destroy();
  waiting.destroy();
});

test("a picture's texture is kept while any lens is over it, drawing or not", () => {
  const media = picture();
  const first = createOpticLens(glass(), media, GLASS);
  const second = createOpticLens(glass(), media, GLASS);
  first.setActive(true);
  frame();
  first.destroy();
  expect(calls.deleted).toBe(0);
  second.setActive(true);
  frame();
  expect(calls.uploads).toBe(1);
  vi.useFakeTimers();
  second.destroy();
  second.destroy();
  // And a while longer, for glass that comes over it again.
  vi.advanceTimersByTime(29_000);
  expect(calls.deleted).toBe(0);
  vi.advanceTimersByTime(1_000);
  expect(calls.deleted).toBe(1);
  vi.useRealTimers();
});

test("glass that comes over a picture again soon after the last left finds it read", () => {
  vi.useFakeTimers();
  const media = picture();
  const first = createOpticLens(glass(), media, GLASS);
  first.setActive(true);
  first.destroy();
  vi.advanceTimersByTime(20_000);
  const second = createOpticLens(glass(), media, GLASS);
  second.setActive(true);
  expect(calls.uploads).toBe(1);
  // Held again, it isn't let go of when the first wait is up.
  vi.advanceTimersByTime(20_000);
  expect(calls.deleted).toBe(0);
  second.destroy();
  vi.advanceTimersByTime(30_000);
  expect(calls.deleted).toBe(1);
  vi.useRealTimers();
});

test("over a picture that can't be read, the glass bends another way", () => {
  calls.unreadable = true;
  const element = glass();
  const other: Lens = { setActive: vi.fn(), update: vi.fn(), refit: vi.fn(), destroy: vi.fn() };
  const instead = vi.fn(() => other);
  const lens = createOpticLens(element, picture(), GLASS, { instead });
  lens.setActive(true);
  frame();
  expect(element.hasAttribute("data-drawn")).toBe(false);
  expect(instead).toHaveBeenCalledOnce();
  expect(other.setActive).toHaveBeenLastCalledWith(true);
  expect(frames).toHaveLength(0);
  lens.setActive(false);
  expect(other.setActive).toHaveBeenLastCalledWith(false);
  lens.destroy();
  expect(other.destroy).toHaveBeenCalledOnce();
});

test("a picture that loads something readable is drawn again", () => {
  calls.unreadable = true;
  const media = picture();
  const element = glass();
  const other: Lens = { setActive: vi.fn(), update: vi.fn(), refit: vi.fn(), destroy: vi.fn() };
  const lens = createOpticLens(element, media, GLASS, { instead: () => other });
  lens.setActive(true);
  frame();
  expect(other.setActive).toHaveBeenLastCalledWith(true);
  calls.unreadable = false;
  media.dispatchEvent(new Event("load"));
  expect(other.setActive).toHaveBeenLastCalledWith(false);
  expect(other.destroy).toHaveBeenCalledOnce();
  frame();
  expect(element.getAttribute("data-drawn")).toBe("whole");
  lens.destroy();
});

test("glass made over a picture already found unreadable bends another way at once", () => {
  calls.unreadable = true;
  const media = picture();
  const first = createOpticLens(glass(), media, GLASS);
  first.setActive(true);
  frame();
  const instead = vi.fn((): Lens => ({ setActive: vi.fn(), update: vi.fn(), refit: vi.fn(), destroy: vi.fn() }));
  const second = createOpticLens(glass(), media, GLASS, { instead });
  second.setActive(true);
  expect(instead).toHaveBeenCalledOnce();
  first.destroy();
  second.destroy();
});

test("a lens with layers of its own goes on drawing them over a picture it can't read", () => {
  calls.unreadable = true;
  const track = sized(document.createElement("div"), 60, 30);
  const instead = vi.fn();
  const lens = createOpticLens(glass(), picture(), GLASS, {
    layers: () => [track],
    tune: { depth: 0.5, bend: 1, dispersion: 0, blur: 0 },
    instead,
  });
  lens.setActive(true);
  frame();
  frame();
  expect(calls.draws).toBeGreaterThan(0);
  expect(instead).not.toHaveBeenCalled();
  lens.destroy();
});

test("a video is read once for each frame it shows", () => {
  const video = sized(document.createElement("video"), 800, 600);
  Object.defineProperty(video, "videoWidth", { value: 800 });
  Object.defineProperty(video, "videoHeight", { value: 600 });
  Object.defineProperty(video, "readyState", { value: 4 });
  let shown: (() => void)[] = [];
  video.requestVideoFrameCallback = ((callback: () => void) => shown.push(callback)) as never;
  const show = () => shown.splice(0).forEach((callback) => callback());
  const lens = createOpticLens(glass(), video, GLASS);
  lens.setActive(true);
  frame();
  frame();
  expect(calls.uploads).toBe(1);
  show();
  frame();
  frame();
  expect(calls.uploads).toBe(2);
  lens.destroy();
  show();
  expect(shown).toHaveLength(0);
});

test("the glass finishes its backdrop as its filter says, or else as its tokens do", () => {
  const styled = (properties: Record<string, string>) => {
    const element = document.createElement("div");
    for (const [name, value] of Object.entries(properties)) element.style.setProperty(name, value);
    return element.style;
  };
  expect(finishOf(styled({}))).toEqual({ gain: 1, saturation: 1.5 });
  expect(finishOf(styled({ "--lg-gain": "1.1", "--lg-saturate": "1.8" }))).toEqual({ gain: 1.1, saturation: 1.8 });
  expect(finishOf(styled({ "--lg-filter": "saturate(1.8) brightness(1.1)", "--lg-saturate": "3" }))).toEqual({ gain: 1.1, saturation: 1.8 });
  expect(finishOf(styled({ "--lg-filter": "saturate(120%)" }))).toEqual({ gain: 1, saturation: 1.2 });
  expect(finishOf(styled({ "--lg-filter": "brightness(1.1)" }))).toEqual({ gain: 1.1, saturation: 1 });
});

test("a lost context is made again, and its pictures read again", () => {
  const element = glass();
  const lens = createOpticLens(element, picture(), GLASS);
  lens.setActive(true);
  frame();
  const made = stages.length;
  lose();
  frame();
  expect(stages).toHaveLength(made + 1);
  expect([calls.uploads, calls.draws]).toEqual([2, 2]);
  expect(element.getAttribute("data-drawn")).toBe("whole");
  lens.destroy();
});

// It leaves one loss counted, against a context made at its mocked clock's time: a test put after it
// that counts losses starts from there. The last test only needs that count to climb, which it does.
test("contexts that each lasted a while, or were lost by a hidden page, aren't held against the glass", () => {
  const element = glass();
  const lens = createOpticLens(element, picture(), GLASS);
  const clock = vi.spyOn(performance, "now").mockReturnValue(0);
  lens.setActive(true);
  frame();
  for (let lost = 1; lost <= 5; lost++) {
    clock.mockReturnValue(lost * 11_000);
    lose();
    frame();
  }
  const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  for (let lost = 0; lost < 5; lost++) {
    lose();
    frame();
  }
  hidden.mockRestore();
  clock.mockRestore();
  expect(element.getAttribute("data-drawn")).toBe("whole");
  expect(calls.draws).toBe(11);
  lens.destroy();
});

test("glass whose drawing is hidden isn't drawn, and is once it shows again", () => {
  let shown = false;
  Element.prototype.checkVisibility = () => shown;
  const lens = createOpticLens(glass(), picture(), GLASS);
  lens.setActive(true);
  frame();
  frame();
  expect([calls.uploads, calls.draws]).toEqual([0, 0]);
  shown = true;
  frame();
  expect([calls.uploads, calls.draws]).toEqual([1, 1]);
  lens.destroy();
  delete (Element.prototype as { checkVisibility?: unknown }).checkVisibility;
});

test("a picture is listened to only while there's glass over it, and a while after", () => {
  vi.useFakeTimers();
  const media = picture();
  const added = vi.spyOn(media, "addEventListener");
  const removed = vi.spyOn(media, "removeEventListener");
  const first = createOpticLens(glass(), media, GLASS);
  const second = createOpticLens(glass(), media, GLASS);
  expect(added.mock.calls.map(([event]) => event)).toEqual(["load"]);
  first.destroy();
  expect(removed).not.toHaveBeenCalled();
  second.destroy();
  expect(removed).not.toHaveBeenCalled();
  vi.advanceTimersByTime(30_000);
  expect(removed.mock.calls).toEqual([["load", added.mock.calls[0]![1]]]);
  vi.useRealTimers();
});

// Last, as nothing is drawn after it.
test("a context lost again and again is given up, and the glass bends another way", () => {
  const element = glass();
  const other: Lens = { setActive: vi.fn(), update: vi.fn(), refit: vi.fn(), destroy: vi.fn() };
  const lens = createOpticLens(element, picture(), GLASS, { instead: () => other });
  lens.setActive(true);
  frame();
  for (let lost = 0; lost < 4; lost++) {
    lose();
    frame();
  }
  const made = stages.length;
  expect(element.hasAttribute("data-drawn")).toBe(false);
  expect(other.setActive).toHaveBeenLastCalledWith(true);
  expect(frames).toHaveLength(0);
  expect(drawsWhole(picture())).toBe(false);
  expect(stages).toHaveLength(made);
  lens.destroy();
});
