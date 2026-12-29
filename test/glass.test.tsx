import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Button, Glass, SegmentedControl } from "../src";
import { alongRimMap, rimMap } from "../src/internal/refraction";

const SAFARI = "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
const CHROME = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const browse = (userAgent: string) => vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);

// jsdom has no layout. Each element sits where `boxes` puts it by test id, the
// marked backdrop at `backdrop`, and anything else at the origin.
let boxes: Record<string, DOMRect> = {};
let backdrop = new DOMRect(0, 0, 400, 300);
// How far a transform has scaled an element, by its test id.
let scales: Record<string, number> = {};
let frames: FrameRequestCallback[] = [];
// What's watched for its size, and who is told.
let watched: { target: Element; told: () => void }[] = [];

beforeEach(() => {
  watched = [];
  boxes = {};
  scales = {};
  backdrop = new DOMRect(0, 0, 400, 300);
  frames = [];
  const box = (element: HTMLElement) =>
    element.hasAttribute("data-glisse-backdrop")
      ? backdrop
      : (boxes[element.dataset.testid ?? ""] ?? new DOMRect(0, 0, 100, 40));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return box(this);
  });
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
    return box(this).width / (scales[this.dataset.testid ?? ""] ?? 1);
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return box(this).height / (scales[this.dataset.testid ?? ""] ?? 1);
  });
  // Glass fits as soon as it's observed, rather than once the page is idle.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe(target: Element) {
        watched.push({ target, told: this.callback });
        this.callback();
      }
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.stubGlobal("cancelIdleCallback", () => {});
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => frames.push(callback));
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  // This canvas has no WebGL, so Safari filters the content here, as it does
  // wherever it has no WebGL 2. Its drawn lens is in drawn.test.tsx.
  const context = {
    createImageData: (width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData() {},
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,");
});

afterEach(() => {
  // Unmount while the stubs are still in place, and let the follow loop see
  // there's nothing left to follow.
  cleanup();
  nextFrame();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const filterOf = (element: HTMLElement) => {
  const id = /url\("#([^"]+)"\)/.exec(element.style.filter)?.[1];
  return id ? document.getElementById(id) : null;
};
const marked = () => document.querySelector<HTMLElement>("[data-glisse-backdrop]")!;
const nextFrame = () => frames.splice(0).forEach((callback) => callback(performance.now()));

test("renders a glass surface and forwards its ref", () => {
  const ref = createRef<HTMLDivElement>();
  render(<Glass ref={ref} className="card" data-testid="glass" />);
  expect(ref.current?.className).toBe("lg-glass card");
});

test.each([
  ["Safari", SAFARI, "objectBoundingBox"],
  ["Chromium", CHROME, "userSpaceOnUse"],
])("in %s, bends the marked content behind the glass with the switch's lens", (_, userAgent, units) => {
  browse(userAgent);
  boxes = { glass: new DOMRect(40, 40, 200, 100) };
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass">On top</Glass>
      <Button>Continue</Button>
    </div>,
  );
  const filter = filterOf(marked());
  expect(filter?.getAttribute("filterUnits")).toBe(units);
  // Two lenses in one filter: each placed, and bent red, green and blue,
  // across and then down.
  expect(filter?.querySelectorAll("feImage")).toHaveLength(6);
  expect(filter?.querySelectorAll("feDisplacementMap")).toHaveLength(12);
  for (const glass of [screen.getByTestId("glass"), screen.getByRole("button", { name: "Continue" })]) {
    // The glass paints its own lit rim, and frosts what's bent as usual.
    expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
    expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  }
  // Nothing is copied.
  expect(document.querySelectorAll("[data-glisse-backdrop]")).toHaveLength(1);
  expect(screen.getByText("On top")).toBeTruthy();
});

test("bends each glass by its own size, reaching in twice the width of its bezel", () => {
  browse(CHROME);
  boxes = { wide: new DOMRect(20, 20, 200, 100), small: new DOMRect(250, 200, 80, 40) };
  render(
    <div>
      <div data-glisse-backdrop />
      <Glass data-testid="wide" />
      <Glass data-testid="small" />
    </div>,
  );
  const filter = filterOf(marked())!;
  const scale = (lens: number) =>
    Number(filter.querySelector(`feDisplacementMap[in2="across-pull-${lens}"]`)!.getAttribute("scale"));
  // Red bends a little further than blue.
  // The bezel is three tenths of the shorter side.
  expect(scale(0)).toBeCloseTo(2 * 30 * 1.12);
  expect(scale(1)).toBeCloseTo(2 * 12 * 1.12);
  const image = filter.querySelector('feImage[result="across-1"]')!;
  expect([image.getAttribute("x"), image.getAttribute("y"), image.getAttribute("width")]).toEqual(["250", "200", "80"]);
});

test("follows the glass as it moves, under a new filter id each time", () => {
  browse(SAFARI);
  boxes = { glass: new DOMRect(40, 40, 200, 100) };
  render(
    <div>
      <div data-glisse-backdrop />
      <Glass data-testid="glass" />
    </div>,
  );
  const first = filterOf(marked())!.id;
  nextFrame();
  expect(filterOf(marked())!.id).toBe(first);

  boxes.glass = new DOMRect(100, 40, 200, 100);
  nextFrame();
  const filter = filterOf(marked())!;
  expect(filter.id).not.toBe(first);
  // In box units, a share of the content's width.
  expect(filter.querySelector('feImage[result="across-0"]')!.getAttribute("x")).toBe(String(100 / 400));
});

test("stops bending the content when the glass goes", () => {
  browse(CHROME);
  boxes = { glass: new DOMRect(40, 40, 200, 100) };
  const { unmount } = render(
    <div>
      <div data-glisse-backdrop style={{ visibility: "visible" }} />
      <Glass data-testid="glass" />
    </div>,
  );
  const filter = filterOf(marked())!;
  unmount();
  expect(marked()?.style.filter ?? "").toBe("");
  expect(filter.isConnected).toBe(false);
});

test("bends the content a page puts in place of what was behind it", async () => {
  browse(CHROME);
  boxes = { glass: new DOMRect(40, 40, 200, 100) };
  const page = (name: string) => (
    <div>
      <div key={name} data-testid={name} data-glisse-backdrop />
      <Glass />
    </div>
  );
  const { rerender } = render(page("first"));
  const first = screen.getByTestId("first");
  const filter = filterOf(first)!;
  expect(filter).not.toBeNull();

  rerender(page("second"));
  // The page's change is seen after it, and taken up with the next frame.
  await Promise.resolve();
  nextFrame();
  expect(filter.isConnected).toBe(false);
  expect(first.style.filter).toBe("");
  expect(filterOf(screen.getByTestId("second"))).not.toBeNull();
});

test("ignores marked content that isn't behind the glass", () => {
  browse(SAFARI);
  backdrop = new DOMRect(500, 500, 100, 100);
  render(
    <div>
      <p data-glisse-backdrop>Elsewhere</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
});

test("ignores marked content the glass reaches past", () => {
  browse(SAFARI);
  backdrop = new DOMRect(50, 0, 400, 300);
  render(
    <div>
      <p data-glisse-backdrop>Beside</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
});

test("lets go of marked content that scrolls out from under it", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  backdrop = new DOMRect(0, 20, 400, 300);
  fireEvent.scroll(window);
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-rim")).not.toBe("");
});

test("lets go of marked content that shrinks from under it, with nothing scrolled", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  backdrop = new DOMRect(0, 0, 60, 300);
  for (const { target, told } of [...watched]) if (target === marked()) told();
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-rim")).not.toBe("");

  // And takes it up again once it has grown back.
  backdrop = new DOMRect(0, 0, 400, 300);
  for (const { target, told } of [...watched]) if (target === marked()) told();
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("lets go of marked content it's moved past by the page's layout alone, and takes it again when moved back", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  boxes = { glass: new DOMRect(340, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-rim")).not.toBe("");

  boxes = {};
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("lets go of marked content when a scroller closes in around it, though neither has moved", () => {
  browse(SAFARI);
  boxes = { scroller: new DOMRect(0, 0, 400, 300) };
  render(
    <div>
      <div data-testid="scroller" style={{ overflow: "hidden" }}>
        <p data-glisse-backdrop>Behind</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  // Where they stand is first seen in a frame.
  nextFrame();
  boxes = { scroller: new DOMRect(0, 0, 50, 300) };
  nextFrame();
  expect(marked().style.filter).toBe("");

  boxes = { scroller: new DOMRect(0, 0, 400, 300) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test.each([
  ["a clip path", { clipPath: "inset(0px 80% 0px 0px)" }],
  ["a rounded clip path", { clipPath: "inset(0px 320px 0px 0px round 12px)" }],
  ["a clip path measured as a sum", { clipPath: "inset(0px calc(90% + 10px) 0px 0px)" }],
  ["a round clip path", { clipPath: "circle(40px at 50px 50px)" }],
  ["an oval clip path", { clipPath: "ellipse(10% 50% at 20% 50%)" }],
  ["a clip path with corners", { clipPath: "polygon(evenodd, 0px 0px, 25% 0px, calc(25% + 10px) 100%, 0px 100%)" }],
  ["a clip path measured as the greater of two", { clipPath: "inset(0px max(10%, calc(90% + 10px)) 0px 0px)" }],
  ["a clip path measured within bounds", { clipPath: "inset(0px clamp(10px, 80%, min(100%, 900px)) 0px 0px)" }],
  ["a clip path measured as a sum with the least of two in it", { clipPath: "inset(0px calc(100% - min(20%, 40px)) 0px 0px)" }],
  ["a clip path measured as the greater of a length and such a sum", { clipPath: "inset(0px max(10px, calc(min(10%, 80px) + 280px)) 0px 0px)" }],
  ["a clip path measured as the least of two, one a bare sum", { clipPath: "inset(0px min(100%, 100% - 150px) 0px 0px)" }],
  ["a clip path measured within bounds given as bare sums", { clipPath: "inset(0px clamp(0px, 100% - 150px, 100%) 0px 0px)" }],
  ["a clip path in a box turned a little", { clipPath: "inset(0px 80% 0px 0px)", transform: "matrix(0.99, 0.1, -0.1, 0.99, 0, 0)" }],
  ["paint containment in a narrower box", { contain: "paint" }],
  ["being kept from drawing its content", { contentVisibility: "hidden" }],
])("lets go of marked content cut away from under it by %s around it", (_, style) => {
  browse(SAFARI);
  render(
    <div>
      <div data-testid="around">
        <p data-glisse-backdrop>Behind</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  boxes = { around: new DOMRect(0, 0, 400, 300), glass: new DOMRect(200, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  Object.assign(screen.getByTestId("around").style, style);
  if ("contain" in style) boxes = { ...boxes, around: new DOMRect(0, 0, 80, 300) };
  nextFrame();
  expect(marked().style.filter).toBe("");

  screen.getByTestId("around").removeAttribute("style");
  boxes = { ...boxes, around: new DOMRect(0, 0, 400, 300) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test.each<[string, string, number, Partial<CSSStyleDeclaration>?]>([
  ["a sum that cuts little", "inset(calc(100% - 290px) 0px 0px 0px)", 1],
  ["pixels of a box scaled down", "inset(0px 200px 0px 0px)", 0.5],
  ["a shape that can't be read", "path('M 0 0 L 10 0 L 10 10 Z')", 1],
  ["a circle with no measured radius", "circle(closest-side at 0px 0px)", 1],
  ["the least of lengths in other terms", "inset(0px min(80%, 30em) 0px 0px)", 1],
  ["a box turned around", "inset(0px 0px 0px 80%)", 1, { transform: "matrix(-1, 0, 0, -1, 0, 0)" }],
  ["a box turned on its side", "inset(80% 0px 0px 0px)", 1, { transform: "matrix3d(0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)" }],
  ["a box turned by itself", "inset(0px 0px 0px 80%)", 1, { rotate: "180deg" }],
  ["a box mirrored", "inset(0px 0px 0px 80%)", 1, { scale: "-1 1" }],
])("keeps marked content that a clip path around it leaves under it: %s", (_, clipPath, scale, turned) => {
  browse(SAFARI);
  render(
    <div>
      <div data-testid="around">
        <p data-glisse-backdrop>Behind</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  scales = { around: scale };
  boxes = { around: new DOMRect(0, 0, 400 * scale, 300 * scale), glass: new DOMRect(20, 20, 60, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  Object.assign(screen.getByTestId("around").style, { clipPath, ...turned });
  nextFrame();
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test.each([
  ["lets go where the turns undo each other", "matrix(0, 1, -1, 0, 0, 0)", "matrix(0, -1, 1, 0, 0, 0)", false],
  ["keeps where two small turns make a large one", "matrix(0.866, 0.5, -0.5, 0.866, 0, 0)", "matrix(0.866, 0.5, -0.5, 0.866, 0, 0)", true],
])("a clip path in a turned box that is itself turned: %s", (_, outer, inner, keeps) => {
  browse(SAFARI);
  render(
    <div>
      <div data-testid="outer" style={{ transform: outer }}>
        <div data-testid="around">
          <p data-glisse-backdrop>Behind</p>
        </div>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  boxes = { around: new DOMRect(0, 0, 400, 300), glass: new DOMRect(200, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  Object.assign(screen.getByTestId("around").style, { clipPath: "inset(0px 80% 0px 0px)", transform: inner });
  nextFrame();
  nextFrame();
  expect(marked().style.filter === "").toBe(!keeps);
});

test("lets go of a marked picture kept from being drawn, and keeps a marked box whose own background still is", () => {
  browse(SAFARI);
  render(
    <div>
      <img data-glisse-backdrop alt="" />
      <Glass data-testid="glass" />
    </div>,
  );
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  marked().style.contentVisibility = "hidden";
  nextFrame();
  expect(marked().style.filter).toBe("");
  marked().style.contentVisibility = "";
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  cleanup();

  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  nextFrame();
  marked().style.contentVisibility = "hidden";
  nextFrame();
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("lets go of marked content whose own clip path cuts it away from under it", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  boxes = { glass: new DOMRect(200, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).not.toBe("");
  marked().style.clipPath = "inset(0px 80% 0px 0px)";
  nextFrame();
  expect(marked().style.filter).toBe("");

  marked().style.clipPath = "";
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("takes no part of a drawing as marked content, only the whole of one", () => {
  browse(SAFARI);
  vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockImplementation(() => backdrop);
  render(
    <div>
      <svg>
        <g data-glisse-backdrop />
      </svg>
      <Glass data-testid="glass" />
    </div>,
  );
  nextFrame();
  expect(marked().style.filter).toBe("");
  // Nor is its size watched.
  expect(watched.some(({ target }) => target === marked())).toBe(false);
});

test("takes a marked drawing again once back over it, though a drawing has no offset size", () => {
  browse(SAFARI);
  vi.spyOn(SVGElement.prototype, "getBoundingClientRect").mockImplementation(() => backdrop);
  render(
    <div>
      <svg data-glisse-backdrop />
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).not.toBe("");
  nextFrame();
  boxes = { glass: new DOMRect(340, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).toBe("");

  boxes = {};
  nextFrame();
  expect(marked().style.filter).not.toBe("");
});

test("stops asking after marked content it left that's no longer laid out", () => {
  browse(SAFARI);
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  boxes = { glass: new DOMRect(340, 0, 100, 40) };
  nextFrame();
  expect(marked().style.filter).toBe("");
  expect(frames.length).toBe(1);
  backdrop = new DOMRect(0, 0, 0, 0);
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([] as unknown as DOMRectList);
  nextFrame();
  nextFrame();
  expect(frames.length).toBe(0);
});

test("takes marked content that grows under it, once that has stopped growing", () => {
  browse(SAFARI);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  backdrop = new DOMRect(0, 0, 60, 300);
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
  backdrop = new DOMRect(0, 0, 400, 300);
  for (const { target, told } of [...watched]) if (target === marked()) told();
  nextFrame();
  expect(marked().style.filter).toBe("");
  vi.advanceTimersByTime(120);
  expect(marked().style.filter).not.toBe("");
  vi.useRealTimers();
});

test("glass on glass is a layer on the glass under it, and doesn't bend the page's content itself", () => {
  browse(CHROME);
  boxes = { panel: new DOMRect(20, 20, 300, 200), inside: new DOMRect(40, 40, 80, 40), beside: new DOMRect(250, 240, 80, 40) };
  render(
    <div>
      <div data-glisse-backdrop />
      <Glass data-testid="panel">
        <p>
          <Button data-testid="inside">Inside</Button>
        </p>
        <div popover="auto">
          <Glass data-testid="over" />
        </div>
      </Glass>
      <Button data-testid="beside">Beside</Button>
    </div>,
  );
  expect(screen.getByTestId("inside").hasAttribute("data-within")).toBe(true);
  // The panel itself, glass beside it, and what opens over the page from inside it are on the page.
  for (const id of ["panel", "beside", "over"]) expect(screen.getByTestId(id).hasAttribute("data-within")).toBe(false);
  const lenses = [...filterOf(marked())!.querySelectorAll('feImage[result^="across-"]')].map((image) => image.getAttribute("x"));
  // A lens over the marked content for each of those three (the one opened over the page has no box here, so sits at the origin), and none for the one inside.
  expect(lenses).toEqual(["0", "20", "250"]);
});

test("finds marked content from the body, as a card shown over the page does", () => {
  browse(SAFARI);
  const { container } = render(<p data-glisse-backdrop>Behind</p>);
  const over = document.body.appendChild(document.createElement("div"));
  render(<Glass data-testid="glass" />, { container: over });
  expect(container.querySelector<HTMLElement>("[data-glisse-backdrop]")!.style.filter).not.toBe("");
  over.remove();
});

test("ignores the part of marked content hidden by a scroller", () => {
  browse(SAFARI);
  backdrop = new DOMRect(0, 0, 1000, 1000);
  boxes = { scroller: new DOMRect(0, 0, 100, 100), glass: new DOMRect(0, 400, 100, 40) };
  render(
    <div>
      <div data-testid="scroller" style={{ overflow: "auto" }}>
        <p data-glisse-backdrop>Wallpaper</p>
      </div>
      <Glass data-testid="glass" />
    </div>,
  );
  expect(marked().style.filter).toBe("");
});

test("with nothing marked, Chromium bends the live backdrop with the same lens", () => {
  browse(CHROME);
  boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  const id = /^url\("#([^"]+)"\) var\(--lg-finish, saturate\(1\.5\)\)$/.exec(glass.style.getPropertyValue("--lg-filter"))?.[1];
  const filter = document.getElementById(id!)!;
  expect(filter.querySelectorAll("feDisplacementMap")).toHaveLength(6);
  expect(filter.querySelector("feDisplacementMap")!.getAttribute("scale")).toBe(String(2 * 30 * 1.12));
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test("lights its rim as iOS does: a line at the very edge, lit from the top left and bottom right", () => {
  const { columns, data } = rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3);
  // Alpha at a point given in px from the top left.
  const alpha = (x: number, y: number) => data[(Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4 + 3]! / 255;
  // Brightest at the edge, all along the top, bottom and both ends, and gone 1.2px in.
  for (const [x, y] of [[80, 0], [80, 55.9], [0, 28], [159.9, 28]] as const) expect(alpha(x, y)).toBeGreaterThan(0.55);
  expect(alpha(80, 0.5)).toBeLessThan(alpha(80, 0));
  expect(alpha(80, 0.5)).toBeGreaterThan(0.3);
  expect(alpha(80, 1.1)).toBeLessThan(0.1);
  expect(alpha(80, 1.4)).toBe(0);
  expect(alpha(80, 28)).toBe(0);
  // On the corners: lit on the top left and bottom right, not the others.
  const corner = (x: number, y: number, degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return alpha(x + 27.7 * Math.cos(angle), y + 27.7 * Math.sin(angle));
  };
  expect(corner(28, 28, -135)).toBeGreaterThan(0.45);
  expect(corner(132, 28, 45)).toBeGreaterThan(0.45);
  expect(corner(132, 28, -45)).toBeLessThan(0.03);
  expect(corner(28, 28, 135)).toBeLessThan(0.03);
  // The page's --lg-rim-shine sets how bright.
  const dark = rimMap({ width: 160, height: 56, radius: 28 }, 0.3, 3).data;
  expect(dark[Math.floor(80 * 3) * 4 + 3]! / 255).toBeCloseTo((alpha(80, 0) * 0.3) / 0.65, 2);

  // The glass's 0.5px edge line lies under the light: on its own where
  // there's no light, and covered where there is.
  const pixel = ({ columns, data }: ReturnType<typeof rimMap>, x: number, y: number) => {
    const i = (Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4;
    return [...data.slice(i, i + 4)];
  };
  const unlit = rimMap({ width: 160, height: 56, radius: 28 }, 0, 3, [0, 0, 0, 0.08]);
  expect(pixel(unlit, 80, 0)).toEqual([0, 0, 0, Math.round(255 * 0.08)]);
  expect(pixel(unlit, 80, 0.4)).toEqual([0, 0, 0, Math.round(255 * 0.04)]);
  expect(pixel(unlit, 80, 0.7)).toEqual([0, 0, 0, 0]);
  const lit = pixel(rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3, [0, 0, 0, 0.08]), 80, 0);
  expect(lit[3]! / 255).toBeCloseTo(alpha(80, 0) + 0.08 * (1 - alpha(80, 0)), 2);
  expect(lit[0]).toBeGreaterThan(220);
});

test("lights a squircle's rim along its own curve, not a circle's", () => {
  const round = rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3);
  const squircle = rimMap({ width: 160, height: 56, radius: 28, exponent: 4 }, 0.65, 3, [0, 0, 0, 0.08]);
  const alpha = ({ columns, data }: typeof round, x: number, y: number) => data[(Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4 + 3]! / 255;
  // Out from a corner's centre, towards the box's corner: a circle's edge is 28px out, a squircle's 28 × 2^(1/4), 33.3px.
  const out = (map: typeof round, x: number, y: number, degrees: number, far: number) => {
    const angle = (degrees * Math.PI) / 180;
    return alpha(map, x + far * Math.cos(angle), y + far * Math.sin(angle));
  };
  expect(out(round, 28, 28, -135, 27.7)).toBeGreaterThan(0.45);
  expect(out(round, 28, 28, -135, 33)).toBe(0);
  expect(out(squircle, 28, 28, -135, 33)).toBeGreaterThan(0.45);
  expect(out(squircle, 28, 28, -135, 27.7)).toBe(0);
  expect(out(squircle, 28, 28, -135, 34.5)).toBe(0);
  expect(out(squircle, 132, 28, 45, 33)).toBeGreaterThan(0.45);
  // The other two corners are unlit, and show the edge line alone, along the same curve.
  expect(out(squircle, 132, 28, -45, 33.1)).toBeGreaterThan(0.02);
  expect(out(squircle, 132, 28, -45, 33.1)).toBeLessThan(0.1);
  expect(out(squircle, 132, 28, -45, 27.7)).toBe(0);
  // Along the straight top it's the rim it was.
  for (const x of [40, 80, 120]) expect(alpha(squircle, x, 0.5)).toBeCloseTo(alpha(rimMap({ width: 160, height: 56, radius: 28 }, 0.65, 3, [0, 0, 0, 0.08]), x, 0.5), 9);

  // A field's rim, lit along its top and bottom, keeps to the curve as well.
  const field = alongRimMap({ width: 160, height: 56, radius: 28, exponent: 4 }, 0.5, 3);
  const plain = alongRimMap({ width: 160, height: 56, radius: 28 }, 0.5, 3);
  // 20px along the corner and 1px down: on a squircle's all but flat top, and outside a circle.
  expect(alpha(field, 148, 1)).toBeGreaterThan(0.2);
  expect(alpha(plain, 148, 1)).toBe(0);
});

test("glass whose corners are a squircle's is fitted with a lens of its own", () => {
  browse(CHROME);
  boxes = { round: new DOMRect(0, 0, 200, 100), squircle: new DOMRect(0, 0, 200, 100), named: new DOMRect(0, 0, 200, 100) };
  render(
    <div>
      <style>{`.cornered { border-top-left-radius: 24px } .squircle { corner-top-left-shape: superellipse(2) }`}</style>
      <Glass data-testid="round" className="cornered" />
      <Glass data-testid="squircle" className="cornered squircle" />
      <Glass data-testid="named" className="cornered squircle" />
    </div>,
  );
  const lens = (id: string) => screen.getByTestId(id).style.getPropertyValue("--lg-filter");
  expect(lens("round")).toMatch(/^url\("#/);
  expect(lens("squircle")).toMatch(/^url\("#/);
  // One map for each shape: the two squircles share theirs, and the round glass of the same size has another.
  expect(lens("squircle")).not.toBe(lens("round"));
  expect(lens("named")).toBe(lens("squircle"));
});

test("a segmented control's lifted lens is fitted for its corners' shape too", () => {
  browse(CHROME);
  let drawn = 0;
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(() => `data:image/png;base64,${drawn++}`);
  const items = [
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
  ];
  const { container } = render(
    <div>
      <style>{`.lg-tab-lens { border-top-left-radius: 14px } .squircle .lg-tab-lens { corner-top-left-shape: superellipse(2) }`}</style>
      <SegmentedControl aria-label="Round" items={items} defaultValue="day" />
      <div className="squircle">
        <SegmentedControl aria-label="Squircle" items={items} defaultValue="day" />
      </div>
    </div>,
  );
  // Its rims, and once it's held its bend of what's behind it, are drawn for its shape: one for round corners, another for a squircle's.
  const [round, squircle] = [...container.querySelectorAll<HTMLElement>(".lg-segmented")].map((control) => {
    fireEvent.pointerDown(control.querySelector("[data-selected]")!, { pointerId: 1, isPrimary: true, button: 0, clientX: 10, clientY: 10 });
    const lens = control.querySelector<HTMLElement>(".lg-tab-lens")!;
    const id = /^url\("#([^"]+)"\)$/.exec(lens.style.getPropertyValue("--lg-filter"))![1]!;
    return { rim: lens.style.getPropertyValue("--lg-rim"), map: document.getElementById(id)!.querySelector("feImage")!.getAttribute("href") };
  });
  expect(round!.rim).toMatch(/^url\("data:/);
  expect(squircle!.rim).not.toBe(round!.rim);
  expect(round!.map).toMatch(/^data:/);
  expect(squircle!.map).not.toBe(round!.map);
});

test("lights a field's rim as macOS does: a line along the top and bottom edges with a glow inside it, and none at the ends", () => {
  const { columns, data } = alongRimMap({ width: 160, height: 56, radius: 28 }, 0.5, 3);
  // Alpha at a point given in px from the top left.
  const alpha = (x: number, y: number) => data[(Math.floor(y * 3) * columns + Math.floor(x * 3)) * 4 + 3]! / 255;
  // Brightest at the edge, along the top and the bottom, and all white.
  for (const y of [0, 55.9]) expect(alpha(80, y)).toBeGreaterThan(0.45);
  expect([...data.slice(80 * 3 * 4, 80 * 3 * 4 + 3)]).toEqual([255, 255, 255]);
  expect(alpha(80, 0.5)).toBeLessThan(alpha(80, 0));
  expect(alpha(80, 0.5)).toBeGreaterThan(0.3);
  // Inside the line, a glow: a fifth as bright 1.5px in, and gone by 7px.
  expect(alpha(80, 1.5) / 0.5).toBeCloseTo(0.12, 1);
  expect(alpha(80, 4)).toBeGreaterThan(0);
  expect(alpha(80, 4)).toBeLessThan(alpha(80, 1.5));
  expect(alpha(80, 7.2)).toBe(0);
  expect(alpha(80, 28)).toBe(0);
  // None where the edge stands upright, at the ends, and fading round each corner towards them.
  for (const x of [0, 159.9]) expect(alpha(x, 28)).toBe(0);
  const corner = (x: number, degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return alpha(x + 27.7 * Math.cos(angle), 28 + 27.7 * Math.sin(angle));
  };
  for (const [x, towards] of [[28, 180], [132, 0]] as const) {
    for (const side of [-1, 1]) {
      expect(corner(x, towards + side * 80)).toBeGreaterThan(0.35);
      expect(corner(x, towards + side * 45)).toBeLessThan(0.5 * corner(x, towards + side * 80));
      expect(corner(x, towards + side * 10)).toBeLessThan(0.01);
    }
  }
  // The page's --lg-rim-shine sets how bright.
  const dim = alongRimMap({ width: 160, height: 56, radius: 28 }, 0.27, 3).data;
  expect(dim[Math.floor(80 * 3) * 4 + 3]! / 255).toBeCloseTo((alpha(80, 0) * 0.27) / 0.5, 2);
});

test("takes new settings on its next render, with no resize", () => {
  browse(CHROME);
  boxes = { glass: new DOMRect(40, 40, 200, 100) };
  const scene = (bend: number, dispersion: number, shine: number) => (
    <div>
      <div data-glisse-backdrop />
      <Glass
        data-testid="glass"
        style={
          { "--lg-glass-bend": bend, "--lg-glass-dispersion": dispersion, "--lg-rim-shine": shine } as React.CSSProperties
        }
      />
    </div>
  );
  const { rerender } = render(scene(0.45, 0.4, 0.3));
  // Red's pass and blue's: red bends further as the colours split.
  const scales = () =>
    [...filterOf(marked())!.querySelectorAll('feDisplacementMap[in2="across-pull-0"]')].map((pass) =>
      Number(pass.getAttribute("scale")),
    );
  expect(scales()[0]).toBeCloseTo(0.45 * 30 * 1.08);
  expect(scales()[2]).toBeCloseTo(0.45 * 30);
  const painted = vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;

  rerender(scene(0.2, 1.5, 0.27));
  expect(scales()[0]).toBeCloseTo(0.2 * 30 * 1.3);
  expect(scales()[2]).toBeCloseTo(0.2 * 30);
  // The rim, drawn again for its new strength.
  expect(vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length).toBe(painted + 1);

  // No colours split at all.
  rerender(scene(0.2, 0, 0.27));
  expect(scales()[0]).toBeCloseTo(scales()[2]!);
});

test("paints its rim again when the page's theme changes", async () => {
  browse(SAFARI);
  boxes = { glass: new DOMRect(0, 0, 123, 45) };
  render(
    <div data-testid="page">
      <Glass data-testid="glass" style={{ "--lg-rim-shine": "0.61" } as React.CSSProperties} />
    </div>,
  );
  const glass = screen.getByTestId("glass");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
  const painted = vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;
  glass.style.setProperty("--lg-rim-shine", "0.29");
  screen.getByTestId("page").setAttribute("data-theme", "dark");
  await Promise.resolve();
  expect(vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length).toBe(painted + 1);
});

test("outside Chromium keeps the rim it has until the new theme's can be painted", async () => {
  browse(SAFARI);
  boxes = { glass: new DOMRect(0, 0, 123, 45) };
  let decoded = (): void => {};
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      complete = false;
      decode = () => new Promise<void>((done) => (decoded = done));
    },
  );
  render(
    <div data-testid="page">
      <Glass data-testid="glass" />
    </div>,
  );
  const glass = screen.getByTestId("glass");
  const had = glass.style.getPropertyValue("--lg-rim");
  expect(had).toMatch(/^url\("data:image\/png/);

  vi.mocked(HTMLCanvasElement.prototype.toDataURL).mockReturnValueOnce("data:image/png;base64,dark");
  glass.style.setProperty("--lg-rim-shine", "0.13");
  screen.getByTestId("page").setAttribute("data-theme", "dark");
  await Promise.resolve();
  // Not gone, and not a picture still to be loaded: the one it had.
  expect(glass.style.getPropertyValue("--lg-rim")).toBe(had);

  decoded();
  await Promise.resolve();
  await Promise.resolve();
  expect(glass.style.getPropertyValue("--lg-rim")).toBe('url("data:image/png;base64,dark")');
});

test("with nothing marked, other browsers keep the frost and the lit rim", () => {
  browse(SAFARI);
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test("takes Apple's two styles, a tint, and answers a press only when it's interactive", () => {
  const { rerender } = render(<Glass data-testid="card" />);
  const card = screen.getByTestId("card");
  expect(card.hasAttribute("data-variant")).toBe(false);
  expect(card.hasAttribute("data-interactive")).toBe(false);
  fireEvent.pointerDown(card, { pointerId: 1, isPrimary: true, button: 0 });
  expect(card.hasAttribute("data-pressed")).toBe(false);

  rerender(<Glass data-testid="card" variant="clear" tint="#08f" interactive style={{ padding: 8 }} />);
  expect(card.dataset.variant).toBe("clear");
  expect(card.hasAttribute("data-tint")).toBe(true);
  expect(card.style.getPropertyValue("--lg-tint")).toBe("#08f");
  expect(card.style.padding).toBe("8px");
  fireEvent.pointerDown(card, { pointerId: 1, isPrimary: true, button: 0, clientX: 25, clientY: 10 });
  expect(card.hasAttribute("data-pressed")).toBe(true);
  expect(card.style.getPropertyValue("--lg-x")).toBe("25%");
  fireEvent.pointerUp(window, { pointerId: 1 });
  expect(card.hasAttribute("data-pressed")).toBe(false);

  rerender(<Glass data-testid="card" variant="regular" />);
  expect(card.dataset.variant).toBe("regular");
  fireEvent.pointerDown(card, { pointerId: 1, isPrimary: true, button: 0 });
  expect(card.hasAttribute("data-pressed")).toBe(false);
});

// What ResizeObserver tells, kept to be told by hand, on a page that's never idle,
// at a time long after any glass before it was fitted: only so much is fitted ahead of a paint in a second.
let later = 1e9;
function neverIdle(): (() => void)[] {
  const now = (later += 1e6);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const sized: (() => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        sized.push(this.callback);
      }
      disconnect() {}
    },
  );
  vi.stubGlobal("requestIdleCallback", () => 1);
  return sized;
}

test("glass on screen bends as it's first laid out, before it's painted, not when the page is next idle", () => {
  browse(CHROME);
  const sized = neverIdle();
  boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  sized.forEach((callback) => callback());
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);
});

test("glass changing size keeps its rim from a small tile's corners, and is fitted whole only once its size is still", () => {
  browse(CHROME);
  const sized = neverIdle();
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.useFakeTimers();
  boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  const tell = () => sized.forEach((callback) => callback());
  const drawn = () => vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;
  tell();
  const filter = glass.style.getPropertyValue("--lg-filter");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);

  // Two sizes on the way, as a panel beside it slides: one tile drawn for both, and its bend left as it was.
  const before = drawn();
  boxes = { glass: new DOMRect(0, 0, 180, 100) };
  tell();
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/svg\+xml,.*width%3D'180'/);
  vi.advanceTimersByTime(60);
  boxes = { glass: new DOMRect(0, 0, 160, 100) };
  tell();
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/svg\+xml,.*width%3D'160'/);
  expect(drawn()).toBe(before + 1);
  expect(glass.style.getPropertyValue("--lg-filter")).toBe(filter);

  // Still for long enough: its own rim, and its bend fitted to its new size.
  vi.advanceTimersByTime(119);
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/svg/);
  vi.advanceTimersByTime(1);
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
  expect(glass.style.getPropertyValue("--lg-filter")).not.toBe(filter);
  vi.useRealTimers();
});

test("glass grown past the size its bend was drawn for only frosts until it's still, then bends again", () => {
  browse(CHROME);
  const sized = neverIdle();
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.useFakeTimers();
  boxes = { glass: new DOMRect(0, 0, 200, 40) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  const tell = () => sized.forEach((callback) => callback());
  tell();
  const filter = glass.style.getPropertyValue("--lg-filter");
  expect(filter).toMatch(/^url\("#/);

  // A lens filters no further than it was drawn: kept, the rest of the glass would show what's behind it plain.
  boxes = { glass: new DOMRect(0, 0, 200, 120) };
  tell();
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/svg/);

  vi.advanceTimersByTime(120);
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);
  expect(glass.style.getPropertyValue("--lg-filter")).not.toBe(filter);
  vi.useRealTimers();
});

test("glass that comes in with something opening and changes size as it does is fitted once, when it's still", () => {
  browse(CHROME);
  const sized = neverIdle();
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (callback(), 1));
  vi.useFakeTimers();
  boxes = { glass: new DOMRect(0, 0, 200, 12) };
  render(
    <div className="lg-combobox-card">
      <Glass data-testid="glass" />
    </div>,
  );
  const glass = screen.getByTestId("glass");
  const tell = () => sized.forEach((callback) => callback());
  const drawn = () => vi.mocked(HTMLCanvasElement.prototype.toDataURL).mock.calls.length;
  const before = drawn();
  tell();
  for (const height of [40, 120, 260]) {
    vi.advanceTimersByTime(16);
    boxes = { glass: new DOMRect(0, 0, 200, height) };
    tell();
    expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  }
  expect(drawn()).toBe(before);
  vi.advanceTimersByTime(120);
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);
  vi.useRealTimers();
});

test("glass below the window isn't fitted until the page is idle", () => {
  browse(CHROME);
  const sized = neverIdle();
  boxes = { glass: new DOMRect(0, innerHeight + 200, 200, 100) };
  render(<Glass data-testid="glass" />);
  sized.forEach((callback) => callback());
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-filter")).toBe("");
});

test("glass that comes in with a dialog isn't fitted until the page is idle, so as not to hold up its opening", () => {
  browse(CHROME);
  const sized = neverIdle();
  boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(
    <dialog open>
      <Glass data-testid="glass" />
    </dialog>,
  );
  sized.forEach((callback) => callback());
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-filter")).toBe("");
});

test("nor is glass that comes in with a menu opening", () => {
  browse(CHROME);
  const sized = neverIdle();
  boxes = { glass: new DOMRect(0, 0, 200, 100) };
  render(
    <div className="lg-menu-card">
      <Glass data-testid="glass" />
    </div>,
  );
  sized.forEach((callback) => callback());
  expect(screen.getByTestId("glass").style.getPropertyValue("--lg-filter")).toBe("");
});

test("drawn glass that comes in with a menu opening keeps its turn as the menu grows, and isn't put off until it has opened", () => {
  browse(SAFARI);
  const idle = new Map<number, () => void>();
  let handle = 0;
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => (idle.set(++handle, callback), handle));
  vi.stubGlobal("cancelIdleCallback", (handle: number) => idle.delete(handle));
  render(
    <div>
      <p data-glisse-backdrop>Behind</p>
      <div className="lg-menu-card">
        <Glass data-testid="glass" />
      </div>
    </div>,
  );
  expect(marked().style.filter).toBe("");
  const waiting = [...idle.keys()];
  expect(waiting).not.toEqual([]);
  for (const { target, told } of [...watched]) if (target === screen.getByTestId("glass")) told();
  expect([...idle.keys()]).toEqual(waiting);
  idle.forEach((callback) => callback());
  expect(marked().style.filter).not.toBe("");
});

test("glass with no shape when it's drawn, in a dialog yet to open, takes its rim as it's first laid out, not when the page is next idle", () => {
  browse(SAFARI);
  const sized: (() => void)[] = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        sized.push(this.callback);
      }
      disconnect() {}
    },
  );
  // The page is never idle here.
  vi.stubGlobal("requestIdleCallback", () => 1);
  boxes = { glass: new DOMRect(0, 0, 0, 0) };
  render(<Glass data-testid="glass" />);
  const glass = screen.getByTestId("glass");
  expect(glass.hasAttribute("data-rim")).toBe(false);
  boxes = { glass: new DOMRect(0, 0, 200, 100) };
  sized.forEach((callback) => callback());
  expect(glass.hasAttribute("data-rim")).toBe(true);
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test("under data-glisse-refraction off glass keeps its rim and bends nothing, and bends again once that's on", async () => {
  browse(CHROME);
  boxes = { glass: new DOMRect(0, 0, 200, 100) };
  const { container } = render(
    <div data-glisse-refraction="off">
      <Glass data-testid="glass" />
    </div>,
  );
  const around = container.firstElementChild!;
  const glass = screen.getByTestId("glass");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");

  // Told of it as it changes, with no render.
  around.setAttribute("data-glisse-refraction", "on");
  await Promise.resolve();
  nextFrame();
  expect(glass.style.getPropertyValue("--lg-filter")).toMatch(/^url\("#/);

  around.setAttribute("data-glisse-refraction", "off");
  await Promise.resolve();
  nextFrame();
  expect(glass.style.getPropertyValue("--lg-filter")).toBe("");
  expect(glass.style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);
});

test.each([
  ["Safari", SAFARI],
  ["Chromium", CHROME],
])("in %s, flat glass leaves marked content behind it alone, and the nearest setting above it is the one that says", async (_, userAgent) => {
  browse(userAgent);
  boxes = { flat: new DOMRect(40, 40, 200, 100), bent: new DOMRect(40, 160, 200, 100) };
  render(
    <div data-glisse-refraction="off">
      <p data-glisse-backdrop>Behind</p>
      <Glass data-testid="flat" />
      <div data-glisse-refraction="on">
        <Glass data-testid="bent" />
      </div>
    </div>,
  );
  // One lens over the content: the glass that's been turned back on.
  expect(filterOf(marked())?.querySelectorAll("feImage")).toHaveLength(3);

  document.querySelector("[data-glisse-refraction='on']")!.setAttribute("data-glisse-refraction", "off");
  await Promise.resolve();
  nextFrame();
  expect(filterOf(marked())).toBeNull();
  for (const name of ["flat", "bent"]) expect(screen.getByTestId(name).style.getPropertyValue("--lg-rim")).toMatch(/^url\("data:image\/png/);

  document.querySelector("[data-glisse-refraction]")!.removeAttribute("data-glisse-refraction");
  await Promise.resolve();
  nextFrame();
  expect(filterOf(marked())?.querySelectorAll("feImage")).toHaveLength(3);
});
