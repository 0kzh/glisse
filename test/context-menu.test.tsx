import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { ContextMenu } from "../src";

const ITEMS = [{ label: "Open" }, { label: "Share", disabled: true }, "separator" as const, { label: "Delete", destructive: true }];
const card = () => document.querySelector<HTMLElement>(".lg-context-menu-card:not([data-phase=ahead])");
const size = (width: number, height: number) => {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(height);
};

afterEach(async () => {
  // A spring left moving on a clock that's about to go would never be stepped again, in the next test either.
  cleanup();
  if (vi.isFakeTimers()) vi.runOnlyPendingTimers();
  // And a frame still waiting on the real clock would keep the next test's spring off its faked one.
  else await new Promise(requestAnimationFrame);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("opens where it's right-clicked, on the page, as a menu of glass", () => {
  size(200, 150);
  const onOpenChange = vi.fn();
  render(
    <ContextMenu aria-label="Photo" items={ITEMS} onOpenChange={onOpenChange}>
      Area
    </ContextMenu>,
  );
  expect(card()).toBeNull();

  const asked = fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 120, clientY: 80 });
  expect(asked).toBe(false);

  const menu = screen.getByRole("menu", { name: "Photo" });
  expect(menu.parentElement).toBe(document.body);
  expect(menu.style.left).toBe("120px");
  expect(menu.style.top).toBe("80px");
  expect(menu.querySelector(".lg-menu-surface")!.classList.contains("lg-glass")).toBe(true);
  expect(screen.getByRole("separator")).toBeTruthy();
  expect(document.activeElement).toBe(menu);
  expect(onOpenChange).toHaveBeenLastCalledWith(true);
});

test("turns away from the edges of the window it wouldn't fit before", () => {
  size(200, 150);
  render(
    <ContextMenu aria-label="Photo" items={ITEMS}>
      Area
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: innerWidth - 20, clientY: innerHeight - 20 });

  const menu = card()!;
  expect(menu.dataset.x).toBe("end");
  expect(menu.dataset.y).toBe("end");
  expect(menu.style.left).toBe(`${innerWidth - 220}px`);
  expect(menu.style.top).toBe(`${innerHeight - 170}px`);

  // And stays turned as it goes, not put back on the point.
  fireEvent.keyDown(menu, { key: "Escape" });
  expect(menu.dataset.phase).toBe("leaving");
  expect(menu.style.left).toBe(`${innerWidth - 220}px`);
  expect(menu.style.top).toBe(`${innerHeight - 170}px`);
});

test("chooses an action and closes", async () => {
  vi.useFakeTimers();
  const onSelect = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <ContextMenu aria-label="Photo" items={[{ label: "Open", onSelect }]} onOpenChange={onOpenChange}>
      Area
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 });
  fireEvent.click(screen.getByRole("menuitem", { name: "Open" }));

  expect(onSelect).toHaveBeenCalledOnce();
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  await act(() => vi.runAllTimersAsync());
  expect(card()).toBeNull();
});

test("from the keyboard, opens on what has the focus with its first action lit, and gives the focus back", async () => {
  vi.useFakeTimers();
  render(
    <ContextMenu aria-label="Photo" items={[{ label: "Share", disabled: true }, { label: "Open" }, { label: "Delete" }]}>
      <button type="button">Row</button>
    </ContextMenu>,
  );
  const row = screen.getByRole("button", { name: "Row" });
  row.focus();
  fireEvent.contextMenu(row, { button: 0, clientX: 0, clientY: 0 });

  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Open" }));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Delete" }));

  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  expect(document.activeElement).toBe(row);
  await act(() => vi.runAllTimersAsync());
  expect(card()).toBeNull();
});

test("Tab closes it with the focus back on what had it, to move on from there", async () => {
  vi.useFakeTimers();
  render(
    <>
      <button type="button">Before</button>
      <ContextMenu aria-label="Photo" items={[{ label: "Open" }]}>
        <p>Area</p>
      </ContextMenu>
    </>,
  );
  const had = screen.getByRole("button", { name: "Before" });
  had.focus();
  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 });
  expect(document.activeElement).not.toBe(had);

  fireEvent.keyDown(document.activeElement!, { key: "Tab" });
  expect(document.activeElement).toBe(had);
  await act(() => vi.runAllTimersAsync());
  expect(card()).toBeNull();
});

test("gives the focus back to what a pointer's press took it from", async () => {
  vi.useFakeTimers();
  render(
    <>
      <button type="button">Before</button>
      <ContextMenu aria-label="Photo" items={[{ label: "Open" }]}>
        <p>Area</p>
      </ContextMenu>
    </>,
  );
  const had = screen.getByRole("button", { name: "Before" });
  const area = screen.getByText("Area");
  had.focus();
  // As a browser does: the press is seen with the focus still in place, and takes it before the menu is asked for.
  fireEvent.pointerDown(area, { button: 2, pointerType: "mouse" });
  had.blur();
  fireEvent.contextMenu(area, { button: 2, clientX: 10, clientY: 10 });
  expect(card()).not.toBeNull();

  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  expect(document.activeElement).toBe(had);
  await act(() => vi.runAllTimersAsync());
});

test("closes on a press outside it, and on scrolling, without taking the focus", async () => {
  vi.useFakeTimers();
  render(
    <>
      <ContextMenu aria-label="Photo" items={ITEMS}>
        Area
      </ContextMenu>
      <button type="button">Elsewhere</button>
    </>,
  );
  const elsewhere = screen.getByRole("button", { name: "Elsewhere" });

  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 });
  fireEvent.pointerDown(card()!.querySelector(".lg-menu-item")!);
  expect(card()!.dataset.phase).toBe("open");
  elsewhere.focus();
  fireEvent.pointerDown(elsewhere);
  expect(card()!.dataset.phase).toBe("leaving");
  expect(document.activeElement).toBe(elsewhere);
  await act(() => vi.runAllTimersAsync());
  expect(card()).toBeNull();

  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 });
  fireEvent.scroll(window);
  expect(card()!.dataset.phase).toBe("leaving");
});

test("a second right click moves it to the new point", () => {
  size(200, 150);
  render(
    <ContextMenu aria-label="Photo" items={ITEMS}>
      Area
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 });
  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 60, clientY: 40 });

  expect(document.querySelectorAll(".lg-context-menu-card").length).toBe(1);
  expect(card()!.style.left).toBe("60px");
  expect(card()!.style.top).toBe("40px");
});

test("disabled, or with the event already handled, it leaves the browser's menu alone", () => {
  const { rerender } = render(
    <ContextMenu aria-label="Photo" items={ITEMS} disabled>
      Area
    </ContextMenu>,
  );
  expect(fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 })).toBe(true);
  expect(card()).toBeNull();

  rerender(
    <ContextMenu aria-label="Photo" items={ITEMS} onContextMenu={(event) => event.preventDefault()}>
      Area
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 });
  expect(card()).toBeNull();
});

test("a finger resting on it opens it there", async () => {
  vi.useFakeTimers();
  size(200, 150);
  render(
    <ContextMenu aria-label="Photo" items={ITEMS}>
      Area
    </ContextMenu>,
  );
  const area = screen.getByText("Area");
  fireEvent.pointerDown(area, { pointerType: "touch", isPrimary: true, clientX: 30, clientY: 50 });
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(card()).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(card()!.style.left).toBe("30px");
  expect(card()!.style.top).toBe("50px");
});

test("a typed letter goes to the action that starts with it", () => {
  render(
    <ContextMenu aria-label="Photo" items={[{ label: "Open" }, { label: "Share" }, { label: "Delete" }]}>
      <button type="button">Row</button>
    </ContextMenu>,
  );
  const row = screen.getByRole("button", { name: "Row" });
  row.focus();
  fireEvent.contextMenu(row, { button: 0, clientX: 0, clientY: 0 });
  fireEvent.keyDown(document.activeElement!, { key: "d" });
  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Delete" }));
});

test("dismissed, it fades at the size it had come to, and isn't shrunk back to the point", async () => {
  vi.useFakeTimers();
  size(200, 240);
  render(
    <ContextMenu aria-label="Photo" items={ITEMS}>
      Area
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText("Area"), { button: 2, clientX: 10, clientY: 10 });
  await act(() => vi.advanceTimersByTimeAsync(1500));
  const surface = card()!.querySelector<HTMLElement>(".lg-menu-surface")!;
  const content = card()!.querySelector<HTMLElement>(".lg-menu-content")!;
  expect(surface.style.width).toBe("");
  expect(surface.style.opacity).toBe("1");

  fireEvent.keyDown(card()!, { key: "Escape" });
  expect(card()!.dataset.phase).toBe("leaving");
  const seen: number[] = [];
  for (let frame = 0; frame < 40 && card(); frame++) {
    await act(() => vi.advanceTimersByTimeAsync(16));
    if (!card()) break;
    expect(surface.style.width).toBe("");
    expect(surface.style.height).toBe("");
    expect(content.style.opacity).toBe(surface.style.opacity);
    seen.push(Number(surface.style.opacity));
  }
  expect(card()).toBeNull();
  expect(seen.length).toBeGreaterThan(2);
  expect(seen.some((opacity) => opacity > 0 && opacity < 1)).toBe(true);
  expect([...seen].sort((a, b) => b - a)).toEqual(seen);
});
