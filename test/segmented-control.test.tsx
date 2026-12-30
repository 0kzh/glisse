import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { SegmentedControl, TabBar } from "../src";

afterEach(() => vi.restoreAllMocks());

const items = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

test("is a group of radios, one checked, chosen by click", () => {
  const onValueChange = vi.fn();
  render(<SegmentedControl aria-label="Range" items={items} defaultValue="day" onValueChange={onValueChange} />);
  expect(screen.getByRole("radiogroup", { name: "Range" })).toBeTruthy();
  expect(screen.getAllByRole("radio").map((radio) => radio.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);

  fireEvent.click(screen.getByRole("radio", { name: "Month" }));
  expect(onValueChange).toHaveBeenLastCalledWith("month");
  expect(screen.getByRole("radio", { name: "Month" }).getAttribute("aria-checked")).toBe("true");
});

test("moves the choice with arrow keys, keeping one segment in the tab order", () => {
  render(<SegmentedControl aria-label="Range" items={items} defaultValue="week" />);
  expect(screen.getAllByRole("radio").map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);

  fireEvent.keyDown(screen.getByRole("radio", { name: "Week" }), { key: "ArrowRight" });
  expect(screen.getByRole("radio", { name: "Month" }).getAttribute("aria-checked")).toBe("true");
  expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Month" }));
  expect(screen.getAllByRole("radio").map((radio) => radio.tabIndex)).toEqual([-1, -1, 0]);
});

test("sits on the tab bar's glass, with a thumb a tab bar doesn't have", () => {
  const { container } = render(
    <>
      <SegmentedControl aria-label="Range" items={items} defaultValue="day" />
      <TabBar aria-label="Tabs" items={items} defaultValue="day" />
    </>,
  );
  const control = container.querySelector(".lg-segmented")!;
  expect(control.querySelector(":scope > .lg-glass.lg-tab-bar-glass")).not.toBeNull();
  expect(control.querySelector(".lg-segmented-thumb")).not.toBeNull();
  const bar = container.querySelector(".lg-tab-bar")!;
  expect(bar.querySelector(":scope > .lg-glass.lg-tab-bar-glass")).not.toBeNull();
  expect(bar.querySelector(".lg-segmented-thumb")).toBeNull();
});

test("boxes each label, and its copies, to centre it by its letters", () => {
  const { container } = render(<SegmentedControl aria-label="Range" items={items} defaultValue="day" />);
  // The label, the lens's copy and the tint's copy: the same box, so they line up.
  expect(container.querySelectorAll(".lg-tab-text")).toHaveLength(items.length * 3);
  expect(screen.getByRole("radio", { name: "Week" }).querySelector(".lg-tab-text")!.textContent).toBe("Week");
});

test("held, the thumb lifts with the lens, and the tint's labels stay in line through its inset", async () => {
  render(<SegmentedControl aria-label="Range" items={items} defaultValue="week" />);
  const control = screen.getByRole("radiogroup");
  const thumb = control.querySelector<HTMLElement>(".lg-segmented-thumb")!;
  const lens = control.querySelector<HTMLElement>(".lg-tab-lens")!;
  const row = control.querySelector<HTMLElement>(".lg-tab-row")!;
  // Three 84px segments with no padding, the thumb 2px in from each: 80 by 28.
  control.style.padding = "0px";
  control.style.setProperty("--lg-thumb-inset", "2px");
  control.style.setProperty("--lg-lens-grow-x", "24px");
  control.style.setProperty("--lg-lens-grow-y", "16px");
  vi.spyOn(lens, "offsetHeight", "get").mockReturnValue(28);
  vi.spyOn(control, "clientWidth", "get").mockReturnValue(252);
  vi.spyOn(control, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 252, 32));
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  const pointer = { pointerId: 3, pointerType: "touch", isPrimary: true, button: 0, clientX: 126, clientY: 16 };

  fireEvent.pointerDown(screen.getByRole("radio", { name: "Week" }), pointer);
  expect(control.hasAttribute("data-lifted")).toBe(true);
  // 80 + 24 wide and 28 + 16 tall.
  expect(lens.style.transform).toBe("translateX(84px) scale(1.3, 1.5714285714285714)");
  expect(thumb.style.transform).toBe(lens.style.transform);
  // Undo the scale about the tint's centre, which sits 2px in from the row.
  const [, sx, sy, tx, ty] = /scale\(([\d.]+), ([\d.]+)\) translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(row.style.transform)!.map(Number);
  expect(sx).toBeCloseTo(1 / 1.3);
  expect(sy).toBeCloseTo(1 / (1 + 16 / 28));
  expect(tx).toBeCloseTo(-84 + 0.3 * (2 + 40));
  expect(ty).toBeCloseTo((16 / 28) * (2 + 14));

  fireEvent.pointerUp(screen.getByRole("radio", { name: "Week" }), pointer);
  await act(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
  expect(control.hasAttribute("data-lifted")).toBe(false);
  expect(thumb.style.transform).toBe("translateX(84px) scale(1, 1)");
});

test("pressed, another segment is a button: it dims, and has the lens only once it's let go of", async () => {
  const onValueChange = vi.fn();
  render(<SegmentedControl aria-label="Range" items={items} defaultValue="day" onValueChange={onValueChange} />);
  const control = screen.getByRole("radiogroup");
  const lens = control.querySelector<HTMLElement>(".lg-tab-lens")!;
  const week = screen.getByRole("radio", { name: "Week" });
  control.style.padding = "0px";
  control.style.setProperty("--lg-thumb-inset", "2px");
  vi.spyOn(lens, "offsetHeight", "get").mockReturnValue(28);
  vi.spyOn(control, "clientWidth", "get").mockReturnValue(252);
  vi.spyOn(control, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 252, 32));
  const at = (clientX: number) => ({ pointerId: 3, pointerType: "touch", isPrimary: true, button: 0, clientX, clientY: 16 });

  // Slid off it, it's let go of, and nothing is chosen.
  fireEvent.pointerDown(week, at(126));
  expect(week.hasAttribute("data-pressed")).toBe(true);
  expect(control.hasAttribute("data-lifted")).toBe(false);
  fireEvent.pointerMove(week, at(200));
  expect(week.hasAttribute("data-pressed")).toBe(false);
  fireEvent.pointerUp(week, at(200));
  expect(onValueChange).not.toHaveBeenCalled();
  expect(control.hasAttribute("data-lifted")).toBe(false);

  // Let go of on it, it's chosen, and the lens lifts for the way there and lands.
  fireEvent.pointerDown(week, at(126));
  fireEvent.pointerUp(week, at(126));
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("week");
  expect(week.hasAttribute("data-pressed")).toBe(false);
  expect(control.hasAttribute("data-lifted")).toBe(true);
  await vi.waitFor(() => expect(control.hasAttribute("data-lifted")).toBe(false), { timeout: 3000 });
});

test("hears one finger at a time, as iOS's does", () => {
  const onValueChange = vi.fn();
  render(<SegmentedControl aria-label="Range" items={items} defaultValue="day" onValueChange={onValueChange} />);
  const control = screen.getByRole("radiogroup");
  control.style.padding = "0px";
  vi.spyOn(control, "clientWidth", "get").mockReturnValue(252);
  vi.spyOn(control, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 252, 32));
  const [week, month] = ["Week", "Month"].map((name) => screen.getByRole("radio", { name }));
  const at = (pointerId: number, clientX: number) => ({ pointerId, pointerType: "touch", isPrimary: pointerId === 1, button: 0, clientX, clientY: 16 });
  fireEvent.pointerDown(week!, at(1, 126));
  fireEvent.pointerDown(month!, at(2, 210));
  expect(month!.hasAttribute("data-pressed")).toBe(false);
  fireEvent.pointerUp(month!, at(2, 210));
  expect(onValueChange).not.toHaveBeenCalled();
  fireEvent.pointerUp(week!, at(1, 126));
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("week");
});

test("dragged past its end, the lens goes on by less and less, and never by 12px", () => {
  render(<SegmentedControl aria-label="Range" items={items} defaultValue="day" />);
  const control = screen.getByRole("radiogroup");
  const lens = control.querySelector<HTMLElement>(".lg-tab-lens")!;
  const day = screen.getByRole("radio", { name: "Day" });
  control.style.padding = "0px";
  vi.spyOn(lens, "offsetHeight", "get").mockReturnValue(28);
  vi.spyOn(control, "clientWidth", "get").mockReturnValue(252);
  vi.spyOn(control, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 252, 32));
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  const at = (clientX: number) => ({ pointerId: 3, pointerType: "touch", isPrimary: true, button: 0, clientX, clientY: 16 });
  const x = () => Number(/translateX\((-?[\d.]+)px\)/.exec(lens.style.transform)![1]);

  fireEvent.pointerDown(day, at(42));
  // UIKit's own, 60.7pt and 66.7pt past the end.
  fireEvent.pointerMove(day, at(42 - 60.7));
  expect(x()).toBeCloseTo(-8.83, 1);
  fireEvent.pointerMove(day, at(42 - 66.7));
  expect(x()).toBeCloseTo(-9.04, 1);
  fireEvent.pointerMove(day, at(42 - 5000));
  expect(x()).toBeGreaterThan(-12);
  fireEvent.pointerUp(day, at(42 - 5000));
});

test("hands its element to a ref", () => {
  const ref = createRef<HTMLDivElement>();
  render(<SegmentedControl ref={ref} items={[{ value: "a", label: "A" }]} defaultValue="a" />);
  expect(ref.current).toBe(document.querySelector(".lg-segmented"));
});
