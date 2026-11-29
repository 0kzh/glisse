import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Slider, Switch, TabBar } from "../src";
import { createLens, distance, lensField, lensMap } from "../src/internal/lens";

const light = { angle: 45, glow: 0.4, spread: 0.5, glowPower: 1.5, edge: 0.5, edgeWidth: 2, edgePower: 1.5 };
const options = { strength: 0.44, dispersion: 1, depth: 2, dome: 6, splay: 0.4 };

test("bends only the rim of the lens, pulling content in from the middle", () => {
  const map = lensMap({ width: 60, height: 30, radius: 15 }, options, light, 1);
  const { columns, rows } = map;
  const at = (data: Uint8ClampedArray, x: number, y: number) => [...data.slice((y * columns + x) * 4, (y * columns + x) * 4 + 4)];
  const middle = Math.floor(rows / 2);

  // Every pull is a grey, so no display's colours can tilt it.
  for (const data of [map.across, map.down, map.light]) {
    for (let i = 0; i < data.length; i += 4) expect(data[i] === data[i + 1] && data[i] === data[i + 2]).toBe(true);
  }

  // The middle is left as it is, and so is everything outside the shape.
  expect(at(map.light, columns / 2, middle)[3]).toBe(0);
  expect(at(map.light, 0, 0)[3]).toBe(0);
  expect(at(map.across, 0, 0)[0]).toBe(128);

  // At the rim, each side shows what's further in: below 128 pulls from the
  // left (or above), over 128 from the right (or below).
  expect(at(map.light, columns - 3, middle)[3]).toBe(255);
  expect(at(map.across, columns - 3, middle)[0]).toBeLessThan(128);
  expect(at(map.across, 2, middle)[0]).toBeGreaterThan(128);
  expect(at(map.down, columns / 2, 2)[0]).toBeGreaterThan(128);
  expect(at(map.down, columns / 2, rows - 3)[0]).toBeLessThan(128);

  // The pull above and below is the same, mirrored.
  for (let x = 0; x < columns; x++) {
    for (let y = 0; y < rows; y++) expect(at(map.down, x, y)[0]! + at(map.down, x, rows - 1 - y)[0]!).toBeCloseTo(255, -0.5);
  }

  // The light catches the rim, not the middle.
  const caught = map.light.filter((_, i) => i % 4 === 0);
  expect(Math.max(...caught)).toBeGreaterThan(160);
  expect(at(map.light, columns / 2, middle)[0]).toBe(128);

  // The shape's grey is how much the rim bends there: most at the rim, none in the middle.
  expect(at(map.shape, columns / 2, middle)[0]).toBe(0);
  expect(at(map.shape, columns - 2, middle)[0]).toBeGreaterThan(128);
  expect(at(map.shape, columns / 2, middle)[3]).toBe(255);
});

test("glass's band and dome scale with its size", () => {
  const glass = { strength: 0.45, dispersion: 0.4, depth: 0.25, dome: 0.5, splay: 1, relative: true, paintsLight: true };
  const bends = (size: number) => {
    const map = lensMap({ width: size, height: size, radius: size / 4 }, glass, light, 1);
    const row = map.across.slice(((size / 2) * size) * 4, ((size / 2) * size + size) * 4);
    // How far in from the left edge the pull reaches.
    return [...row.filter((_, i) => i % 4 === 0)].findIndex((grey) => Math.abs(grey - 128) <= 1) / size;
  };
  // The band is the same share of a small panel as of a large one.
  expect(bends(40)).toBeCloseTo(bends(160), 1);
});

test("a bezel pulls straight in from the rim, most at the edge, and not at all past its width", () => {
  const glass = { strength: 2, dispersion: 0.6, depth: 0.3, maxDepth: 36, dome: 0, splay: 1, relative: true, bezel: true };
  // 200 by 100: the bezel is 30px wide.
  const shape = { width: 200, height: 100, radius: 20 };
  const map = lensMap(shape, glass, light, 1);
  const grey = (data: Uint8ClampedArray, x: number, y: number) => data[(y * map.columns + x) * 4]!;
  // Along the top, at the middle: down only, less the further in, and none 30px in.
  expect(grey(map.across, 100, 1)).toBe(128);
  expect(grey(map.down, 100, 1)).toBeGreaterThan(200);
  expect(grey(map.down, 100, 10)).toBeLessThan(grey(map.down, 100, 1));
  expect(grey(map.down, 100, 10)).toBeGreaterThan(128);
  expect(grey(map.down, 100, 31)).toBe(128);
  // At the left side, across only, and from the left.
  expect(grey(map.down, 1, 50)).toBe(128);
  expect(grey(map.across, 1, 50)).toBeGreaterThan(200);
  // Round a corner sharper than the bezel is wide, the pull turns smoothly:
  // no two neighbours across the corner's diagonal differ by much.
  for (let i = 3; i < 28; i++) {
    expect(Math.abs(grey(map.across, i + 1, i) - grey(map.across, i, i + 1))).toBeLessThan(40);
  }

  // A large panel's bezel stops at 36px.
  const large = lensMap({ width: 400, height: 300, radius: 40 }, glass, light, 1);
  expect(large.down[(20 * 400 + 200) * 4]).toBeGreaterThan(128);
  expect(large.down[(37 * 400 + 200) * 4]).toBe(128);

  // The same pull as numbers, for a lens that's drawn.
  const field = lensField(shape, glass, 1);
  const at = (x: number, y: number) => [...field.data.slice((y * field.columns + x) * 4, (y * field.columns + x) * 4 + 4)];
  const [across, down, bends, inside] = at(100, 1);
  expect(across).toBe(0);
  expect(down).toBeCloseTo((128 - grey(map.down, 100, 1)) / 127.5, 1);
  expect(bends).toBe(1);
  expect(inside).toBe(1);
  expect(at(100, 50)).toEqual([0, 0, 0, 1]);
});

test("measures a squircle's corner from its own curve", () => {
  // A squircle 100 across, all corner: x^4 + y^4 = 50^4, which crosses its diagonal 42.04 out both ways.
  const inside = (x: number, y: number) => -distance(x, y, 50, 50, 50, 4);
  const corner = 50 / 2 ** 0.25;
  // The distance from the curve, where its level alone would read 0.84 for a pixel.
  expect(inside(corner - Math.SQRT1_2, corner - Math.SQRT1_2)).toBeCloseTo(1, 2);
  expect(inside(corner + Math.SQRT1_2, corner + Math.SQRT1_2)).toBeCloseTo(-1, 2);
  // Where a circle of the same radius has ended, it goes on.
  expect(inside(38, 38)).toBeGreaterThan(5);
  expect(-distance(38, 38, 50, 50, 50)).toBeLessThan(-3);
  // It meets the straight of each side, and the middle, with no step.
  expect(inside(49, 0.001)).toBeCloseTo(1, 4);
  expect(inside(0.001, 0.001)).toBeCloseTo(50, 2);
  // Squarer still, it nears the square, and no power overflows.
  expect(-distance(48, 40, 50, 50, 50, 1024)).toBeCloseTo(2, 5);
});

test("a squircle's lens keeps to its squarer corners, and turns its pull later round them", () => {
  const glass = { strength: 2, dispersion: 0.6, depth: 0.3, maxDepth: 36, dome: 0, splay: 1, relative: true, bezel: true };
  const shape = { width: 200, height: 100, radius: 40 };
  const round = lensMap(shape, glass, light, 1);
  const squircle = lensMap({ ...shape, exponent: 4 }, glass, light, 1);
  const grey = (data: Uint8ClampedArray, x: number, y: number) => data[(y * round.columns + x) * 4]!;
  const covered = (map: typeof round, x: number, y: number) => map.shape[(y * map.columns + x) * 4 + 3];
  // 9px in from the corner both ways is outside a round corner, and inside a squircle's.
  expect(covered(round, 9, 9)).toBe(0);
  expect(covered(squircle, 9, 9)).toBe(255);
  expect(covered(squircle, 4, 4)).toBe(0);
  // On the diagonal it pulls from straight along it, further in.
  expect(grey(squircle.across, 9, 9)).toBeGreaterThan(160);
  expect(grey(squircle.down, 9, 9)).toBe(grey(squircle.across, 9, 9));
  // Off it, near the top, a round corner's pull has turned a third of the way across; a squircle's hardly at all.
  const turn = (map: typeof round) => (grey(map.across, 26, 4) - 128) / (grey(map.down, 26, 4) - 128);
  expect(turn(round)).toBeGreaterThan(0.3);
  expect(turn(squircle)).toBeLessThan(0.1);
  // The straight sides are as they were.
  for (const [x, y] of [[100, 1], [100, 10], [1, 50], [198, 50]] as const) {
    expect(grey(squircle.down, x, y)).toBe(grey(round.down, x, y));
    expect(grey(squircle.across, x, y)).toBe(grey(round.across, x, y));
  }

  // The same, for a lens that's drawn.
  const field = lensField({ ...shape, exponent: 4 }, glass, 1);
  const [across, down, , inside] = field.data.slice((9 * field.columns + 9) * 4, (9 * field.columns + 9) * 4 + 4);
  expect(inside).toBe(1);
  expect(across).toBe(down);
  expect(across).toBeLessThan(-0.25);
  // A lens so thin that its band's inner edge has no radius left is still a number everywhere.
  expect(lensField({ width: 40, height: 4, radius: 2, exponent: 4 }, options, 1).data.every(Number.isFinite)).toBe(true);
});

test("corners no squarer than round are drawn as they always were", () => {
  const glass = { strength: 2, dispersion: 0.6, depth: 0.3, maxDepth: 36, dome: 0, splay: 1, relative: true, bezel: true };
  const shape = { width: 60, height: 30, radius: 12 };
  // A round corner's exponent is 2; a bevel's would be 1.
  for (const exponent of [2, 1]) {
    for (const lens of [options, glass]) {
      const was = lensMap(shape, lens, light, 2);
      const now = lensMap({ ...shape, exponent }, lens, light, 2);
      for (const part of ["across", "down", "light", "shape"] as const) {
        expect(now[part].every((value, i) => value === was[part][i])).toBe(true);
      }
      const field = lensField(shape, lens, 2).data;
      expect(lensField({ ...shape, exponent }, lens, 2).data.every((value, i) => value === field[i])).toBe(true);
    }
  }
});

const browse = (userAgent: string) => vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
const SAFARI = "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
const CHROME = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

beforeEach(() => {
  // Springs jump straight to where they're going.
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) => ({ matches: query.includes("reduce"), addEventListener() {}, removeEventListener() {} }) as never,
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(80);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(40);
  // Thumbs sit where their transform puts them; everything else at the origin.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (!/thumb/.test(this.className)) return new DOMRect(0, 0, 80, 40);
    const x = Number(/translate\((-?[\d.]+)px/.exec(this.style.transform)?.[1] ?? 10);
    return new DOMRect(x, 4, 50, 32);
  });
  const context = {
    createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const filterOf = (element: HTMLElement) => {
  const id = /url\("#([^"]+)"\)/.exec(element.style.filter)?.[1];
  return id ? document.getElementById(id) : null;
};

const pointer = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, clientX: 10, clientY: 12 };

test("a held switch thumb shows the track inset and refracted, in place of the track under it", () => {
  browse(CHROME);
  render(<Switch aria-label="Wi-Fi" />);
  const toggle = screen.getByRole("switch");
  const track = toggle.querySelector<HTMLElement>(".lg-switch-bed:not(.lg-switch-inset)")!;
  const inset = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;
  expect(inset.style.filter).toBe("");

  fireEvent.pointerDown(toggle, pointer);
  const filter = filterOf(inset);
  expect(filter?.getAttribute("filterUnits")).toBe("userSpaceOnUse");
  // Red, green and blue each bend by their own amount, across and then down.
  expect(filter?.querySelectorAll("feDisplacementMap")).toHaveLength(6);
  expect(inset.style.visibility).toBe("visible");
  // The track itself is cut away in the lens's shape.
  expect(track.style.getPropertyValue("mask-image")).toMatch(/^url\("data:image\/png/);
  expect(track.style.getPropertyValue("mask-composite")).toBe("exclude");

  fireEvent.pointerCancel(toggle, pointer);
  expect(inset.style.filter).toBe("");
  expect(inset.style.visibility).toBe("");
  expect(track.style.getPropertyValue("mask-image")).toBe("");
});

test("in Safari, the lens is sized to the track's box and moves under a new filter id", () => {
  browse(SAFARI);
  render(<Switch aria-label="Wi-Fi" />);
  const toggle = screen.getByRole("switch");
  const bed = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;

  fireEvent.pointerDown(toggle, pointer);
  const first = filterOf(bed)!;
  expect(first.getAttribute("filterUnits")).toBe("objectBoundingBox");
  const id = first.id;
  fireEvent.pointerMove(toggle, { ...pointer, clientX: 25 });
  expect(filterOf(bed)?.id).not.toBe(id);
  fireEvent.pointerCancel(toggle, pointer);
});

test("a held slider thumb shows the track magnified, in place of the track under it", () => {
  browse(CHROME);
  const { container } = render(<Slider aria-label="Volume" defaultValue={40} />);
  const input = screen.getByRole("slider");
  const track = container.querySelector<HTMLElement>(".lg-slider-bed:not(.lg-slider-magnified)")!;
  const magnified = container.querySelector<HTMLElement>(".lg-slider-magnified")!;

  fireEvent.pointerDown(input, pointer);
  // The magnified track shows, cut to the lens's shape, and the track is cut away under it.
  const filter = filterOf(magnified);
  expect(filter?.querySelector('feImage[result="shape"]')).not.toBeNull();
  expect(magnified.style.visibility).toBe("visible");
  expect(track.style.getPropertyValue("mask-image")).toMatch(/^url\("data:image\/png/);

  fireEvent.pointerUp(input, pointer);
  expect(magnified.style.filter).toBe("");
  expect(magnified.style.visibility).toBe("");
  expect(track.style.getPropertyValue("mask-image")).toBe("");
});

test("--lg-slider-bend sets how far a slider's rim bends", () => {
  browse(CHROME);
  const { container } = render(<Slider aria-label="Volume" defaultValue={40} />);
  const input = screen.getByRole("slider");
  const root = container.querySelector<HTMLElement>(".lg-slider")!;
  const thumb = container.querySelector<HTMLElement>(".lg-slider-thumb")!;
  const magnified = container.querySelector<HTMLElement>(".lg-slider-magnified")!;
  const reach = () => Number(filterOf(magnified)!.querySelector("feDisplacementMap")!.getAttribute("scale"));

  fireEvent.pointerDown(input, pointer);
  const own = reach();
  fireEvent.pointerUp(input, pointer);

  // The switch's own knob leaves a slider alone.
  root.style.setProperty("--lg-switch-bend", "2");
  thumb.style.setProperty("--lg-switch-bend", "2");
  fireEvent.pointerDown(input, pointer);
  expect(reach()).toBeCloseTo(own);
  fireEvent.pointerUp(input, pointer);

  // The thumbs here are 32px tall, and red bends a little further than blue.
  thumb.style.setProperty("--lg-slider-bend", "2");
  fireEvent.pointerDown(input, pointer);
  expect(reach()).toBeCloseTo(2 * 32 * 1.13);
  fireEvent.pointerUp(input, pointer);
});

test("--lg-switch-bend sets how far a switch's rim bends, and the slider's knob doesn't", () => {
  browse(CHROME);
  render(<Switch aria-label="Wi-Fi" />);
  const toggle = screen.getByRole("switch");
  const thumb = toggle.querySelector<HTMLElement>(".lg-switch-thumb")!;
  const inset = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;
  const reach = () => Number(filterOf(inset)!.querySelector("feDisplacementMap")!.getAttribute("scale"));

  fireEvent.pointerDown(toggle, pointer);
  const own = reach();
  fireEvent.pointerCancel(toggle, pointer);

  thumb.style.setProperty("--lg-slider-bend", "2");
  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBeCloseTo(own);
  fireEvent.pointerCancel(toggle, pointer);

  // Red bends 1.2 times as far as blue here.
  thumb.style.setProperty("--lg-switch-bend", "2");
  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBeCloseTo(2 * 32 * 1.2);
  fireEvent.pointerCancel(toggle, pointer);
});

test("a lifted tab bar lens shows the labels in full colour, refracted, in place of the labels under it", () => {
  browse(CHROME);
  const items = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
  ];
  const { container } = render(<TabBar aria-label="Range" items={items} defaultValue="day" />);
  const bar = container.querySelector<HTMLElement>(".lg-tab-bar")!;
  const labels = bar.querySelector<HTMLElement>(".lg-tab-labels:not(.lg-tab-lensed)")!;
  const lensed = bar.querySelector<HTMLElement>(".lg-tab-lensed")!;
  // Two 84px tabs in 4px of padding. jsdom can't resolve the padding's var().
  bar.style.padding = "4px";
  vi.spyOn(bar, "clientWidth", "get").mockReturnValue(176);

  fireEvent.pointerDown(screen.getByRole("tab", { name: "Week" }), pointer);
  expect(bar.hasAttribute("data-lensing")).toBe(true);
  expect(filterOf(lensed)?.querySelector('feImage[result="shape"]')).not.toBeNull();
  expect(lensed.style.visibility).toBe("visible");
  expect(labels.style.getPropertyValue("mask-image")).toMatch(/^url\("data:image\/png/);

  fireEvent.pointerUp(window, pointer);
  expect(bar.hasAttribute("data-lensing")).toBe(false);
  expect(lensed.style.filter).toBe("");
  expect(labels.style.getPropertyValue("mask-image")).toBe("");
});

test("a lifted tab bar lens splits its labels into colours as ink, drawn with no blend mode", () => {
  browse(CHROME);
  const items = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
  ];
  const { container } = render(<TabBar aria-label="Range" items={items} defaultValue="day" />);
  const bar = container.querySelector<HTMLElement>(".lg-tab-bar")!;
  const lens = bar.querySelector<HTMLElement>(".lg-tab-lens")!;
  const lensed = bar.querySelectorAll<HTMLElement>(".lg-tab-lensed");
  expect(lensed).toHaveLength(1);
  bar.style.padding = "4px";
  vi.spyOn(bar, "clientWidth", "get").mockReturnValue(176);

  // Light, then dark, each on a tab that isn't selected, so it settles at once.
  for (const [shine, name, page] of [["-1.5", "Week", "1"], ["1", "Day", "0"]] as const) {
    lens.style.setProperty("--lg-lens-shine", shine);
    fireEvent.pointerDown(screen.getByRole("tab", { name }), pointer);
    const filter = filterOf(lensed[0]!)!;
    // Its alpha is the most any colour covers; the rest is made up from the page, white or black.
    expect(filter.querySelectorAll('feBlend[mode="lighten"]')).toHaveLength(2);
    const base = [...filter.querySelectorAll("feColorMatrix")].find((m) => m.getAttribute("result")?.match(/^inked-\d+$/));
    expect(base?.getAttribute("values")?.split(/\s+/)[4]).toBe(page);
    expect(lensed[0]!.style.getPropertyValue("mix-blend-mode")).toBe("");
    // Softened at the rim, and red bends further than blue.
    expect(filter.querySelector("feGaussianBlur")).not.toBeNull();
    const scales = [...filter.querySelectorAll("feDisplacementMap")].map((map) => Number(map.getAttribute("scale")));
    expect(scales[0]! / scales[4]!).toBeCloseTo(1.4);
    fireEvent.pointerUp(window, pointer);
    expect(lensed[0]!.style.filter).toBe("");
  }
});

test("a lens bends as far as it has lifted", () => {
  browse(CHROME);
  const glass = document.createElement("div");
  const content = document.createElement("div");
  document.body.append(glass, content);
  const lens = createLens(glass, content, { strength: 0.3, dispersion: 0, depth: 2, dome: 0, splay: 1 });
  lens.setActive(true);
  const reach = () => Number(filterOf(content)!.querySelector("feDisplacementMap")!.getAttribute("scale"));
  const full = reach();
  expect(full).toBeGreaterThan(0);
  lens.update(0.5);
  expect(reach()).toBeCloseTo(full / 2);
  lens.update(0);
  expect(reach()).toBe(0);
  lens.destroy();
  glass.remove();
  content.remove();
});
