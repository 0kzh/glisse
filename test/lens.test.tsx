import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Slider, Switch, TabBar } from "../src";
import { createBackdropLens, createLens, distance, edgeOf, fringeAt, FROST, lensField, lensMap, outline, shapeOf } from "../src/internal/lens";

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

// A squircle's corner, 40 across, in a box 200 square: the curve x^4 + y^4 = 40^4, about the point 40 in from each side.
const corner = (u: number, v: number): [number, number] => [60 + u, 60 + v];

test("measures a squarer corner by its own curve", () => {
  const at = (u: number, v: number, exponent?: number) => distance(...corner(u, v), 100, 100, 40, exponent);
  // Across its diagonal a squircle's edge is 40 / 2^(1/4) out each way, where a circle's is 40 / √2: 7.6px nearer the box's corner.
  const on = 40 / 2 ** 0.25;
  expect(at(on, on, 4)).toBeCloseTo(0, 9);
  expect(at(on, on)).toBeCloseTo(Math.hypot(on, on) - 40, 9);
  expect(at(on, on)).toBeGreaterThan(7.5);
  // Where the curve meets the straight sides, and clear of the corner, the two measure alike.
  expect(at(40, 0.001, 4)).toBeCloseTo(0, 2);
  expect(at(-20, 30, 4)).toBe(at(-20, 30));
  expect(at(30, -20, 4)).toBe(-10);

  // Anywhere in the corner, inside the curve or out of it, it's reckoned, and
  // held against the nearest of many of the curve's points: near the edge,
  // where the rim is drawn, to a twentieth of a pixel, and further in to 3% of the radius.
  const nearest = (u: number, v: number) => {
    let least = Infinity;
    for (let i = 0; i <= 4000; i++) {
      const a = (i / 4000) * on;
      const b = (40 ** 4 - a ** 4) ** 0.25;
      least = Math.min(least, Math.hypot(a - u, b - v), Math.hypot(b - u, a - v));
    }
    return u ** 4 + v ** 4 < 40 ** 4 ? -least : least;
  };
  for (const [u, v] of [[10, 35], [30, 30], [38, 12], [39.5, 39.5], [5, 5], [36, 36], [1, 39.9], [20, 20], [33.2, 34.1], [39, 20], [25, 38.5]] as const) {
    const truly = nearest(u, v);
    expect(Math.abs(at(u, v, 4) - truly)).toBeLessThan(Math.abs(truly) < 2.5 ? 0.05 : 1.2);
    expect(Math.sign(at(u, v, 4))).toBe(Math.sign(truly));
  }
  // And so for any corner squarer than round, not a squircle's alone.
  expect(distance(...corner(40 / 2 ** (1 / 8), 40 / 2 ** (1 / 8)), 100, 100, 40, 8)).toBeCloseTo(0, 9);

  // The way the edge faces: along the diagonal there, and straight out where the curve meets a side.
  const edge = { distance: 0, x: 0, y: 0 };
  edgeOf(...corner(on - 1, on - 1), 100, 100, 40, 4, edge);
  expect(edge.x).toBeCloseTo(Math.SQRT1_2, 9);
  expect(edge.y).toBeCloseTo(Math.SQRT1_2, 9);
  expect(edge.distance).toBeCloseTo(-Math.SQRT2, 1);
  edgeOf(...corner(39, 2), 100, 100, 40, 4, edge);
  expect(edge.x).toBeGreaterThan(0.999);
  // A third of the way round, as the curve's own slope has it: (x^3, y^3).
  const [x, y] = [40 * Math.cos(Math.PI / 6) ** 0.5, 40 * Math.sin(Math.PI / 6) ** 0.5];
  edgeOf(...corner(x, y), 100, 100, 40, 4, edge);
  expect(edge.y / edge.x).toBeCloseTo((y / x) ** 3, 9);
  // At the corner's centre it's as far in as the radius, which is how far the sides are.
  expect(at(0.001, 0.001, 4)).toBeCloseTo(-40, 1);
});

test("a lens with squarer corners bends, and ends, along them", () => {
  const glass = { strength: 2, dispersion: 0.6, depth: 0.3, maxDepth: 36, dome: 0, splay: 1, relative: true, bezel: true };
  const round = lensMap({ width: 200, height: 200, radius: 40 }, glass, light, 1);
  const squircle = lensMap({ width: 200, height: 200, radius: 40, exponent: 4 }, glass, light, 1);
  const inside = (map: typeof round, x: number, y: number) => map.shape[(y * map.columns + x) * 4 + 3]!;
  // 31px out from the corner's centre each way: past a circle's edge, and within a squircle's.
  expect(inside(round, 200 - 40 + 31, 200 - 40 + 31)).toBe(0);
  expect(inside(squircle, 200 - 40 + 31, 200 - 40 + 31)).toBe(255);
  // 36px out is past both, and the middle of each side is in both.
  expect(inside(squircle, 200 - 40 + 36, 200 - 40 + 36)).toBe(0);
  expect(inside(squircle, 100, 0)).toBe(inside(round, 100, 0));
  // There it bends, in along the diagonal: as far across as down.
  const at = (200 - 40 + 31) * (200 + 1) * 4;
  expect(squircle.across[at]).toBeLessThan(128);
  expect(squircle.across[at]).toBe(squircle.down[at]);
  expect(round.across[at]).toBe(128);
  // Along the straight sides the two are one map.
  for (let x = 40; x < 160; x++) expect(squircle.down[(2 * 200 + x) * 4]).toBe(round.down[(2 * 200 + x) * 4]);
  // Round a squarer corner the way in turns later than round a circle: nearer the side, it's still straight across.
  const near = (map: typeof round) => map.down[((200 - 40 + 12) * 200 + 196) * 4]!;
  expect(128 - near(squircle)).toBeLessThan(128 - near(round));

  // A shape said to be round is the one that says nothing.
  const said = lensMap({ width: 200, height: 200, radius: 40, exponent: 2 }, glass, light, 1);
  expect([...said.across]).toEqual([...round.across]);
  expect([...said.shape]).toEqual([...round.shape]);

  // Its edge as a path: through the middle of each side and across each corner's diagonal, a squircle's further out than a circle's.
  const path = outline({ width: 200, height: 200, radius: 40, exponent: 4 });
  expect(path.startsWith("M160.00 0.00")).toBe(true);
  expect(path.endsWith("Z")).toBe(true);
  const points = path.slice(1, -1).split("L").map((point) => point.split(" ").map(Number));
  const on = 160 + 40 / 2 ** 0.25;
  expect(points.some(([x, y]) => Math.abs(x! - on) < 0.01 && Math.abs(y! - on) < 0.01)).toBe(true);
  for (const [x, y] of points) expect(Math.abs(distance(x! - 100, y! - 100, 100, 100, 40, 4))).toBeLessThan(0.01);
});

test("reads how square the glass's corners are from its corner-shape", () => {
  const shaped = (shape: string) => {
    const glass = document.createElement("div");
    Object.defineProperty(glass, "offsetWidth", { value: 200 });
    Object.defineProperty(glass, "offsetHeight", { value: 100 });
    glass.style.borderTopLeftRadius = "20px";
    if (shape) glass.style.setProperty("corner-top-left-shape", shape);
    document.body.append(glass);
    const read = shapeOf(glass);
    glass.remove();
    return read;
  };
  // Round, as every corner is where the browser has no corner-shape, says nothing of it.
  expect(shaped("")).toEqual({ width: 200, height: 100, radius: 20 });
  expect(shaped("superellipse(1)")).toEqual({ width: 200, height: 100, radius: 20 });
  // A browser gives every shape as superellipse(k), and the curve's exponent is 2^k: 4 for a squircle.
  expect(shaped("superellipse(2)")).toEqual({ width: 200, height: 100, radius: 20, exponent: 4 });
  expect(shaped("squircle")).toEqual({ width: 200, height: 100, radius: 20, exponent: 4 });
  expect(shaped("superellipse(1.5)")!.exponent).toBeCloseTo(2 ** 1.5, 9);
  expect(shaped("superellipse(3)")!.exponent).toBe(8);
  // A square corner has no radius, whatever its border-radius, and nor has one too near square to tell.
  expect(shaped("superellipse(infinity)")).toEqual({ width: 200, height: 100, radius: 0 });
  expect(shaped("square")).toEqual({ width: 200, height: 100, radius: 0 });
  expect(shaped("superellipse(12)")).toEqual({ width: 200, height: 100, radius: 0 });
  // Corners cut straight across, or scooped out, are drawn as round ones.
  for (const less of ["superellipse(0)", "bevel", "superellipse(-1)", "scoop", "superellipse(-infinity)", "notch", "superellipse(0.5)"]) {
    expect(shaped(less)).toEqual({ width: 200, height: 100, radius: 20 });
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

test("under data-glisse-refraction off a switch's lifted thumb bends nothing, and bends as before once that's gone", () => {
  browse(CHROME);
  const { container } = render(
    <div data-glisse-refraction="off">
      <Switch aria-label="Wi-Fi" />
    </div>,
  );
  const toggle = screen.getByRole("switch");
  const inset = toggle.querySelector<HTMLElement>(".lg-switch-inset")!;
  const reach = () => Number(filterOf(inset)!.querySelector("feDisplacementMap")!.getAttribute("scale"));

  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBe(0);
  fireEvent.pointerCancel(toggle, pointer);

  // Read each time it lifts.
  container.firstElementChild!.removeAttribute("data-glisse-refraction");
  fireEvent.pointerDown(toggle, pointer);
  expect(reach()).toBeGreaterThan(0);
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
    // Each colour is the average of two rays a device pixel apart, as Chromium's land on whole pixels.
    expect(scales).toHaveLength(12);
    const [red, blue] = [(scales[0]! + scales[2]!) / 2, (scales[8]! + scales[10]!) / 2];
    expect(red / blue).toBeCloseTo(1.42);
    expect(scales[2]! - scales[0]!).toBeCloseTo(2);
    fireEvent.pointerUp(window, pointer);
    expect(lensed[0]!.style.filter).toBe("");
  }
});

test("curves laid over one another pull in at the rim and push out further in", () => {
  const shape = { width: 100, height: 70, radius: 35 };
  const options = { strength: 1, dispersion: 0, depth: 0, dome: 0, splay: 1 };
  const curves = [[17.5 / 70, 7 / 70], [-9 / 70, 36 / 70]] as const;
  const { columns, data } = lensField(shape, { ...options, curves }, 1);
  // Down the middle column, just inside the top edge and 5px in. Down is positive.
  const down = (row: number) => data[(row * columns + 50) * 4 + 1]!;
  expect(down(0) * down(5)).toBeLessThan(0);
  // Nothing it shows is from outside the lens.
  const peak = 17.5 - 9;
  for (let row = 0; row < 35; row++) expect(row + 0.5 - down(row) * peak).toBeGreaterThan(0);
  // Alone, a curve bends nothing past its own depth.
  const single = lensField(shape, { ...options, curves: [[0.25, 0.16]] }, 1);
  expect(single.data[(13 * single.columns + 50) * 4 + 1]).toBe(0);
});

test("what's behind a lens with a fringe is sampled finely, so its edges stay sharp and don't blink as the lens gives", () => {
  browse(CHROME);
  const glass = document.createElement("div");
  document.body.append(glass);
  const lens = createBackdropLens(glass, { strength: 0.3, dispersion: 1, fringe: [0.03, 0.2], curves: [[0.25, 0.1]], depth: 0, dome: 0, splay: 1, blur: 0.28 });
  lens.refit();
  lens.update(1);
  const id = glass.style.getPropertyValue("--lg-filter").match(/#([^"]+)/)![1]!;
  const filter = document.getElementById(id)!;
  // Blurred once, by less than a pixel, and before it's bent.
  const blurs = [...filter.querySelectorAll("feGaussianBlur")];
  expect(blurs).toHaveLength(1);
  expect(blurs[0]!.getAttribute("in")).toBe("SourceGraphic");
  expect(Number(blurs[0]!.getAttribute("stdDeviation"))).toBeCloseTo(0.28);
  // Seven rays, each straight from the blurred page: one from another would have Chromium draw the first again for each.
  const passes = [...filter.querySelectorAll("feDisplacementMap")];
  expect(passes).toHaveLength(7 * 2);
  expect(passes.filter((pass) => pass.getAttribute("in") === blurs[0]!.getAttribute("result"))).toHaveLength(7);
  // Of each colour they come to all of it, so a plain page keeps its colour.
  const shares = [...filter.querySelectorAll("feColorMatrix")].map((matrix) => matrix.getAttribute("values")!.trim().split(/\s+/).map(Number));
  expect(shares).toHaveLength(7);
  for (const diagonal of [0, 6, 12]) expect(shares.reduce((all, values) => all + values[diagonal]!, 0)).toBeCloseTo(1);
  // Whatever a chain of filters names, something made.
  const made = new Set([...filter.children].map((part) => part.getAttribute("result")));
  for (const part of filter.querySelectorAll("[in], [in2]")) {
    for (const key of ["in", "in2"]) {
      const name = part.getAttribute(key);
      if (name && name !== "SourceGraphic") expect(made).toContain(name);
    }
  }
  lens.destroy();
  glass.remove();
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

test("the light on a lens's rim lifts with it where it's asked to, and stands at full strength where it isn't", () => {
  browse(CHROME);
  for (const lightLifts of [true, false]) {
    const glass = document.createElement("div");
    const content = document.createElement("div");
    glass.style.setProperty("--lg-lens-shine", "1");
    document.body.append(glass, content);
    const lens = createLens(glass, content, { strength: 0.3, dispersion: 0, depth: 2, dome: 0, splay: 1, shine: 0.5, lightLifts });
    lens.setActive(true);
    const light = () => Number(filterOf(content)!.querySelector('feComposite[k3="1"][in^="glint"]')!.getAttribute("k2"));
    expect(light()).toBeCloseTo(0.5);
    lens.update(0.5);
    expect(light()).toBeCloseTo(lightLifts ? 0.25 : 0.5);
    lens.update(0);
    expect(light()).toBeCloseTo(lightLifts ? 0 : 0.5);
    lens.destroy();
    glass.remove();
    content.remove();
  }
});

test("under a bar stretched more one way than the other, the lens is drawn at its own size both ways", () => {
  browse(CHROME);
  const content = document.createElement("div");
  const glass = document.createElement("div");
  document.body.append(content, glass);
  // 80 by 40, drawn half as wide again and twice as tall, with the glass over the middle of it.
  content.getBoundingClientRect = () => new DOMRect(0, 0, 120, 80);
  glass.getBoundingClientRect = () => new DOMRect(30, 20, 60, 40);
  const lens = createLens(glass, content, { strength: 0.5, dispersion: 0, depth: 5, dome: 0, splay: 1 });
  lens.setActive(true);
  lens.update(1);
  const image = filterOf(content)!.querySelector("feImage")!;
  const box = ["x", "y", "width", "height"].map((name) => parseFloat(image.getAttribute(name)!));
  // Its map reaches a little past it, and as far on either side.
  const [x, y, width, height] = box as [number, number, number, number];
  expect(x + width / 2).toBeCloseTo(40, 0);
  expect(y + height / 2).toBeCloseTo(20, 0);
  expect(width - height).toBeCloseTo(20, 0);
  lens.destroy();
  content.remove();
  glass.remove();
});

test("glass the browser frosts and glass that draws itself frost as much by default", async () => {
  // @ts-expect-error Vite gives a file as text for ?raw, and has types for it that aren't loaded here.
  const css: string = (await import("../src/styles.css?raw")).default;
  const defaults = [...css.matchAll(/var\(--lg-blur, ([\d.]+)px\)/g)].map((match) => Number(match[1]));
  expect(defaults.length).toBeGreaterThan(0);
  expect(new Set(defaults)).toEqual(new Set([FROST]));
});

test("a fringe splits colours along the rim, as iOS's glass does", () => {
  const shape = { width: 104, height: 44, radius: 22 };
  const way = (x: number, y: number) => {
    const [across, down] = fringeAt(x, y, shape, 44 / 5);
    return (Math.atan2(down, across) * 180) / Math.PI;
  };
  // Left along the top, right along the bottom, and down the right side and up the left, turned by 15 degrees.
  expect(Math.abs(way(0, -20))).toBeCloseTo(165);
  expect(way(0, 20)).toBeCloseTo(15);
  expect(way(50, 0)).toBeCloseTo(105);
  expect(way(-50, 0)).toBeCloseTo(-75);
  // All of it at the very edge, half of it halfway in, and none from a fifth of the lens in.
  expect(Math.hypot(...fringeAt(0, -21.99, shape, 44 / 5))).toBeCloseTo(1, 2);
  expect(Math.hypot(...fringeAt(0, -22 + 4.4, shape, 44 / 5))).toBeCloseTo(0.5);
  expect(fringeAt(0, -22 + 9, shape, 44 / 5)).toEqual([0, 0]);
});

test("a fringe's rays go apart at the rim, are together in the middle, and none leaves the lens's box", () => {
  const shape = { width: 60, height: 40, radius: 20 };
  const fringed = { strength: 0.2, dispersion: 1, fringe: [0.03, 0.2] as const, curves: [[0.25, 0.1]] as const, depth: 0, dome: 0, splay: 1 };
  const rays = { bend: 4, apart: 1.2, steps: [-3, 0, 3], from: [[0, 0], [0, 0], [0, 0]] as const, room: 1 };
  const map = lensMap(shape, fringed, light, 1, rays);
  const most = 4 + 3 * 1.2 + 1;
  // Where a ray lands, in px from where it's seen.
  const goes = (n: number, axis: 0 | 1, x: number, y: number) => ((map.rays![n]![axis][(y * map.columns + x) * 4]! / 255 - 0.5) * 2) * most;
  expect(goes(2, 0, 30, 36)).toBeGreaterThan(1.5);
  expect(goes(0, 0, 30, 36)).toBeLessThan(-1.5);
  for (const n of [0, 1, 2]) expect(Math.abs(goes(n, 0, 30, 20))).toBeLessThan(0.05);
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.columns; x++) {
      if (map.shape[(y * map.columns + x) * 4 + 3] !== 255) continue;
      for (const n of [0, 1, 2]) {
        expect(x + 0.5 + goes(n, 0, x, y)).toBeGreaterThan(0.4);
        expect(x + 0.5 + goes(n, 0, x, y)).toBeLessThan(shape.width - 0.4);
        expect(y + 0.5 + goes(n, 1, x, y)).toBeGreaterThan(0.4);
        expect(y + 0.5 + goes(n, 1, x, y)).toBeLessThan(shape.height - 0.4);
      }
    }
  }
});
