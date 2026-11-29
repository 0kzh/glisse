import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { Switch } from "../src";

test("toggles when clicked", () => {
  const onCheckedChange = vi.fn();
  render(<Switch aria-label="Wi-Fi" onCheckedChange={onCheckedChange} />);
  const toggle = screen.getByRole("switch", { name: "Wi-Fi" });
  expect(toggle.getAttribute("aria-checked")).toBe("false");

  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-checked")).toBe("true");
  expect(onCheckedChange).toHaveBeenLastCalledWith(true);
});

test("follows the checked prop when controlled", () => {
  const onCheckedChange = vi.fn();
  render(<Switch aria-label="Wi-Fi" checked onCheckedChange={onCheckedChange} />);
  const toggle = screen.getByRole("switch");

  fireEvent.click(toggle);
  expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  expect(toggle.getAttribute("aria-checked")).toBe("true");
});

test("ignores input while disabled", () => {
  const onCheckedChange = vi.fn();
  render(<Switch aria-label="Wi-Fi" disabled onCheckedChange={onCheckedChange} />);
  fireEvent.click(screen.getByRole("switch"));
  expect(onCheckedChange).not.toHaveBeenCalled();
});

test("a zoomed switch's thumb keeps under the pointer", () => {
  const onCheckedChange = vi.fn();
  render(<Switch aria-label="Wi-Fi" onCheckedChange={onCheckedChange} />);
  const toggle = screen.getByRole("switch");
  // Twice the size on screen: the pointer travels twice as far as the thumb.
  vi.spyOn(toggle, "offsetWidth", "get").mockReturnValue(60);
  vi.spyOn(toggle, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 100, 120, 50));
  const pointer = { pointerId: 3, pointerType: "mouse", isPrimary: true, button: 0, clientX: 20, clientY: 125 };

  fireEvent.pointerDown(toggle, pointer);
  fireEvent.pointerMove(toggle, { ...pointer, clientX: 40 });
  fireEvent.pointerUp(toggle, { ...pointer, clientX: 40 });
  expect(onCheckedChange).not.toHaveBeenCalled();

  fireEvent.pointerDown(toggle, pointer);
  fireEvent.pointerMove(toggle, { ...pointer, clientX: 60 });
  fireEvent.pointerUp(toggle, { ...pointer, clientX: 60 });
  expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
  vi.restoreAllMocks();
});

const touchmove = (target: Element) => {
  const event = new Event("touchmove", { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

test("keeps a held touch from scrolling the page, but lets a quick swipe scroll", () => {
  const onCheckedChange = vi.fn();
  render(<Switch aria-label="Wi-Fi" onCheckedChange={onCheckedChange} />);
  const toggle = screen.getByRole("switch");
  vi.spyOn(toggle, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 100, 60, 25));
  const pointer = { pointerId: 3, pointerType: "touch", isPrimary: true, button: 0, clientX: 10, clientY: 112 };
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);

  // A quick vertical swipe scrolls, and lets go of the switch.
  fireEvent.pointerDown(toggle, pointer);
  now.mockReturnValue(1050);
  expect(touchmove(toggle)).toBe(false);
  fireEvent.pointerMove(toggle, { ...pointer, clientY: 160 });
  fireEvent.pointerUp(toggle, { ...pointer, clientY: 160 });
  expect(onCheckedChange).not.toHaveBeenCalled();

  // Once held, the switch keeps the touch as it moves.
  now.mockReturnValue(2000);
  fireEvent.pointerDown(toggle, pointer);
  now.mockReturnValue(2200);
  expect(touchmove(toggle)).toBe(true);
  fireEvent.pointerMove(toggle, { ...pointer, clientY: 160 });
  expect(touchmove(toggle)).toBe(true);
  // Let go off the switch, a held tap doesn't toggle it.
  fireEvent.pointerUp(toggle, { ...pointer, clientY: 160 });
  expect(onCheckedChange).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

test("its first lift is drawn ahead on a copy, out of sight and out of reach, and the switch is left alone", async () => {
  vi.useFakeTimers();
  render(<Switch id="wifi" aria-label="Wi-Fi" defaultChecked />);
  const el = screen.getByRole("switch", { name: "Wi-Fi" });
  const before = el.outerHTML;

  // Once the page has been left alone a moment: an earlier test may just have pressed it.
  for (let i = 0; i < 60 && !el.querySelector(".lg-switch"); i++) await act(() => vi.advanceTimersByTimeAsync(20));
  const copy = el.lastElementChild as HTMLElement;
  expect(copy.className).toBe(el.className);
  expect(copy.inert).toBe(true);
  expect(copy.matches("[role]") || copy.querySelector("[role]")).toBeFalsy();
  expect(copy.getAttribute("aria-hidden")).toBe("true");
  expect(copy.hasAttribute("id")).toBe(false);
  expect(copy.style.position).toBe("absolute");
  expect(copy.style.opacity).toBe("0.01");
  expect(screen.getAllByRole("switch")).toHaveLength(1);

  await act(() => vi.advanceTimersToNextTimerAsync());
  await act(() => vi.advanceTimersToNextTimerAsync());
  expect(parseFloat(copy.style.getPropertyValue("--lg-lift"))).toBeGreaterThan(0);

  await act(() => vi.runAllTimersAsync());
  expect(copy.isConnected).toBe(false);
  expect(el.outerHTML).toBe(before);
  vi.useRealTimers();
});

test("no copy is made of a disabled switch", async () => {
  vi.useFakeTimers();
  render(<Switch aria-label="Wi-Fi" disabled />);
  await act(() => vi.runAllTimersAsync());
  expect(document.querySelectorAll(".lg-switch")).toHaveLength(1);
  vi.useRealTimers();
});

test("its first lift is drawn ahead again when what's behind the switch is swapped", async () => {
  vi.useFakeTimers();
  const { container } = render(
    <div>
      <img data-glisse-backdrop="" alt="" />
      <Switch aria-label="Wi-Fi" />
    </div>,
  );
  const switches = () => document.querySelectorAll(".lg-switch").length;
  await act(() => vi.runAllTimersAsync());
  expect(switches()).toBe(1);

  const next = document.createElement("img");
  next.setAttribute("data-glisse-backdrop", "");
  container.querySelector("img")!.replaceWith(next);
  await act(() => vi.advanceTimersByTimeAsync(450));
  expect(switches()).toBe(2);
  await act(() => vi.runAllTimersAsync());
  expect(switches()).toBe(1);
  vi.useRealTimers();
});

test("of two switches alike only one rehearses, and one that was disabled does once it's enabled alone", async () => {
  vi.useFakeTimers();
  const { rerender } = render(
    <>
      <Switch aria-label="Wi-Fi" />
      <Switch aria-label="Bluetooth" />
      <Switch aria-label="Sound" className="loud" disabled />
    </>,
  );
  const copies = () => document.querySelectorAll(".lg-switch .lg-switch").length;
  let most = 0;
  let made = 0;
  for (let i = 0; i < 80; i++) {
    const before = copies();
    await act(() => vi.advanceTimersToNextTimerAsync());
    most = Math.max(most, copies());
    if (copies() > before) made++;
  }
  expect(most).toBe(1);
  expect(made).toBe(1);

  rerender(
    <>
      <Switch aria-label="Wi-Fi" />
      <Switch aria-label="Bluetooth" />
      <Switch aria-label="Sound" className="loud" />
    </>,
  );
  await act(() => vi.advanceTimersByTimeAsync(60));
  expect(screen.getByRole("switch", { name: "Sound" }).querySelector(".lg-switch")).not.toBeNull();
  await act(() => vi.runAllTimersAsync());
  expect(copies()).toBe(0);
  vi.useRealTimers();
});

test("a switch alike but for its theme rehearses for itself", async () => {
  vi.useFakeTimers();
  render(
    <>
      <Switch aria-label="Wi-Fi" />
      <div data-theme="dark">
        <Switch aria-label="Bluetooth" />
      </div>
    </>,
  );
  const copied = new Set<Element>();
  for (let i = 0; i < 80; i++) {
    await act(() => vi.advanceTimersToNextTimerAsync());
    document.querySelectorAll(".lg-switch .lg-switch").forEach((copy) => copied.add(copy.parentElement!));
  }
  expect(copied.size).toBe(2);
  vi.useRealTimers();
});
