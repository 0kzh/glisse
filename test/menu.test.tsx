import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test, vi } from "vitest";

import { Menu } from "../src";

const open = () => fireEvent.click(screen.getByRole("button", { name: "Options" }));

test("opens, focuses the first item and selects", () => {
  const onPin = vi.fn();
  render(
    <Menu
      aria-label="Options"
      items={[{ label: "Pin", onSelect: onPin }, "separator", { label: "Delete", destructive: true }]}
    />,
  );
  open();

  expect(screen.getByRole("menu", { name: "Options" })).toBeTruthy();
  expect(screen.getByRole("separator")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Pin" }));
  expect(screen.getByRole("menuitem", { name: "Delete" }).hasAttribute("data-destructive")).toBe(true);

  fireEvent.click(screen.getByRole("menuitem", { name: "Pin" }));
  expect(onPin).toHaveBeenCalledOnce();
});

test("its card is glass, like any other", () => {
  render(<Menu aria-label="Options" items={[{ label: "Pin" }]} />);
  expect(document.querySelector(".lg-menu-surface")).toBeNull();
  open();
  expect(document.querySelector(".lg-menu-surface")!.classList.contains("lg-glass")).toBe(true);
});

test("closes on Escape and returns focus to the trigger", async () => {
  vi.useFakeTimers();
  render(<Menu aria-label="Options" items={[{ label: "Pin" }]} />);
  open();

  fireEvent.keyDown(screen.getByRole("menuitem", { name: "Pin" }), { key: "Escape" });
  await act(() => vi.runAllTimersAsync());
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Options" }));
  vi.useRealTimers();
});

test("skips disabled items with the arrow keys", () => {
  render(<Menu aria-label="Options" items={[{ label: "Pin" }, { label: "Rename", disabled: true }, { label: "Delete" }]} />);
  open();

  fireEvent.keyDown(screen.getByRole("menuitem", { name: "Pin" }), { key: "ArrowDown" });
  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Delete" }));
});

test("its glass leaves the trigger as a drop: drawn in, then a leaning capsule, and the card's shape once it lands", async () => {
  // A fresh copy of the library, whose springs ask for their own frames.
  vi.resetModules();
  const { Menu } = await import("../src");
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  const size = (of: HTMLElement) => (of.classList.contains("lg-menu-card") ? [200, 120] : [40, 40]);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
    return size(this)[0]!;
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return size(this)[1]!;
  });
  // The springs measure from when they're set: the clock stands still until the frames are stepped.
  let now = performance.now();
  vi.spyOn(performance, "now").mockImplementation(() => now);
  render(<Menu aria-label="Options" items={[{ label: "Pin" }, { label: "Delete" }]} />);
  open();
  const card = document.querySelector<HTMLElement>(".lg-menu-card")!;
  const surface = document.querySelector<HTMLElement>(".lg-menu-surface")!;
  const step = (count: number) => {
    for (let i = 0; i < count; i++) frames.splice(0).forEach((callback) => callback((now += 16)));
  };

  // First it draws in, smaller than the trigger it left.
  step(2);
  expect(card.hasAttribute("data-morphing")).toBe(true);
  expect(parseFloat(surface.style.width)).toBeLessThan(40);

  // Part of the way there it's a capsule, taller than it's wide, leaning, and below where it began.
  step(1);
  const width = parseFloat(surface.style.width);
  expect(parseFloat(surface.style.height)).toBeGreaterThan(width);
  expect(parseFloat(surface.style.borderRadius)).toBeCloseTo(width / 2, 3);
  const [, down, lean] = /, ([\d.]+)px\) rotate\(([\d.]+)deg\)$/.exec(surface.style.transform)!;
  expect(Number(down)).toBeGreaterThan(0);
  expect(Number(lean)).toBeGreaterThan(1);

  // Landed, it's the card again, shaped by its stylesheet.
  step(200);
  expect(card.hasAttribute("data-morphing")).toBe(false);
  expect(surface.style.borderRadius).toBe("");
  expect(surface.style.transform).toBe("");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// The trigger rehearses its press first; the card's turn comes after it.
async function ahead(): Promise<HTMLElement> {
  for (let i = 0; i < 100 && !document.querySelector(".lg-menu-card"); i++) {
    await act(() => vi.advanceTimersByTimeAsync(20));
  }
  return document.querySelector<HTMLElement>(".lg-menu-card")!;
}

test("is drawn once ahead of its first opening, out of sight and out of reach", async () => {
  vi.useFakeTimers();
  render(<Menu aria-label="Options" items={[{ label: "Pin" }]} />);
  expect(document.querySelector(".lg-menu-card")).toBeNull();

  const card = await ahead();
  expect(card.dataset.phase).toBe("ahead");
  expect(card.getAttribute("aria-hidden")).toBe("true");
  expect(card.inert).toBe(true);
  expect(screen.getByRole("button", { name: "Options" }).getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(document.body);

  await act(() => vi.runAllTimersAsync());
  expect(document.querySelector(".lg-menu-card")).toBeNull();
  vi.useRealTimers();
});

test("opens as usual while it's being drawn ahead", async () => {
  vi.useFakeTimers();
  render(<Menu aria-label="Options" items={[{ label: "Pin" }]} />);
  expect((await ahead()).dataset.phase).toBe("ahead");
  open();

  const card = screen.getByRole("menu", { name: "Options" });
  expect(card.dataset.phase).toBe("open");
  expect(card.inert).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Pin" }));
  await act(() => vi.runAllTimersAsync());
  expect(screen.getByRole("menu", { name: "Options" })).toBeTruthy();
  vi.useRealTimers();
});

test("isn't drawn ahead for someone who's asked for less to move", async () => {
  vi.useFakeTimers();
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  render(<Menu aria-label="Options" items={[{ label: "Pin" }]} />);
  await act(() => vi.runAllTimersAsync());
  expect(document.querySelector(".lg-menu-card")).toBeNull();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("on a hidden page it's drawn ahead once the page is shown", async () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  render(<Menu aria-label="Options" items={[{ label: "Pin" }]} />);
  await act(() => vi.advanceTimersByTimeAsync(60));
  expect(document.querySelector(".lg-menu-card")).toBeNull();

  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect((await ahead()).dataset.phase).toBe("ahead");
  await act(() => vi.runAllTimersAsync());
  hidden.mockRestore();
  vi.useRealTimers();
});

test("hands its element to a ref, and passes on what else it's given", () => {
  const ref = createRef<HTMLDivElement>();
  render(<Menu ref={ref} aria-label="Options" items={[{ label: "Pin" }]} id="more" data-kind="row" style={{ margin: 4 }} />);
  expect(ref.current).toBe(document.querySelector(".lg-menu"));
  expect(ref.current!.id).toBe("more");
  expect(ref.current!.dataset.kind).toBe("row");
  expect(ref.current!.style.margin).toBe("4px");
  expect(ref.current!.hasAttribute("aria-label")).toBe(false);
});

test("a typed name finds its row, and a letter typed again the next that starts with it", () => {
  const now = vi.spyOn(performance, "now").mockReturnValue(0);
  const items = ["Pin", "Rename", "Duplicate", "Delete", "Reveal in Finder"].map((label) => ({ label, disabled: label === "Delete" }));
  render(<Menu aria-label="Options" items={items} />);
  open();
  const row = (name: string) => screen.getByRole("menuitem", { name });
  const type = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

  type("d");
  expect(document.activeElement).toBe(row("Duplicate"));
  // "Delete" is disabled: the next "d" has nowhere else to go.
  type("d");
  expect(document.activeElement).toBe(row("Duplicate"));

  // A first letter looks from the next row on, and round; the rest of the name from where it is.
  now.mockReturnValue(2000);
  type("R");
  expect(document.activeElement).toBe(row("Reveal in Finder"));
  type("e");
  expect(document.activeElement).toBe(row("Reveal in Finder"));
  type("n");
  expect(document.activeElement).toBe(row("Rename"));
  // A space is part of a name under way, and isn't a press.
  expect(type(" ")).toBe(false);
  expect(document.activeElement).toBe(row("Rename"));

  // After a pause a name starts over.
  now.mockReturnValue(4000);
  type("r");
  expect(document.activeElement).toBe(row("Reveal in Finder"));
  type("r");
  expect(document.activeElement).toBe(row("Rename"));

  // What no row starts with, and a key held with Command, move nothing.
  now.mockReturnValue(6000);
  type("x");
  expect(document.activeElement).toBe(row("Rename"));
  now.mockReturnValue(8000);
  fireEvent.keyDown(document.activeElement!, { key: "p", metaKey: true });
  expect(document.activeElement).toBe(row("Rename"));
  // With no name under way, a space is left to press the row.
  expect(type(" ")).toBe(true);
  now.mockRestore();
});

test("held by the trigger's other edge where text runs right to left", () => {
  const held = (align: "start" | "end", dir: string) => {
    const { unmount } = render(
      <div dir={dir}>
        <Menu aria-label="Options" align={align} items={[{ label: "Pin" }]} />
      </div>,
    );
    open();
    const side = document.querySelector<HTMLElement>(".lg-menu-card")!.dataset.held;
    unmount();
    return side;
  };
  expect(held("end", "ltr")).toBe("end");
  expect(held("start", "ltr")).toBe("start");
  expect(held("end", "rtl")).toBe("start");
  expect(held("start", "rtl")).toBe("end");
});

test("one icon gives every action the icons' column, and a letter still finds an action by its label", () => {
  render(
    <Menu
      aria-label="Options"
      items={[{ label: "Pin", icon: <svg data-testid="pin" /> }, { label: "Copy", icon: "x" }, "separator", { label: "Delete" }]}
    />,
  );
  open();

  const [pin, copy, remove] = screen.getAllByRole("menuitem");
  for (const row of [pin!, copy!, remove!]) expect(row.firstElementChild!.className).toBe("lg-menu-icon");
  expect(pin!.querySelector(".lg-menu-icon")!.contains(screen.getByTestId("pin"))).toBe(true);
  expect(remove!.querySelector(".lg-menu-icon")!.childNodes.length).toBe(0);
  expect(pin!.querySelector(".lg-menu-icon")!.getAttribute("aria-hidden")).toBe("true");

  fireEvent.keyDown(pin!, { key: "c" });
  expect(document.activeElement).toBe(copy);
});

test("actions without icons have no column for them", () => {
  render(<Menu aria-label="Options" items={[{ label: "Pin" }]} />);
  open();
  expect(document.querySelector(".lg-menu-icon")).toBeNull();
});

test("with no room to fall it rises from the trigger's foot, and falls as ever where there is", () => {
  const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return this.classList.contains("lg-menu-card") ? 120 : 40;
  });
  const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
  rect.mockImplementation(() => new DOMRect(0, innerHeight - 56, 40, 40));
  const { unmount } = render(<Menu aria-label="Options" items={[{ label: "Pin" }, { label: "Delete" }]} />);
  open();
  expect(document.querySelector<HTMLElement>(".lg-menu-card")!.dataset.side).toBe("top");
  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Pin" }));
  unmount();

  rect.mockImplementation(() => new DOMRect(0, 100, 40, 40));
  render(<Menu aria-label="Options" items={[{ label: "Pin" }, { label: "Delete" }]} />);
  open();
  expect(document.querySelector<HTMLElement>(".lg-menu-card")!.dataset.side).toBe("bottom");
  height.mockRestore();
  rect.mockRestore();
});
